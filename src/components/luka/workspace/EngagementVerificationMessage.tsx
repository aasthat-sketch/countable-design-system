import { scrollBehavior } from "./lukaMotion";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, CheckCircle2, Lock, Clock, Users, Sparkles, RotateCcw, Plus, Minus, UploadCloud, FileCheck2, FileX2, Loader2, Eye, Trash2, FileText } from "lucide-react";
import { LukaMark } from "../LukaMark";

interface StepDef {
 title: string;
 details: string[];
}

const STEPS: StepDef[] = [
 {
 title: "Collecting prior year engagement data from the system",
 details: ["Entity Name", "Engagement ID", "Period year end date"],
 },
 {
 title: "Validating source connections and available connector",
 details: [
 "Source connection established. Connected to QuickBooks",
 "Plaid connection established",
 "Available connectors gathered",
 ],
 },
 {
 title: "Checking team members available for this engagement",
 details: [
 "Added 3 team members",
 "John Doe (Preparer), Jim Lekar (Reviewer) and Phoenix Marie (Partner)",
 ],
 },
 {
 title: "Validating components",
 details: ["Header component added", "Footer component added"],
 },
 {
 title: "Checking signature",
 details: ["Signature component available"],
 },
 {
 title: "Available default templates in My Templates",
 details: ["Letter template added", "Management responsibility template added"],
 },
 {
 title: "Available checklists along with responses identified",
 details: ["All engagement checklists pulled"],
 },
 {
 title: "Checking for financial statement template with notes",
 details: ["All default templates fetched", "Notes available"],
 },
 {
 title: "Checking credits availibility for engagement automation",
 details: ["Sufficient credits available for full automation"],
 },
];

// +25% slower for ~20% perceived slowdown
const STEP_INTERVAL = 1375;
const HEADLINE_DELAY = 440;
const STEPS_START_DELAY = 1500;

interface EngagementVerificationMessageProps {
 onLoadingChange?: (loading: boolean) => void;
 onInitialize?: () => void;
 variant?: "default" | "upload";
}

const EngagementVerificationMessage = ({
 onLoadingChange,
 onInitialize,
 variant = "default",
}: EngagementVerificationMessageProps) => {
 const [runId, setRunId] = useState(0);
 const [showHeadline, setShowHeadline] = useState(false);
 const [visibleCount, setVisibleCount] = useState(0);
 const [completedCount, setCompletedCount] = useState(0);
 const [openSteps, setOpenSteps] = useState<Set<number>>(new Set());
 const [time, setTime] = useState(() =>
 new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
 );

 useEffect(() => {
 onLoadingChange?.(true);
 const t1 = setTimeout(() => setShowHeadline(true), HEADLINE_DELAY);
 const t2 = setTimeout(() => setVisibleCount(1), STEPS_START_DELAY);
 return () => {
 clearTimeout(t1);
 clearTimeout(t2);
 };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [runId]);

 useEffect(() => {
 if (visibleCount === 0 || visibleCount >= STEPS.length) return;
 const t = setTimeout(() => setVisibleCount((c) => c + 1), STEP_INTERVAL);
 return () => clearTimeout(t);
 }, [visibleCount]);

 useEffect(() => {
 if (completedCount >= visibleCount - (visibleCount >= STEPS.length ? 0 : 1)) return;
 const t = setTimeout(
 () => setCompletedCount((c) => Math.min(c + 1, STEPS.length)),
 STEP_INTERVAL - 250
 );
 return () => clearTimeout(t);
 }, [visibleCount, completedCount]);

 const allDone = completedCount >= STEPS.length;

 useEffect(() => {
 if (allDone) onLoadingChange?.(false);
 }, [allDone, onLoadingChange]);

 const bottomAnchorRef = useRef<HTMLDivElement>(null);
 useEffect(() => {
 if (visibleCount === 0) return;
 const id = window.setTimeout(() => {
 bottomAnchorRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "end" });
 }, 80);
 return () => window.clearTimeout(id);
 }, [visibleCount, completedCount, allDone]);

 const handleRerun = () => {
 setShowHeadline(false);
 setVisibleCount(0);
 setCompletedCount(0);
 setOpenSteps(new Set());
 setTime(
 new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
 );
 setRunId((r) => r + 1);
 };

 const toggleStep = (idx: number, isDone: boolean) => {
 if (!isDone || !allDone) return;
 setOpenSteps((prev) => {
 const next = new Set(prev);
 if (next.has(idx)) next.delete(idx);
 else next.add(idx);
 return next;
 });
 };

 const [stepsCollapsed, setStepsCollapsed] = useState(false);

 const toggleAllSteps = () => {
 if (!allDone) return;
 setStepsCollapsed((c) => !c);
 };

 return (
 <div className="w-full max-w-full md:max-w-[92%] lg:max-w-[960px] mx-auto px-6 py-8 transition-all duration-500 ease-out">
 <div className="flex items-start gap-4">
 {/* Luka avatar — animated GIF while responding, static when done */}
 <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
 <LukaMark working={!allDone} />
 </div>

 <div className="min-w-0 flex-1">
 {/* Headline */}
 <AnimatePresence>
 {showHeadline && (
 <motion.p
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.5 }}
 className="text-[15px] leading-relaxed"
 style={{
 color: "var(--la-text)",
 fontFamily: "inherit",
 }}
 >
 Before initializing automation for this engagement, I'll verify
 the engagement details to gather the required information for a
 seamless automation setup
 </motion.p>
 )}
 </AnimatePresence>

 {/* Status line */}
 {showHeadline && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 transition={{ delay: 0.5, duration: 0.5 }}
 className="mt-4 flex items-center gap-2"
 >
 <span
 className="text-[14px] font-medium"
 style={{ color: "var(--la-text)" }}
 >
 {allDone ? (
 <span className="flex items-center gap-2">
 <button
 type="button"
 onClick={toggleAllSteps}
 aria-label={stepsCollapsed ? "Expand all steps" : "Collapse all steps"}
 className="inline-flex items-center justify-center w-5 h-5 rounded-[4px] transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: "1px solid var(--la-field-line)",
 background: "var(--la-white)",
 color: "var(--la-text-2)",
 }}
 >
 {stepsCollapsed ? <Plus size={12} strokeWidth={1.5} /> : <Minus size={12} strokeWidth={1.5} />}
 </button>
 Engagement Verification complete
 </span>
 ) : (
 "Engagement Verificaiton in progress"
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
 </motion.div>
 )}

 {/* Steps */}
 <div className="mt-3" style={{ display: stepsCollapsed ? "none" : undefined }}>
 <AnimatePresence initial={false}>
 {STEPS.slice(0, visibleCount).map((step, idx) => {
 const isDone = idx < completedCount;
 const isOpen = openSteps.has(idx);
 return (
 <motion.div
 key={idx}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.4, ease: "easeOut" }}
 style={{ borderTop: "1px solid var(--la-line)" }}
 >
 <button
 type="button"
 onClick={() => toggleStep(idx, isDone)}
 disabled={!isDone || !allDone}
 className="w-full flex items-center gap-3 py-3 text-left"
 style={{ cursor: isDone && allDone ? "pointer" : "default" }}
 aria-expanded={isOpen}
 >
 <motion.span
 animate={{ rotate: isOpen ? 0 : -90 }}
 transition={{ duration: 0.2 }}
 className="shrink-0 inline-flex"
 style={{ color: "var(--la-text-2)" }}
 >
 <ChevronDown size={14} />
 </motion.span>
 <span
 className="flex-1 text-[14px]"
 style={{
 color: isDone ? "var(--la-text-2)" : "var(--la-text-2)",
 fontFamily: "inherit",
 }}
 >
 {step.title}
 </span>
 {isDone ? (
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
 ) : (
 <motion.div
 className="w-[18px] h-[18px] rounded-full shrink-0"
 style={{ border: "2px solid var(--la-field-line)" }}
 animate={{
 borderColor: [
 "var(--la-field-line)",
 "var(--la-accent)",
 "var(--la-field-line)",
 ],
 }}
 transition={{ duration: 1.7, repeat: Infinity }}
 />
 )}
 </button>

 <AnimatePresence initial={false}>
 {isOpen && isDone && (
 <motion.div
 key="content"
 initial={{ height: 0, opacity: 0 }}
 animate={{ height: "auto", opacity: 1 }}
 exit={{ height: 0, opacity: 0 }}
 transition={{ duration: 0.25, ease: "easeOut" }}
 style={{ overflow: "hidden" }}
 >
 <div
 className="ml-[26px] pb-3 pl-4 flex flex-col gap-2"
 style={{ borderLeft: "1px solid var(--la-line)" }}
 >
 {step.details.map((d, i) => (
 <div
 key={i}
 className="flex items-center gap-2 text-[13px]"
 style={{
 color: "var(--la-text-2)",
 fontFamily: "inherit",
 }}
 >
 <span
 className="w-2 h-px shrink-0"
 style={{ background: "var(--la-muted)" }}
 />
 <span>{d}</span>
 </div>
 ))}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </motion.div>
 );
 })}
 </AnimatePresence>
 </div>

 {/* Heads-up + Initialize Luka */}
 <AnimatePresence>
 {allDone && (
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.45, ease: "easeOut", delay: 0.15 }}
 className="mt-5"
 >
 {variant === "upload" ? (
 <UploadPriorYearBlock onInitialize={onInitialize} />
 ) : (
 <>

 <div
 className="rounded-[12px] p-5"
 style={{
 background: "var(--la-warning-soft)",
 border: "1px solid var(--la-warning-line)",
 }}
 >
 <div className="flex items-start gap-4">
 <div
 className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
 style={{ background: "var(--la-warning-soft)" }}
 >
 <Lock size={18} style={{ color: "var(--la-warning)" }} strokeWidth={1.5} />
 </div>
 <div className="flex-1 min-w-0">
 <div
 className="text-[15px] font-medium"
 style={{
 color: "var(--la-text)",
 fontFamily: "inherit",
 }}
 >
 Heads-up before you click 'Initialize Luka'
 </div>
 <div
 className="text-[13.5px] mt-1.5"
 style={{
 color: "var(--la-text-2)",
 fontFamily: "inherit",
 }}
 >
 Clicking <span className="font-medium">'Initialize Luka'</span> kicks off engagement automation. Here's exactly what to expect:
 </div>

 <div className="grid grid-cols-3 gap-3 mt-4">
 {[
 {
 icon: Clock,
 label: "APPROX. DURATION",
 title: "2–4 mins.",
 desc: "Engagement file will be locked while automation runs.",
 },
 {
 icon: Users,
 label: "TEAM ACCESS",
 title: "Access Will Be Paused",
 desc: "Ensure Teammates are not active on the engagement file.",
 },
 {
 icon: Sparkles,
 label: "APPROX. CREDITS",
 title: "50–75 credits",
 desc: "Estimated credits needed for this automation run.",
 },
 ].map((c, i) => {
 const Icon = c.icon;
 return (
 <motion.div
 key={i}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: 0.3 + i * 0.08, duration: 0.35 }}
 className="rounded-[12px] p-3"
 style={{
 background: "color-mix(in srgb, var(--la-white) 60%, transparent)",
 border: "1px solid var(--la-warning-line)",
 }}
 >
 <div className="flex items-center gap-2">
 <div
 className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
 style={{ background: "var(--la-warning-soft)" }}
 >
 <Icon size={12} style={{ color: "var(--la-warning)" }} strokeWidth={1.5} />
 </div>
 <div
 className="text-[11px] font-medium"
 style={{ color: "var(--la-text-2)" }}
 >
 {c.label}
 </div>
 </div>
 <div
 className="mt-2 text-[13.5px] font-medium"
 style={{ color: "var(--la-text)" }}
 >
 {c.title}
 </div>
 <div
 className="mt-1 text-[11.5px] leading-snug"
 style={{ color: "var(--la-text-2)" }}
 >
 {c.desc}
 </div>
 </motion.div>
 );
 })}
 </div>
 </div>
 </div>
 </div>

 {/* Initialize Luka button */}
 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: 0.6, duration: 0.4 }}
 className="mt-5 flex flex-col items-start gap-3"
 >
 <button
 type="button"
 onClick={onInitialize}
 className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] text-[14px] font-medium text-white transition hover:brightness-95 active:brightness-90"
 style={{
 background:
 "var(--la-accent)",
 boxShadow: "var(--la-pri-shadow)",
 fontFamily: "inherit",
 }}
 >
 <Sparkles size={15} strokeWidth={1.5} />
 <span>Initialize Luka</span>
 </button>

 <button
 type="button"
 onClick={handleRerun}
 aria-label="Rerun verification"
 title="Rerun verification"
 className="w-9 h-9 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: "1px solid var(--la-line)",
 background: "var(--la-white)",
 color: "var(--la-text-2)",
 }}
 >
 <RotateCcw size={14} strokeWidth={1.5} />
 </button>
 </motion.div>
 </>
 )}
 </motion.div>
 )}
 </AnimatePresence>

 {/* Timestamp */}
 {showHeadline && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 transition={{ delay: 0.75 }}
 className="mt-4 text-[12px]"
 style={{ color: "var(--la-text-2)" }}
 >
 {time}
 </motion.div>
 )}
 </div>
 </div>
 <div ref={bottomAnchorRef} aria-hidden="true" />
 </div>
 );
};

const RECOMMENDED_FILES: string[][] = [
 ["Last year finalized FS (with notes)", "Corporate Tax Return (Filed T2)", "Bank statements & reconciliations"],
 ["Mapped Trial Balance", "General Ledger / journal entries", "Investement Schedule"],
 ["Loan Agreements", "Any available checklists and letters", "Any other prior-year working papers"],
];

interface UploadedFile {
 id: string;
 name: string;
 size: number;
 type: string;
 url: string;
 status: "processing" | "validated";
}

const formatBytes = (b: number) => {
 if (b < 1024) return `${b} B`;
 if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
 return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

const UploadPriorYearBlock = ({ onInitialize }: { onInitialize?: () => void }) => {
 const [choice, setChoice] = useState<"ready" | "none" | null>(null);
 const [files, setFiles] = useState<UploadedFile[]>([]);
 const [preview, setPreview] = useState<UploadedFile | null>(null);
 const fileRef = useRef<HTMLInputElement>(null);

 const handleFiles = (list: FileList | null) => {
 if (!list || list.length === 0) return;
 const incoming: UploadedFile[] = Array.from(list).map((f) => ({
 id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
 name: f.name,
 size: f.size,
 type: f.type,
 url: URL.createObjectURL(f),
 status: "processing",
 }));
 setFiles((prev) => [...prev,...incoming]);
 incoming.forEach((file) => {
 window.setTimeout(() => {
 setFiles((prev) => prev.map((x) => (x.id === file.id ? {...x, status: "validated" } : x)));
 }, 1400 + Math.random() * 600);
 });
 };

 const removeFile = (id: string) => {
 setFiles((prev) => {
 const target = prev.find((f) => f.id === id);
 if (target) URL.revokeObjectURL(target.url);
 return prev.filter((f) => f.id !== id);
 });
 };

 return (
 <div>
 <p
 className="text-[15px] leading-relaxed mb-4"
 style={{ color: "var(--la-text)", fontFamily: "inherit" }}
 >
 Please gather all prior year engagement data and drop in everything you have for seamless engagement automation processing. I'll validate each file and tell you what's missing.
 </p>

 <div
 className="rounded-[12px] p-5"
 style={{ background: "var(--la-rail-bg)", border: "1px solid var(--la-line)" }}
 >
 <div
 className="text-[11px] font-medium mb-3"
 style={{ color: "var(--la-text)", fontFamily: "inherit" }}
 >
 RECOMMENDED FILES
 </div>
 <div className="grid grid-cols-3 gap-x-6 gap-y-1.5 mb-4">
 {RECOMMENDED_FILES.map((col, i) => (
 <div key={i} className="flex flex-col gap-1.5">
 {col.map((item, j) => (
 <div
 key={j}
 className="flex items-center gap-2 text-[13px]"
 style={{ color: "var(--la-text-2)", fontFamily: "inherit" }}
 >
 <span className="w-1 h-1 rounded-full shrink-0" style={{ background: "var(--la-muted)" }} />
 <span>{item}</span>
 </div>
 ))}
 </div>
 ))}
 </div>

 <button
 type="button"
 onClick={() => fileRef.current?.click()}
 className="w-full rounded-[12px] py-8 flex flex-col items-center justify-center gap-2 transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{ background: "var(--la-white)", border: "1.5px dashed var(--la-field-line)" }}
 >
 <div
 className="w-10 h-10 rounded-full flex items-center justify-center"
 style={{ background: "var(--la-pill)" }}
 >
 <UploadCloud size={18} style={{ color: "var(--la-text-2)" }} strokeWidth={1.5} />
 </div>
 <div className="text-[13.5px]" style={{ color: "var(--la-text-2)" }}>
 <span className="font-medium" style={{ color: "var(--la-accent)" }}>Click to upload</span>{" "}
 all available prior year documents or drag and drop
 </div>
 <div className="text-[12px]" style={{ color: "var(--la-text-2)" }}>
 PDF, Excel, Word, images — anything you have
 </div>
 <input
 ref={fileRef}
 type="file"
 multiple
 className="hidden"
 onChange={(e) => {
 handleFiles(e.target.files);
 e.target.value = "";
 }}
 />
 </button>

 <AnimatePresence initial={false}>
 {files.length > 0 && (
 <motion.div
 initial={{ opacity: 0, height: 0 }}
 animate={{ opacity: 1, height: "auto" }}
 exit={{ opacity: 0, height: 0 }}
 transition={{ duration: 0.25 }}
 className="mt-4 overflow-hidden"
 >
 <div className="grid grid-cols-2 gap-3">
 {files.map((f) => {
 const isProcessing = f.status === "processing";
 return (
 <motion.div
 key={f.id}
 layout
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0, x: 8 }}
 className="flex flex-col rounded-[12px] p-3"
 style={{
 background: "var(--la-white)",
 border: `1px solid ${isProcessing ? "var(--la-border-accent)" : "var(--la-success-line)"}`,
 }}
 >
 <div className="flex items-start gap-2.5">
 <div
 className="w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0"
 style={{ background: isProcessing ? "var(--la-accent-soft)" : "var(--la-success-soft)" }}
 >
 {isProcessing ? (
 <Loader2 size={14} className="animate-spin" style={{ color: "var(--la-accent)" }} />
 ) : (
 <CheckCircle2 size={15} style={{ color: "var(--la-success)" }} strokeWidth={1.5} />
 )}
 </div>
 <div className="min-w-0 flex-1">
 <div
 className="text-[12.5px] font-medium truncate"
 style={{ color: "var(--la-text)", fontFamily: "inherit" }}
 >
 {f.name}
 </div>
 <div className="text-[11px] mt-0.5" style={{ color: "var(--la-text-2)" }}>
 {isProcessing ? "Luka is validating…" : `Validated · ${formatBytes(f.size)}`}
 </div>
 </div>
 </div>
 <div className="flex items-center gap-2 mt-3">
 <button
 type="button"
 onClick={() => setPreview(f)}
 disabled={isProcessing}
 title="Preview"
 className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-[8px] text-[11.5px] font-medium transition-colors hover:bg-[var(--la-hover-bg)] disabled:opacity-40 disabled:cursor-not-allowed"
 style={{ border: "1px solid var(--la-line)", color: "var(--la-text-2)" }}
 >
 <Eye size={12} />
 Preview
 </button>
 <button
 type="button"
 onClick={() => removeFile(f.id)}
 title="Delete"
 className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-[8px] text-[11.5px] font-medium transition-colors hover:bg-[hsl(var(--destructive)/0.1)]"
 style={{ border: "1px solid var(--la-line)", color: "hsl(var(--destructive))" }}
 >
 <Trash2 size={12} />
 Delete
 </button>
 </div>
 </motion.div>
 );
 })}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>

 <FilePreviewModal file={preview} onClose={() => setPreview(null)} />


 <div className="grid grid-cols-2 gap-3 mt-4">
 {[
 { key: "ready" as const, icon: FileCheck2, title: "File are ready", desc: "I am done uploading the available files" },
 { key: "none" as const, icon: FileX2, title: "Files not availbale", desc: "I don't have prior year files to upload" },
 ].map((opt) => {
 const Icon = opt.icon;
 const active = choice === opt.key;
 return (
 <button
 key={opt.key}
 type="button"
 onClick={() => setChoice(opt.key)}
 className="flex items-center gap-3 px-4 py-3 rounded-[12px] text-left transition-all"
 style={{
 background: active ? "var(--la-accent-soft)" : "var(--la-white)",
 border: `1px solid ${active ? "var(--la-accent)" : "var(--la-line)"}`,
 }}
 >
 <div
 className="w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0"
 style={{ background: active ? "var(--la-accent-soft)" : "var(--la-rail-bg)" }}
 >
 <Icon size={16} style={{ color: active ? "var(--la-accent)" : "var(--la-text-2)" }} strokeWidth={1.5} />
 </div>
 <div className="min-w-0">
 <div className="text-[13.5px] font-medium" style={{ color: "var(--la-text)", fontFamily: "inherit" }}>
 {opt.title}
 </div>
 <div className="text-[12px] mt-0.5" style={{ color: "var(--la-text-2)" }}>
 {opt.desc}
 </div>
 </div>
 </button>
 );
 })}
 </div>

 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: 0.3, duration: 0.35 }}
 className="mt-5"
 >
 <button
 type="button"
 onClick={onInitialize}
 disabled={!choice}
 className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] text-[14px] font-medium text-white transition hover:brightness-95 active:brightness-90 disabled:opacity-50 disabled:cursor-not-allowed"
 style={{
 background: "var(--la-accent)",
 boxShadow: "var(--la-pri-shadow)",
 fontFamily: "inherit",
 }}
 >
 <Sparkles size={15} strokeWidth={1.5} />
 <span>Initialize Luka</span>
 </button>
 </motion.div>
 </div>
 );
};

const FilePreviewModal = ({ file, onClose }: { file: UploadedFile | null; onClose: () => void }) => {
 const isImage = file?.type.startsWith("image/");
 const isPdf = file?.type === "application/pdf";
 return (
 <AnimatePresence>
 {file && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[100] flex items-center justify-center p-6"
 style={{ background: "color-mix(in srgb, var(--la-text) 55%, transparent)", backdropFilter: "blur(4px)" }}
 onClick={onClose}
 >
 <motion.div
 initial={{ scale: 0.96, y: 8, opacity: 0 }}
 animate={{ scale: 1, y: 0, opacity: 1 }}
 exit={{ scale: 0.96, opacity: 0 }}
 transition={{ type: "spring", stiffness: 320, damping: 26 }}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-3xl h-[80vh] rounded-[12px] overflow-hidden flex flex-col"
 style={{ background: "var(--la-white)", border: "1px solid var(--la-line)", boxShadow: "var(--la-menu-shadow)" }}
 >
 <div className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: "1px solid var(--la-line)" }}>
 <FileText size={16} style={{ color: "var(--la-accent)" }} />
 <div className="min-w-0 flex-1">
 <div className="text-[14px] font-medium truncate" style={{ color: "var(--la-text)", fontFamily: "inherit" }}>
 {file.name}
 </div>
 <div className="text-[11px]" style={{ color: "var(--la-text-2)" }}>{formatBytes(file.size)}</div>
 </div>
 <button
 type="button"
 onClick={onClose}
 className="px-3 py-1.5 rounded-[8px] text-[12px] font-medium transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{ border: "1px solid var(--la-line)", color: "var(--la-text-2)" }}
 >
 Close
 </button>
 </div>
 <div className="flex-1 overflow-auto" style={{ background: "var(--la-rail-bg)" }}>
 {isImage ? (
 <img src={file.url} alt={file.name} className="w-full h-full object-contain" />
 ) : isPdf ? (
 <iframe src={file.url} title={file.name} className="w-full h-full" />
 ) : (
 <div className="h-full flex flex-col items-center justify-center gap-3 p-8 text-center">
 <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "var(--la-pill)" }}>
 <FileText size={22} style={{ color: "var(--la-text-2)" }} />
 </div>
 <div className="text-[14px] font-medium" style={{ color: "var(--la-text)" }}>
 Preview not available
 </div>
 <div className="text-[12.5px]" style={{ color: "var(--la-text-2)" }}>
 This file type can't be previewed in the browser.
 </div>
 <a
 href={file.url}
 download={file.name}
 className="mt-2 px-4 py-2 rounded-[8px] text-[12.5px] font-medium text-white"
 style={{ background: "var(--la-accent)" }}
 >
 Download
 </a>
 </div>
 )}
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>
 );
};

export default EngagementVerificationMessage;

