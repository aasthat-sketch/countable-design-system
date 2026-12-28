import { scrollBehavior } from "./lukaMotion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, CheckCircle2, AlertCircle, ArrowRight, Lock, LockOpen, Plus, Minus, RefreshCw, ArrowLeft, X, PanelRightOpen, ListChecks, MoreVertical, UserPlus, Check } from "lucide-react";
import { LukaTip, Tooltip, TooltipTrigger, TooltipContent } from "@/components/luka/LukaTooltip";
import { LukaMark } from "../LukaMark";
import PopulateChecklistsView from "./PopulateChecklistsView";
import ChecklistPreviewPanel from "./ChecklistPreviewPanel";
import LetterPreviewPanel from "./LetterPreviewPanel";
import GenerateLettersView from "./GenerateLettersView";
import MappingTBView from "./MappingTBView";
import ProposedAdjEntriesView from "./ProposedAdjEntriesView";
import FinancialStatementsView from "./FinancialStatementsView";
import FinancialStatementPreview from "./FinancialStatementPreview";
import NotesGeneratorView from "./NotesGeneratorView";
import NotesPreviewPanel from "./NotesPreviewPanel";
import InspectionChecklistView from "./InspectionChecklistView";
import CapitalAssetAmortizationView from "./CapitalAssetAmortizationView";
import AgedARAnalysisView from "./AgedARAnalysisView";
import FinalSignoffsView from "./FinalSignoffsView";
import CompletionArchiveView from "./CompletionArchiveView";
import DispatchPackageView from "./DispatchPackageView";
import DocumentsTab from "./DocumentsTab";
import { PANEL_ROW, PANEL_ROW_TEXT, PanelSection } from "./PanelSection";
import { DocumentPreview } from "./documents/DocumentPreview";
import { engagementFacts } from "./documents/documentContent";
import { LUKA_DOCS, generatedDoc, type WorkspaceDoc } from "./documents/documents";
import type { WorkspaceEngagement } from "./useWorkspaces";
import { LUKA_EXTRAS } from "@/components/luka/lukaFlags";
import { toast } from "sonner";

interface CenterStep {
 title: string;
 needsReview?: number;
}

const CENTER_STEPS: CenterStep[] = [
 { title: "Initiated Luka automation for this engagement" },
 { title: "Formed the list of all uploaded documents" },
 { title: "Analyzed which documents need to be sent to the client" },
 { title: "Generated the request" },
 { title: "Checked for available finalized letter templates" },
 { title: "Checked available checklists and mapping responses" },
 { title: "Validated general ledger & pulling trial balance to auto-map accounts", needsReview: 1 },
 { title: "Generated working papers", needsReview: 2 },
 { title: "Generated Financial statements with notes", needsReview: 2 },
 { title: "Completion & Signoffs", needsReview: 3 },
];

type Status = "done" | "pending" | "idle";
interface RhsItem {
 label: string;
 status: Status;
}
interface RhsGroup {
 title: string;
 /** Reveal this group when visibleCount (center steps completed) reaches this value */
 revealAt: number;
 items: RhsItem[];
}

const RHS_GROUPS: RhsGroup[] = [
 {
 title: "CLIENT ONBOARDING",
 revealAt: 6, // after "Checked available checklists and mapping responses"
 items: [
 { label: "Populate Checklists", status: "pending" },
 { label: "Generate Letters", status: "done" },
 ],
 },
 {
 title: "TRIAL BALANCE & ADJ. ENTRIES",
 revealAt: 7, // after "Validated GL & TB"
 items: [
 { label: "Mapping TB", status: "done" },
 { label: "Proposed Adj. Entries", status: "pending" },
 ],
 },
 {
 title: "PROCEDURES",
 revealAt: 8, // after "Generated working papers"
 items: [
 { label: "Capital Asset Amortization", status: "done" },
 { label: "Aged AR Analysis", status: "done" },
 ],
 },
 {
 title: "FS & NOTES GENERATION",
 revealAt: 9, // after "Generated FS with notes"
 items: [
 { label: "Financial Statements Generation", status: "pending" },
 { label: "Notes Generator", status: "pending" },
 ],
 },
 {
 title: "COMPLETION & SIGNOFFS",
 revealAt: 10, // after "Completion & Signoffs"
 items: [
 { label: "Inspection File Status Checklist", status: "pending" },
 { label: "Final Signoffs", status: "pending" },
 { label: "Dispatching FS Package Delivery", status: "pending" },
 { label: "Completion & Archive", status: "pending" },
 ],
 },
];

const STEP_INTERVAL = 900;
const HEADLINE_DELAY = 400;
const STEPS_START_DELAY = 1100;

interface Props {
 engagement: WorkspaceEngagement;
 onRerun?: () => void;
 onComplete?: () => void;
 variant?: "default" | "upload";
}

const RHS_MIN = 260;
const RHS_MAX = 560;
const RHS_DEFAULT = 313; // increased 15% from 272
const RHS_COLLAPSED = 44;
// An open document takes about 55% of Luka and leaves the middle panel at least this much
const PREVIEW_SHARE = 0.55;
const PREVIEW_MIN = 300;
const CENTER_MIN = 320;

/** LUKA_EXTRAS: these previews carry the "Edit" and "Tell Luka" tools, in their own panel */
const EDITABLE_PREVIEWS: Record<string, ComponentType<{ title: string; onClose: () => void }>> = {
 letter: LetterPreviewPanel,
 checklist: ChecklistPreviewPanel,
 note: NotesPreviewPanel,
 statement: ({ title, onClose }) => <FinancialStatementPreview section={title} onBack={onClose} />,
};

const EngagementAutomationView = ({ engagement, onRerun, onComplete, variant = "default" }: Props) => {
 const [showHeadline, setShowHeadline] = useState(false);
 const [visibleCount, setVisibleCount] = useState(0);
 const [activeTab, setActiveTab] = useState<"file" | "documents">("file");
 const [rhsWidth, setRhsWidth] = useState(RHS_DEFAULT);
 const [rhsCollapsed, setRhsCollapsed] = useState(false);
 const [isResizing, setIsResizing] = useState(false);
 const [lockHovered, setLockHovered] = useState(false);
 const [lockPhase, setLockPhase] = useState<"locked" | "unlocking" | "gone">("locked");
 const centerScrollRef = useRef<HTMLDivElement>(null);
 // Remembered scroll position per procedure view
 const scrollMemory = useRef<Record<string, number>>({});
 const prevActiveViewRef = useRef<string>("automation");
 const [showScrollTop, setShowScrollTop] = useState(false);

 const [stepsCollapsed, setStepsCollapsed] = useState(false);
 const [activeView, setActiveView] = useState<"automation" | "populate-checklists" | "generate-letters" | "mapping-tb" | "proposed-adj-entries" | "financial-statements" | "notes-generator" | "inspection-checklist" | "capital-asset-amortization" | "aged-ar-analysis" | "final-signoffs" | "completion-archive" | "dispatch-package">("automation");
 const [assignments, setAssignments] = useState<Record<string, string>>({});
 const [openThreadMenu, setOpenThreadMenu] = useState<string | null>(null);
 // The document open in the right panel, and how the panel was before it opened
 const [openDoc, setOpenDoc] = useState<WorkspaceDoc | null>(null);
 const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(new Set());
 const rootRef = useRef<HTMLDivElement>(null);
 const rhsRef = useRef<HTMLElement>(null);
 const panelBefore = useRef({ collapsed: false, tab: "file" as "file" | "documents", scroll: 0, focus: null as HTMLElement | null });
 const restorePanel = useRef(false);
 const facts = useMemo(() => engagementFacts(engagement.name, engagement.code), [engagement]);
 const [group, groupTitle] = openDoc?.content.split(":") ?? [];
 const EditablePreview = LUKA_EXTRAS && groupTitle ? EDITABLE_PREVIEWS[group] : undefined;
 const previewing = !!openDoc && !EditablePreview;
 const openTitle = (g: string) => (group === g ? groupTitle : null);

 const [previewWidth, setPreviewWidth] = useState(PREVIEW_MIN);
 useLayoutEffect(() => {
 const root = rootRef.current;
 const luka = root?.closest<HTMLElement>(".luka-alive");
 if (!root || !luka) return;
 // offsetWidth, not the animated size, so a page is laid out once
 const measure = () => setPreviewWidth(Math.round(Math.max(PREVIEW_MIN, Math.min(luka.offsetWidth * PREVIEW_SHARE, root.offsetWidth - CENTER_MIN))));
 measure();
 const ro = new ResizeObserver(measure);
 ro.observe(root);
 return () => ro.disconnect();
 }, []);

 const openDocument = (doc: WorkspaceDoc) => {
 if (!openDoc) panelBefore.current = { collapsed: rhsCollapsed, tab: activeTab, scroll: rhsRef.current?.scrollTop ?? 0, focus: document.activeElement as HTMLElement | null };
 setOpenDoc(doc);
 };
 /** Back to the panel as it was: its width, tab and scroll position */
 const closeDocument = useCallback(() => {
 restorePanel.current = true;
 setRhsCollapsed(panelBefore.current.collapsed);
 setActiveTab(panelBefore.current.tab);
 setOpenDoc(null);
 }, []);
 /** Back to the Documents list, at the panel's normal width */
 const backToDocuments = () => {
 if (panelBefore.current.collapsed || panelBefore.current.tab !== "documents") panelBefore.current.scroll = 0;
 panelBefore.current.collapsed = false;
 panelBefore.current.tab = "documents";
 closeDocument();
 };
 useLayoutEffect(() => {
 if (openDoc || !restorePanel.current) return;
 restorePanel.current = false;
 rhsRef.current?.scrollTo({ top: panelBefore.current.scroll });
 panelBefore.current.focus?.focus({ preventScroll: true });
 }, [openDoc]);

 const saveDocument = (doc: WorkspaceDoc) => {
 if (savedIds.has(doc.id)) return;
 setSavedIds((prev) => new Set(prev).add(doc.id));
 toast("Saved to engagement", { description: doc.name });
 };
 const downloadDocument = (doc: WorkspaceDoc) => toast("Download started", { description: doc.name });

 const TEAM_MEMBERS = [
 { name: "Sarah Chen", initials: "SC", color: "var(--la-pill)" },
 { name: "Marcus Patel", initials: "MP", color: "var(--la-pill)" },
 { name: "Elena Rodriguez", initials: "ER", color: "var(--la-pill)" },
 { name: "David Kim", initials: "DK", color: "var(--la-pill)" },
 { name: "Priya Sharma", initials: "PS", color: "var(--la-pill)" },
 ];

 useEffect(() => {
 if (!openThreadMenu) return;
 const close = (e: MouseEvent) => {
 const target = e.target as HTMLElement;
 if (!target.closest("[data-thread-menu]")) setOpenThreadMenu(null);
 };
 document.addEventListener("mousedown", close);
 return () => document.removeEventListener("mousedown", close);
 }, [openThreadMenu]);

 useEffect(() => {
 if (!isResizing) return;
 const onMove = (e: MouseEvent) => {
 const next = (rhsRef.current?.getBoundingClientRect().right ?? window.innerWidth) - e.clientX;
 setRhsWidth(Math.min(RHS_MAX, Math.max(RHS_MIN, next)));
 };
 const onUp = () => setIsResizing(false);
 document.body.style.cursor = "col-resize";
 document.body.style.userSelect = "none";
 window.addEventListener("mousemove", onMove);
 window.addEventListener("mouseup", onUp);
 return () => {
 document.body.style.cursor = "";
 document.body.style.userSelect = "";
 window.removeEventListener("mousemove", onMove);
 window.removeEventListener("mouseup", onUp);
 };
 }, [isResizing]);

 useEffect(() => {
 const t1 = setTimeout(() => setShowHeadline(true), HEADLINE_DELAY);
 const t2 = setTimeout(() => setVisibleCount(1), STEPS_START_DELAY);
 return () => {
 clearTimeout(t1);
 clearTimeout(t2);
 };
 }, []);

 useEffect(() => {
 if (visibleCount === 0 || visibleCount >= CENTER_STEPS.length) return;
 const t = setTimeout(() => setVisibleCount((c) => c + 1), STEP_INTERVAL);
 return () => clearTimeout(t);
 }, [visibleCount]);

 const allDone = visibleCount >= CENTER_STEPS.length;

 useEffect(() => {
 if (!allDone) return;
 setLockPhase("gone");
 onComplete?.();
 }, [allDone, onComplete]);

 useEffect(() => {
 if (visibleCount <= 1) return;
 const el = centerScrollRef.current;
 if (!el) return;
 el.scrollTo({ top: el.scrollHeight, behavior: scrollBehavior() });
 }, [visibleCount]);

 useEffect(() => {
 if (!allDone) return;
 const el = centerScrollRef.current;
 if (!el) return;
 // Wait for the completion card's enter animation to render, then scroll to bottom
 const t = setTimeout(() => {
 el.scrollTo({ top: el.scrollHeight, behavior: scrollBehavior() });
 }, 800);
 return () => clearTimeout(t);
 }, [allDone]);

 useEffect(() => {
 const el = centerScrollRef.current;
 if (!el) return;
 const onScroll = () => {
 setShowScrollTop(el.scrollTop > 200);
 // Persist scroll position for every thread view (non-automation)
 if (activeView !== "automation") {
 scrollMemory.current[activeView] = el.scrollTop;
 }
 };
 el.addEventListener("scroll", onScroll, { passive: true });
 return () => el.removeEventListener("scroll", onScroll);
 }, [activeView]);

 // On entering any thread view, restore saved scroll position
 // (or auto-scroll to bottom on the first visit).
 useEffect(() => {
 const remembered = activeView !== "automation";
 const prev = prevActiveViewRef.current;
 prevActiveViewRef.current = activeView;
 if (!remembered || prev === activeView) return;
 const el = centerScrollRef.current;
 if (!el) return;
 const saved = scrollMemory.current[activeView];
 const t = setTimeout(() => {
 if (typeof saved === "number") {
 el.scrollTo({ top: saved, behavior: "auto" });
 } else {
 el.scrollTo({ top: el.scrollHeight, behavior: scrollBehavior() });
 }
 }, 120);
 return () => clearTimeout(t);
 }, [activeView]);




 const documentsTip = `${LUKA_DOCS.length} ${LUKA_DOCS.length === 1 ? "document" : "documents"} prepared by Luka`;
 // Synchronized RHS reveal — each group appears as its matching center step completes
 const rhsGroupsState = RHS_GROUPS.map((g) => {
 const groupVisible = visibleCount >= g.revealAt;
 const items = g.items.map((it) => ({...it, visible: groupVisible }));
 return {...g, items };
 });

 return (
 <div ref={rootRef} className="flex-1 flex min-w-0 overflow-hidden" style={{ contain: "layout paint" }}>
 {/* Center column */}
 <div ref={centerScrollRef} className="la-ws-center flex-1 min-w-0 overflow-x-hidden overflow-y-auto relative" style={{ contain: "layout paint" }}>
 {activeView !== "automation" && (
 <button
 onClick={() => setActiveView("automation")}
 className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all"
 style={{
 background: "var(--la-white)",
 border: "1.5px solid var(--la-line)",
 boxShadow: "var(--la-card-shadow)",
 color: "var(--la-accent)",
 }}
 title="Back to automation"
 aria-label="Back to automation"
 >
 <ArrowLeft size={15} strokeWidth={1.5} />
 </button>
 )}
 {activeView === "populate-checklists" ? (
 <PopulateChecklistsView
 variant={variant}
 activePreview={openTitle("checklist")}
 onPreview={(title) => openDocument(generatedDoc("checklist", title))}
 />
 ) : activeView === "generate-letters" ? (
 <GenerateLettersView activePreview={openTitle("letter")} onPreview={(title) => openDocument(generatedDoc("letter", title))} />
 ) : activeView === "mapping-tb" ? (
 <MappingTBView />
 ) : activeView === "proposed-adj-entries" ? (
 <ProposedAdjEntriesView />
 ) : activeView === "financial-statements" ? (
 <FinancialStatementsView
 activePreview={openTitle("statement")}
 onPreview={(section) => openDocument(generatedDoc("statement", section))}
 />
 ) : activeView === "notes-generator" ? (
 <NotesGeneratorView activePreview={openTitle("note")} onPreview={(title) => openDocument(generatedDoc("note", title))} />
 ) : activeView === "inspection-checklist" ? (
 <InspectionChecklistView />
 ) : activeView === "capital-asset-amortization" ? (
 <CapitalAssetAmortizationView />
 ) : activeView === "aged-ar-analysis" ? (
 <AgedARAnalysisView />
 ) : activeView === "final-signoffs" ? (
 <FinalSignoffsView />
 ) : activeView === "completion-archive" ? (
 <CompletionArchiveView />
 ) : activeView === "dispatch-package" ? (
 <DispatchPackageView openDocId={openDoc?.id} onOpen={openDocument} onDownload={downloadDocument} />
 ) : (
 <div className="w-full max-w-full md:max-w-[92%] lg:max-w-[960px] mx-auto px-6 py-8 transition-all duration-500 ease-out">
 <div className="flex items-start gap-4">
 <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
 <LukaMark working={!allDone} />
 </div>

 <div className="min-w-0 flex-1">
 <AnimatePresence>
 {showHeadline && (
 <motion.p
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.45 }}
 className="text-[15px] leading-relaxed"
 style={{
 color: "var(--la-text)",
 fontFamily: "inherit",
 }}
 >
 Engagement automated has started. I'll process each file and tell you what's still missing or requires review.
 </motion.p>
 )}
 </AnimatePresence>

 {showHeadline && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 transition={{ delay: 0.4, duration: 0.45 }}
 className="mt-5 flex items-center gap-2"
 >
 <span
 className="text-[14px] font-medium"
 style={{ color: "var(--la-text)" }}
 >
 {allDone ? (
 <span className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setStepsCollapsed((c) => !c)}
 aria-label={stepsCollapsed ? "Expand steps" : "Collapse steps"}
 className="inline-flex items-center justify-center w-5 h-5 rounded-[4px] transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: "1px solid var(--la-field-line)",
 background: "var(--la-white)",
 color: "var(--la-text-2)",
 }}
 >
 {stepsCollapsed ? <Plus size={12} strokeWidth={1.5} /> : <Minus size={12} strokeWidth={1.5} />}
 </button>
 Engagement Automation complete
 </span>
 ) : (
 "Engagement Automation in progress"
 )}
 </span>
 {!allDone && (
 <span className="flex items-center gap-1">
 {[0, 1, 2].map((i) => (
 <motion.span
 key={i}
 className="la-ws-dot w-1.5 h-1.5 rounded-full"
 style={{ background: "var(--la-accent)" }}
 animate={{ opacity: [0.3, 1, 0.3] }}
 transition={{
 duration: 1.5,
 repeat: Infinity,
 ease: "easeInOut",
 delay: i * 0.25,
 }}
 />
 ))}
 </span>
 )}
 {allDone && onRerun && (
 <button
 type="button"
 onClick={onRerun}
 title="Rerun automation"
 className="ml-2 w-7 h-7 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: "1px solid var(--la-line)",
 background: "var(--la-white)",
 color: "var(--la-text-2)",
 }}
 >
 <RefreshCw size={12} strokeWidth={1.5} />
 </button>
 )}
 </motion.div>
 )}

 <div className="mt-3" style={{ display: stepsCollapsed ? "none" : undefined }}>
 <AnimatePresence initial={false}>
 {CENTER_STEPS.slice(0, visibleCount).map((step, idx) => (
 <motion.div
 key={idx}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, ease: "easeOut" }}
 style={{ borderTop: "1px solid var(--la-line)" }}
 className="flex items-center gap-3 py-3"
 >
 <span
 className="flex-1 text-[14px]"
 style={{
 color: "var(--la-text-2)",
 fontFamily: "inherit",
 }}
 >
 {step.title}
 </span>
 {step.needsReview ? (
 <motion.div
 initial={{ scale: 0.6, opacity: 0 }}
 animate={{ scale: 1, opacity: 1 }}
 transition={{ type: "spring", stiffness: 360, damping: 22 }}
 className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
 style={{
 background: "var(--la-warning-soft)",
 color: "var(--la-warning-text)",
 border: "1px solid var(--la-warning-line)",
 }}
 >
 <AlertCircle size={11} strokeWidth={1.5} />
 {step.needsReview} Needs Review
 </motion.div>
 ) : (
 <motion.div
 initial={{ scale: 0.6, opacity: 0 }}
 animate={{ scale: 1, opacity: 1 }}
 transition={{ type: "spring", stiffness: 360, damping: 22 }}
 className="shrink-0"
 >
 <CheckCircle2
 size={18}
 style={{ color: "var(--la-success)" }}
 strokeWidth={1.5}
 />
 </motion.div>
 )}
 </motion.div>
 ))}
 </AnimatePresence>
 </div>

 <AnimatePresence>
 {allDone && (
 <motion.div
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.5, ease: "easeOut", delay: 0.2 }}
 className="mt-6 flex items-start gap-4 p-5 rounded-[12px]"
 style={{
 background: "var(--la-panel-bg)",
 border: "1px solid var(--la-border-accent)",
 }}
 >
 <div className="shrink-0 w-8 h-8 flex items-center justify-center">
 <LukaMark />
 </div>
 <div className="min-w-0 flex-1">
 <p
 className="text-[14px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: "inherit" }}
 >
 Luka
 </p>
 <p
 className="mt-2 text-[14px] leading-relaxed"
 style={{ color: "var(--la-text-2)", fontFamily: "inherit" }}
 >
 I've completed the engagement automation and it's now ready for your review. Please click on the{" "}
 <span
 className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12.5px] font-medium align-middle"
 style={{
 background: "var(--la-rail-bg)",
 border: "1px solid var(--la-line)",
 color: "var(--la-text)",
 }}
 >
 <span
 className="w-2 h-2 rounded-full"
 style={{ background: "var(--la-warning)" }}
 />
 flagged threads
 </span>{" "}
 in the right-hand side menu to clear them and move forward to completion.
 </p>
 <div
 className="mt-4 flex items-center gap-2 text-[13px]"
 style={{ color: "var(--la-text-2)", fontFamily: "inherit" }}
 >
 <ArrowRight size={14} strokeWidth={1.5} />
 <span>Awaiting your review — I'll stand by.</span>
 </div>

 <AnimatePresence>
 {showScrollTop && (
 <motion.button
 initial={{ opacity: 0, scale: 0.8 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.8 }}
 transition={{ duration: 0.2 }}
 onClick={() => {
 centerScrollRef.current?.scrollTo({ top: 0, behavior: scrollBehavior() });
 }}
 className="absolute bottom-8 right-8 z-30 w-10 h-10 rounded-full flex items-center justify-center transition-all"
 style={{
 background: "var(--la-white)",
 border: "1.5px solid var(--la-line)",
 boxShadow: "var(--la-card-shadow)",
 color: "var(--la-accent)",
 }}
 title="Scroll to top"
 >
 <ArrowUp size={18} strokeWidth={1.5} />
 </motion.button>
 )}
 </AnimatePresence>
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 </div>
 </div>
 )}
 </div>

 {/* RHS Engagement File Progress */}
 <motion.aside
 ref={rhsRef}
 initial={{ x: 40, opacity: 0 }}
 animate={{ x: 0, opacity: 1, width: previewing ? previewWidth : rhsCollapsed || EditablePreview ? RHS_COLLAPSED : rhsWidth }}
 transition={{ type: "spring", stiffness: 280, damping: 30 }}
 className={`shrink-0 relative overflow-x-hidden ${previewing ? "overflow-y-hidden" : "overflow-y-auto"}`}
 style={{
 background: "var(--la-white)",
 borderLeft: "1px solid var(--la-line)",
 }}
 >
 {previewing && (
 <DocumentPreview
 doc={openDoc}
 facts={facts}
 width={previewWidth - 1}
 saved={savedIds.has(openDoc.id)}
 onBack={backToDocuments}
 onClose={closeDocument}
 onSave={() => saveDocument(openDoc)}
 onDownload={() => downloadDocument(openDoc)}
 />
 )}
 {/* Collapsed rail */}
 {!previewing && (rhsCollapsed || EditablePreview) && (
 <div className="h-full flex flex-col items-center pt-4 gap-3">
 <button
 type="button"
 onClick={() => {
 setOpenDoc(null);
 setRhsCollapsed(false);
 }}
 title="Open Engagement File Progress"
 aria-label="Open Engagement File Progress"
 className="w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)] focus-visible:outline-none"
 style={{ border: "1px solid var(--la-line)", background: "var(--la-white)", color: "var(--la-text-2)" }}
 >
 <PanelRightOpen size={14} strokeWidth={1.5} />
 </button>
 <div className="flex-1 flex items-start justify-center pt-2">
 <span
 className="text-[13px] font-medium uppercase"
 style={{
 color: "var(--la-text-2)",
 writingMode: "vertical-rl",
 transform: "rotate(180deg)",
 fontFamily: "inherit",
 }}
 >
 <ListChecks size={12} className="inline mr-1.5 -mt-0.5" />
 Engagement File Progress
 </span>
 </div>
 </div>
 )}
 {/* Stays mounted behind an open document, so closing it finds the panel as it was */}
 <div hidden={previewing || rhsCollapsed || !!EditablePreview}>
 {/* Resize handle */}
 <div
 onMouseDown={(e) => {
 e.preventDefault();
 setIsResizing(true);
 }}
 className="absolute top-0 left-0 h-full w-1.5 -translate-x-1/2 cursor-col-resize z-10 group"
 style={{ background: "transparent" }}
 >
 <div
 className="h-full w-px mx-auto transition-colors"
 style={{
 background: isResizing ? "var(--la-accent)" : "transparent",
 }}
 />
 <div
 className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px opacity-0 group-hover:opacity-100 transition-opacity"
 style={{ background: "var(--la-accent)" }}
 />
 </div>

 {/* Lock overlay — blocks interactions until automation completes */}
 <AnimatePresence>
 {lockPhase !== "gone" && (
 <motion.div
 key="lock-overlay"
 initial={{ opacity: 1 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.6, ease: "easeOut" }}
 onMouseEnter={() => setLockHovered(true)}
 onMouseLeave={() => setLockHovered(false)}
 className="absolute inset-0 z-20"
 style={{
 cursor: lockPhase === "locked" ? "not-allowed" : "default",
 background:
 lockPhase === "locked"
 ? "color-mix(in srgb, var(--la-white) 55%, transparent)"
 : "transparent",
 backdropFilter:
 lockPhase === "locked" ? "blur(1px)" : "none",
 transition: "background 0.25s ease, backdrop-filter 0.25s ease",
 }}
 >
 <AnimatePresence mode="wait">
 {(lockPhase === "locked" || lockPhase === "unlocking") && (
 <div
 className="fixed pointer-events-none z-10"
 style={{
 top: "50vh",
 right: `${rhsWidth / 2}px`,
 transform: "translate(50%, -50%)",
 }}
 >
 <motion.div
 key={lockPhase}
 initial={{ opacity: 0, scale: 0.7 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.7 }}
 transition={{ type: "spring", stiffness: 320, damping: 22 }}
 className="flex flex-col items-center gap-2"
 >
 <div
 className="w-12 h-12 rounded-full flex items-center justify-center"
 style={{
 background: "var(--la-rail-bg)",
 border: "1px solid var(--la-line)",
 boxShadow: "var(--la-card-shadow)",
 }}
 >
 {lockPhase === "unlocking" ? (
 <motion.div
 initial={{ rotate: -12 }}
 animate={{ rotate: 0 }}
 transition={{ type: "spring", stiffness: 260, damping: 18 }}
 >
 <LockOpen size={20} style={{ color: "var(--la-success)" }} strokeWidth={1.5} />
 </motion.div>
 ) : (
 <Lock size={20} style={{ color: "var(--la-text-2)" }} strokeWidth={1.5} />
 )}
 </div>
 <span
 className="text-[13px] font-medium px-2 py-0.5 rounded-full text-center"
 style={{
 background: "var(--la-white)",
 color:
 lockPhase === "unlocking"
 ? "var(--la-success-text)"
 : "var(--la-text-2)",
 border: "1px solid var(--la-line)",
 fontFamily: "inherit",
 }}
 >
 {lockPhase === "unlocking" ? "File unlocked" : "Locked while Luka works"}
 </span>
 </motion.div>
 </div>
 )}
 </AnimatePresence>
 </motion.div>
 )}
 </AnimatePresence>

 <div className="px-5 pt-5 pb-3">
 <div className="flex items-center justify-between gap-2">
 <span
 className="text-[16px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: "inherit" }}
 >
 Engagement File Progress
 </span>
 <button
 type="button"
 onClick={() => setRhsCollapsed(true)}
 title="Close panel"
 aria-label="Close Engagement File Progress"
 className="w-6 h-6 rounded-[6px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)] focus-visible:outline-none"
 style={{ color: "var(--la-text-2)" }}
 >
 <X size={14} strokeWidth={1.5} />
 </button>
 </div>
 <div className="mt-3 flex items-center gap-4 text-[14px]" style={{ borderBottom: "1px solid var(--la-line)" }}>
 <button
 type="button"
 onClick={() => setActiveTab("file")}
 className="pb-2 font-medium"
 style={{
 color: activeTab === "file" ? "var(--la-text)" : "var(--la-text-2)",
 borderBottom: activeTab === "file" ? "2px solid var(--la-accent)" : "2px solid transparent",
 }}
 >
 File
 </button>
 <LukaTip label={documentsTip}>
 <button
 type="button"
 aria-label={`Documents, ${documentsTip}`}
 onClick={() => setActiveTab("documents")}
 className="pb-2 font-medium flex items-center gap-1.5"
 style={{
 color: activeTab === "documents" ? "var(--la-text)" : "var(--la-text-2)",
 borderBottom: activeTab === "documents" ? "2px solid var(--la-accent)" : "2px solid transparent",
 }}
 >
 Documents
 <span
 className="px-1.5 py-0.5 rounded-full text-[12px]"
 style={{ background: "var(--la-accent-soft)", color: "var(--la-accent-text)" }}
 >
 {LUKA_DOCS.length}
 </span>
 </button>
 </LukaTip>
 </div>
 </div>

 <div hidden={activeTab !== "documents"}>
 <DocumentsTab openId={openDoc?.id} savedIds={savedIds} onOpen={openDocument} onSave={saveDocument} onDownload={downloadDocument} />
 </div>
 <div className="px-3 pb-6" hidden={activeTab !== "file"}>


 {rhsGroupsState.map((g) => (
 <PanelSection
 key={g.title}
 title={g.title}
 badge={
 <AnimatePresence>
 {!allDone && (
 <motion.span
 initial={{ opacity: 0, scale: 0.6 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.6 }}
 transition={{ duration: 0.3 }}
 >
 <Lock size={10} style={{ color: "var(--la-text-2)" }} />
 </motion.span>
 )}
 </AnimatePresence>
 }
 >
 <AnimatePresence initial={false}>
 {g.items.map((it, ii) =>
 it.visible ? (
 <motion.div
 key={ii}
 initial={{ opacity: 0, x: 8 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{ duration: 0.3, ease: "easeOut" }}
 onClick={() => {
 if (!allDone) return;
 if (it.label === "Populate Checklists") {
 setActiveView("populate-checklists");
 } else if (it.label === "Generate Letters") {
 setActiveView("generate-letters");
 } else if (it.label === "Mapping TB") {
 setActiveView("mapping-tb");
 } else if (it.label === "Proposed Adj. Entries") {
 setActiveView("proposed-adj-entries");
 } else if (it.label === "Financial Statements Generation") {
 setActiveView("financial-statements");
 } else if (it.label === "Notes Generator") {
 setActiveView("notes-generator");
 } else if (it.label === "Inspection File Status Checklist") {
 setActiveView("inspection-checklist");
 } else if (it.label === "Capital Asset Amortization") {
 setActiveView("capital-asset-amortization");
 } else if (it.label === "Aged AR Analysis") {
 setActiveView("aged-ar-analysis");
 } else if (it.label === "Final Signoffs") {
 setActiveView("final-signoffs");
 } else if (it.label === "Completion & Archive") {
 setActiveView("completion-archive");
 } else if (it.label === "Dispatching FS Package Delivery") {
 setActiveView("dispatch-package");
 }
 }}
 className={`${PANEL_ROW} ${
 (allDone && (it.label === "Populate Checklists" || it.label === "Generate Letters" || it.label === "Mapping TB" || it.label === "Proposed Adj. Entries" || it.label === "Financial Statements Generation" || it.label === "Notes Generator" || it.label === "Inspection File Status Checklist" || it.label === "Capital Asset Amortization" || it.label === "Aged AR Analysis")) || it.label === "Final Signoffs" || it.label === "Completion & Archive" || it.label === "Dispatching FS Package Delivery"
 ? "cursor-pointer hover:bg-[var(--la-hover-bg)]"
 : ""
 } ${
 (activeView === "populate-checklists" && it.label === "Populate Checklists") ||
 (activeView === "generate-letters" && it.label === "Generate Letters") ||
 (activeView === "mapping-tb" && it.label === "Mapping TB") ||
 (activeView === "proposed-adj-entries" && it.label === "Proposed Adj. Entries") ||
 (activeView === "financial-statements" && it.label === "Financial Statements Generation") ||
 (activeView === "notes-generator" && it.label === "Notes Generator") ||
 (activeView === "inspection-checklist" && it.label === "Inspection File Status Checklist") ||
 (activeView === "capital-asset-amortization" && it.label === "Capital Asset Amortization") ||
 (activeView === "aged-ar-analysis" && it.label === "Aged AR Analysis") ||
 (activeView === "final-signoffs" && it.label === "Final Signoffs") ||
 (activeView === "completion-archive" && it.label === "Completion & Archive") ||
 (activeView === "dispatch-package" && it.label === "Dispatching FS Package Delivery")
 ? "bg-[var(--la-tint-9)]"
 : ""
 }`}
 >
 <motion.span
 className="w-2 h-2 rounded-full shrink-0"
 style={{
 background:
 it.status === "done"
 ? "var(--la-success)"
 : it.status === "pending"
 ? "var(--la-warning)"
 : "var(--la-muted)",
 }}
 />
 <Tooltip>
 <TooltipTrigger asChild>
 <span
 className={PANEL_ROW_TEXT}
 style={{
 color: "var(--la-text-2)",
 fontFamily: "inherit",
 }}
 >
 {it.label}
 </span>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6}>
 {it.label}
 </TooltipContent>
 </Tooltip>
 {assignments[it.label] && (() => {
 const m = TEAM_MEMBERS.find((tm) => tm.name === assignments[it.label]);
 if (!m) return null;
 return (
 <span
 title={`Assigned to ${m.name}`}
 className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-medium"
 style={{ background: m.color, border: "1px solid var(--la-field-line)", color: "var(--la-text)", fontFamily: "inherit" }}
 >
 {m.initials}
 </span>
 );
 })()}
 <div className="relative shrink-0" data-thread-menu>
 <button
 type="button"
 onClick={(e) => {
 e.stopPropagation();
 setOpenThreadMenu(openThreadMenu === it.label ? null : it.label);
 }}
 className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-[var(--la-hover-bg)]"
 style={{ color: "var(--la-text-2)" }}
 aria-label="Thread actions"
 >
 <MoreVertical size={13} strokeWidth={1.5} />
 </button>
 <AnimatePresence>
 {openThreadMenu === it.label && (
 <motion.div
 initial={{ opacity: 0, y: -4, scale: 0.96 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: -4, scale: 0.96 }}
 transition={{ duration: 0.14 }}
 onClick={(e) => e.stopPropagation()}
 className="absolute right-0 top-full mt-1 z-40 min-w-[200px] py-1 rounded-[8px]"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-line)",
 boxShadow: "var(--la-menu-shadow)",
 fontFamily: "inherit",
 }}
 >
 <div
 className="flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium uppercase"
 style={{ color: "var(--la-text-2)" }}
 >
 <UserPlus size={11} strokeWidth={1.5} />
 Assign to team member
 </div>
 <div style={{ borderTop: "1px solid var(--la-line)" }} />
 {TEAM_MEMBERS.map((m) => {
 const selected = assignments[it.label] === m.name;
 return (
 <button
 key={m.name}
 type="button"
 onClick={() => {
 setAssignments((prev) => {
 const next = {...prev };
 if (selected) delete next[it.label];
 else next[it.label] = m.name;
 return next;
 });
 setOpenThreadMenu(null);
 }}
 className="w-full flex items-center gap-2 px-3 py-2 text-[14.5px] leading-snug hover:bg-[var(--la-hover-bg)] min-w-0"
 style={{ color: "var(--la-text-2)" }}
 >
 <span
 className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-medium shrink-0"
 style={{ background: m.color, border: "1px solid var(--la-field-line)", color: "var(--la-text)" }}
 >
 {m.initials}
 </span>
 <span className="flex-1 min-w-0 truncate text-left">{m.name}</span>
 {selected && <Check size={12} style={{ color: "var(--la-success)" }} strokeWidth={1.5} />}
 </button>
 );
 })}
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 </motion.div>
 ) : null
 )}
 </AnimatePresence>
 </PanelSection>
 ))}
 </div>
 </div>
 </motion.aside>

 <AnimatePresence initial={false}>
 {EditablePreview && <EditablePreview key={openDoc?.id} title={groupTitle} onClose={closeDocument} />}
 </AnimatePresence>
 </div>
 );
};

export default EngagementAutomationView;
