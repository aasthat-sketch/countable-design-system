import { scrollBehavior } from "./lukaMotion";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
 ClipboardCheck,
 Eye,
 Sparkles,
 Upload,
 Copy,
 Download,
 Archive,
 Share2,
 RefreshCw,
 UploadCloud,
 FileText,
 Trash2,
 Loader2,
 CheckCircle2,
 Check,
} from "lucide-react";
import { LukaMark } from "../LukaMark";
import BottomPrompter from "./BottomPrompter";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/luka/LukaTooltip";

interface ChecklistRow {
 title: string;
 completed: number;
 total: number;
 status: "Pending" | "Accepted" | "Review";
}

const CHECKLISTS: ChecklistRow[] = [
 { title: "Client acceptance and continuance", completed: 6, total: 4, status: "Pending" },
 { title: "Independence", completed: 4, total: 4, status: "Pending" },
 { title: "Knowledge of client business", completed: 12, total: 12, status: "Pending" },
 { title: "Planning", completed: 6, total: 6, status: "Pending" },
];

const FONT = "inherit";

const RECOMMENDED_COLUMNS: string[][] = [
 ["Client acceptance and continuance", "Knowledge of clients business"],
 ["Planning", "Additional documents for improved accuracy."],
 ["Independance"],
];

interface PrefilledFile {
 id: string;
 name: string;
 size: string;
 type: string;
 caption: string;
}

const PREFILLED_FILES: PrefilledFile[] = [
 { id: "fs", name: "FS_2024", size: "1.6 MB", type: "PDF", caption: "Financial Statements 2024" },
 { id: "tb", name: "Prior year TB_2024", size: "1.6 MB", type: "PDF", caption: "Trial Balance 2024" },
 { id: "gl", name: "GL_2024", size: "1.6 MB", type: "PDF", caption: "General Ledger 2024" },
 { id: "t2", name: "T2 Tax Returns_2024", size: "1.6 MB", type: "PDF", caption: "T2 Tax Returns 2024" },
 { id: "wp", name: "Prior-year WP", size: "1.6 MB", type: "PDF", caption: "Capital Asset Amortization 2024" },
];

const statusStyles = (status: ChecklistRow["status"]) => {
 switch (status) {
 case "Pending":
 return {
 background: "var(--la-warning-soft)",
 color: "var(--la-warning-text)",
 border: "1px solid var(--la-warning-line)",
 };
 case "Accepted":
 return {
 background: "var(--la-success-soft)",
 color: "var(--la-success-text)",
 border: "1px solid var(--la-success-line)",
 };
 case "Review":
 return {
 background: "var(--la-accent-soft)",
 color: "var(--la-accent-text)",
 border: "1px solid var(--la-border-accent)",
 };
 }
};

interface Props {
 variant?: "default" | "upload";
 activePreview?: string | null;
 onPreview?: (title: string) => void;
}

const findScrollableParent = (el: HTMLElement | null): HTMLElement | null => {
 let node = el?.parentElement ?? null;
 while (node) {
 const style = window.getComputedStyle(node);
 if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) {
 return node;
 }
 node = node.parentElement;
 }
 return null;
};

const UploadBlock = () => {
 const [files, setFiles] = useState<PrefilledFile[]>(PREFILLED_FILES);
 const fileRef = useRef<HTMLInputElement>(null);

 const removeFile = (id: string) => setFiles((prev) => prev.filter((f) => f.id !== id));

 return (
 <div>
 <p
 className="text-[15px] leading-relaxed mb-4"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 Drag and drop your checklists from last year below, whether from your computer or a repository. I'll scan them to automatically fill in this year's responses. You can also add additional files for better accuracy.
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
 {RECOMMENDED_COLUMNS.map((col, i) => (
 <div key={i} className="flex flex-col gap-1.5">
 {col.map((item, j) => (
 <div
 key={j}
 className="flex items-center gap-2 text-[13px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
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
 <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => (e.target.value = "")} />
 </button>

 <div className="mt-4 grid grid-cols-3 gap-3">
 <AnimatePresence initial={false}>
 {files.map((f) => (
 <motion.div
 key={f.id}
 layout
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0, x: 8 }}
 className="rounded-[12px] p-3"
 style={{ background: "var(--la-white)", border: "1px solid var(--la-line)" }}
 >
 <div className="flex items-start gap-2.5">
 <div
 className="w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0"
 style={{ background: "var(--la-rail-bg)" }}
 >
 <FileText size={14} style={{ color: "var(--la-text-2)" }} strokeWidth={1.5} />
 </div>
 <div className="min-w-0 flex-1">
 <div
 className="text-[12.5px] font-medium truncate"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {f.name}
 </div>
 <div className="text-[11px] mt-0.5" style={{ color: "var(--la-text-2)" }}>
 {f.type} · {f.size}
 </div>
 </div>
 <div className="flex items-center gap-1">
 <button
 type="button"
 title="Preview"
 className="w-6 h-6 rounded-[6px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{ border: "1px solid var(--la-line)", color: "var(--la-text-2)" }}
 >
 <Eye size={11} />
 </button>
 <button
 type="button"
 onClick={() => removeFile(f.id)}
 title="Delete"
 className="w-6 h-6 rounded-[6px] flex items-center justify-center transition-colors hover:bg-[hsl(var(--destructive)/0.1)]"
 style={{ border: "1px solid hsl(var(--destructive) / 0.3)", color: "hsl(var(--destructive))", background: "hsl(var(--destructive) / 0.1)" }}
 >
 <Trash2 size={11} />
 </button>
 </div>
 </div>
 <div className="flex items-center gap-1.5 mt-2 text-[11.5px]" style={{ color: "var(--la-success-text)", fontFamily: FONT }}>
 <CheckCircle2 size={12} strokeWidth={1.5} />
 <span>{f.caption}</span>
 </div>
 </motion.div>
 ))}
 </AnimatePresence>
 </div>
 </div>

 <div className="mt-4">
 <button
 type="button"
 disabled
 className="px-5 py-2.5 rounded-[12px] text-[13.5px] font-medium cursor-not-allowed"
 style={{
 background: "var(--la-pill)",
 color: "var(--la-text-2)",
 border: "1px solid var(--la-line)",
 fontFamily: FONT,
 }}
 >
 Generate
 </button>
 </div>

 <p className="mt-3 text-[11px]" style={{ color: "var(--la-text-2)", fontFamily: FONT }}>
 9:02 AM
 </p>
 </div>
 );
};

const PopulateChecklistsView = ({ variant = "default", activePreview = null, onPreview }: Props) => {
 const rootRef = useRef<HTMLDivElement>(null);
 const firstRowRef = useRef<HTMLDivElement>(null);
 const resultsRef = useRef<HTMLDivElement>(null);
 const [loading, setLoading] = useState(true);
 const [selected, setSelected] = useState<Set<string>>(new Set());

 const toggleSelect = (title: string) =>
 setSelected((prev) => {
 const next = new Set(prev);
 if (next.has(title)) next.delete(title);
 else next.add(title);
 return next;
 });
 const hasSelection = selected.size > 0;

 useEffect(() => {
 const loadTimer = setTimeout(() => setLoading(false), 700);
 return () => clearTimeout(loadTimer);
 }, [variant]);

 useEffect(() => {
 if (loading) return;
 const scroller = findScrollableParent(rootRef.current);
 const target = variant === "upload" ? resultsRef.current : firstRowRef.current;
 if (!target) return;

 const scrollTimer = setTimeout(() => {
 if (scroller) {
 const targetTop =
 target.getBoundingClientRect().top -
 scroller.getBoundingClientRect().top +
 scroller.scrollTop -
 24;
 scroller.scrollTo({ top: targetTop, behavior: scrollBehavior() });
 } else {
 target.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
 }
 const focusTimer = setTimeout(
 () => firstRowRef.current?.focus({ preventScroll: true }),
 650,
 );
 return () => clearTimeout(focusTimer);
 }, 150);
 return () => clearTimeout(scrollTimer);
 }, [loading, variant]);

 return (
 <TooltipProvider delayDuration={200}>
 <div ref={rootRef} className="min-h-full flex flex-col">
 <div className="flex-1 w-full max-w-full md:max-w-[92%] lg:max-w-[960px] mx-auto px-6 py-8 transition-all duration-500 ease-out">
 {variant === "upload" && (
 <div className="flex items-start gap-4 mb-8">
 <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
 <LukaMark />
 </div>
 <div className="min-w-0 flex-1">
 <UploadBlock />
 </div>
 </div>
 )}

 {/* Header */}
 <div ref={resultsRef} className="flex items-start gap-4 scroll-mt-6">
 <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
 <LukaMark />
 </div>
 <div className="min-w-0 flex-1">
 <p
 className="text-[15px] leading-relaxed"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 Pre-populating responses for checklists from prior year files. Preview to accept the
 responses or select to download, save or share with the client.
 </p>

 {loading && (
 <div
 className="mt-5 flex items-center gap-2.5 px-4 py-3 rounded-[12px]"
 style={{ background: "var(--la-rail-bg)", border: "1px solid var(--la-line)" }}
 >
 <Loader2
 size={14}
 className="animate-spin"
 style={{ color: "var(--la-accent)" }}
 strokeWidth={1.5}
 />
 <span
 className="text-[13px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 Luka is populating your checklists…
 </span>
 </div>
 )}

 {/* Checklist rows */}
 {!loading && (
 <div className="mt-5 flex flex-col gap-2.5">
 {CHECKLISTS.map((c, idx) => {
 const isActive = activePreview === c.title;
 const isSelected = selected.has(c.title);
 return (
 <Tooltip key={c.title}>
 <TooltipTrigger asChild>
 <motion.div
 ref={idx === 0 ? firstRowRef : undefined}
 tabIndex={idx === 0 ? -1 : undefined}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, delay: idx * 0.08, ease: "easeOut" }}
 onClick={() => toggleSelect(c.title)}
 role="button"
 aria-pressed={isSelected}
 onKeyDown={(e) => {
 if (e.key === "Enter" || e.key === " ") {
 e.preventDefault();
 toggleSelect(c.title);
 }
 }}
 className="flex items-center gap-4 px-4 py-3 rounded-[12px] outline-none scroll-mt-6 transition-all cursor-pointer"
 style={{
 background: isSelected
 ? "var(--la-accent-soft)"
 : isActive
 ? "var(--la-accent-soft)"
 : "var(--la-white)",
 border: isSelected
 ? "1.5px solid var(--la-border-accent)"
 : isActive
 ? "1.5px solid var(--la-accent)"
 : "1px solid var(--la-line)",
 boxShadow: isActive
 ? "none"
 : "none",
 }}
 >
 <div
 className="shrink-0 w-9 h-9 rounded-[8px] flex items-center justify-center relative"
 style={{ background: "var(--la-tint-10)" }}
 >
 <ClipboardCheck size={16} style={{ color: "var(--la-icon)" }} strokeWidth={1.5} />
 {isSelected && (
 <span
 className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center"
 style={{ background: "var(--la-accent)", color: "var(--la-white)" }}
 >
 <Check size={10} strokeWidth={3} />
 </span>
 )}
 </div>

 <span
 className="flex-1 text-[14px] font-medium flex items-center gap-2 min-w-0"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 <span className="truncate">{c.title}</span>
 {isSelected && (
 <span
 className="text-[11px] font-medium px-1.5 py-0.5 rounded-full shrink-0"
 style={{ background: "var(--la-accent-soft)", color: "var(--la-accent-text)" }}
 >
 Selected
 </span>
 )}
 </span>

 <span
 className="text-[13px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 <span
 className="font-medium"
 style={{ color: "var(--la-text)" }}
 >
 {c.completed}
 </span>
 /{c.total} responses
 </span>

 <span
 className="text-[11.5px] font-medium px-3 py-1 rounded-full"
 style={{...statusStyles(c.status), fontFamily: FONT }}
 >
 {c.status}
 </span>

 <button
 type="button"
 onClick={(e) => {
 e.stopPropagation();
 onPreview?.(c.title);
 }}
 className="shrink-0 w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)] focus-visible:outline-none"
 style={{
 border: isActive ? "1px solid var(--la-accent)" : "1px solid var(--la-line)",
 background: isActive ? "var(--la-accent)" : "var(--la-rail-bg)",
 color: isActive ? "var(--la-white)" : "var(--la-accent)",
 }}
 title="Preview"
 aria-label={`Preview ${c.title}`}
 >
 <Eye size={14} strokeWidth={1.5} />
 </button>
 </motion.div>
 </TooltipTrigger>
 <TooltipContent side="top" className="text-xs">
 {isSelected ? "Click to deselect" : "Click to select"}
 </TooltipContent>
 </Tooltip>
 );
 })}
 </div>
 )}

 {/* Upload your own banner */}
 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.4, delay: 0.4 }}
 className="mt-4 flex items-center gap-3 px-4 py-3 rounded-[12px]"
 style={{
 background:
 "var(--la-panel-bg)",
 border: "1px solid var(--la-border-accent)",
 }}
 >
 <div
 className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center"
 style={{
 background: "var(--la-accent-soft)",
 border: "1px solid var(--la-border-accent)",
 }}
 >
 <Sparkles size={15} style={{ color: "var(--la-accent)" }} strokeWidth={1.5} />
 </div>
 <p
 className="flex-1 text-[13.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 Don't like what I have generated?{" "}
 <span className="font-medium" style={{ color: "var(--la-text)" }}>
 Upload your own
 </span>{" "}
 and I'll regenerate for you
 </p>
 <button
 type="button"
 className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors hover:bg-[var(--la-accent-soft)]"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-border-accent)",
 color: "var(--la-accent)",
 fontFamily: FONT,
 }}
 >
 <Upload size={13} strokeWidth={1.5} />
 Upload your own
 </button>
 </motion.div>

 {/* Action toolbar */}
 <div className="la-ws-acts mt-4">
 {[
 { icon: Copy, label: "Copy", active: true },
 { icon: Archive, label: "Save", active: hasSelection },
 { icon: Download, label: "Download", active: hasSelection },
 { icon: Share2, label: "Share", active: hasSelection },
 { icon: RefreshCw, label: "Regenerate", active: true },
 ].map(({ icon: Icon, label, active }) => (
 <button
 key={label}
 type="button"
 title={label}
 disabled={!active}
 className="la-ws-act"
 >
 <Icon size={16} strokeWidth={1.5} />
 </button>
 ))}
 {hasSelection && (
 <span
 className="ml-2 text-[12px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 {selected.size} selected
 </span>
 )}
 </div>

 <p
 className="mt-3 text-[11px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 9:02 AM
 </p>
 </div>
 </div>
 </div>
 <BottomPrompter placeholder="Ask Luka about these checklists..." />
 </div>
 </TooltipProvider>
 );
};

export default PopulateChecklistsView;
