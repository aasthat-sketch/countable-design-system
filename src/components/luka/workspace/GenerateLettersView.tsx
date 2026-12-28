import { useState } from "react";
import { motion } from "framer-motion";
import {
 FileText,
 Eye,
 RotateCcw,
 Copy,
 Download,
 Archive,
 Share2,
 RefreshCw,
 Check,
} from "lucide-react";
import { LukaMark } from "../LukaMark";
import BottomPrompter from "./BottomPrompter";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/luka/LukaTooltip";

interface LetterRow {
 title: string;
 subtitle: string;
}

const LETTERS: LetterRow[] = [
 { title: "Engagement Letter", subtitle: "Engagement Letter Compilation CSRS 4200" },
 { title: "Management Responsibility Letter", subtitle: "Management Responsibility & Acknowledgement CSRS 4200" },
 { title: "Communication of Significant Matters Letter", subtitle: "Significant matters are identified" },
 { title: "Independence Disclosure Letter", subtitle: "To communicate lack of independence if applicable" },
];

const FONT = "inherit";

interface Props {
 activePreview?: string | null;
 onPreview?: (title: string) => void;
}

const GenerateLettersView = ({ activePreview = null, onPreview }: Props = {}) => {
 const [selected, setSelected] = useState<Set<string>>(new Set());

 const toggle = (title: string) =>
 setSelected((prev) => {
 const next = new Set(prev);
 if (next.has(title)) next.delete(title);
 else next.add(title);
 return next;
 });

 const hasSelection = selected.size > 0;

 return (
 <TooltipProvider delayDuration={200}>
 <div className="min-h-full flex flex-col">
 <div className="flex-1 w-full max-w-full md:max-w-[92%] lg:max-w-[960px] mx-auto px-6 py-8 transition-all duration-500 ease-out">
 <div className="flex items-start gap-4">
 <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
 <LukaMark />
 </div>
 <div className="min-w-0 flex-1">
 <p
 className="text-[15px] leading-relaxed"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 Based on the data available — I'll locate and replicate templates for this engagement
 and prepare them for you. Preview or select to save, download and share.
 </p>

 <div className="mt-5 flex flex-col gap-2.5">
 {LETTERS.map((l, idx) => {
 const isActive = activePreview === l.title;
 const isSelected = selected.has(l.title);
 return (
 <Tooltip key={l.title}>
 <TooltipTrigger asChild>
 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, delay: idx * 0.08, ease: "easeOut" }}
 onClick={() => toggle(l.title)}
 role="button"
 tabIndex={0}
 onKeyDown={(e) => {
 if (e.key === "Enter" || e.key === " ") {
 e.preventDefault();
 toggle(l.title);
 }
 }}
 aria-pressed={isSelected}
 className="flex items-center gap-4 px-4 py-3 rounded-[12px] cursor-pointer transition-all"
 style={{
 background: isSelected
 ? "var(--la-accent-soft)"
 : isActive
 ? "var(--la-accent-soft)"
 : "var(--la-white)",
 border: isSelected
 ? "1.5px solid var(--la-border-accent)"
 : isActive
 ? "1px solid var(--la-accent)"
 : "1px solid var(--la-line)",
 boxShadow: isActive
 ? "var(--la-focus)"
 : "none",
 }}
 >
 <div
 className="shrink-0 w-10 h-10 rounded-[8px] flex items-center justify-center relative"
 style={{
 background: "var(--la-tint-10)",
 }}
 >
 <FileText size={16} style={{ color: "var(--la-icon)" }} strokeWidth={1.5} />
 {isSelected && (
 <span
 className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center"
 style={{ background: "var(--la-accent)", color: "var(--la-white)" }}
 >
 <Check size={10} strokeWidth={3} />
 </span>
 )}
 </div>

 <div className="flex-1 min-w-0">
 <p
 className="text-[14px] font-medium truncate flex items-center gap-2"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 <span className="truncate">{l.title}</span>
 {isSelected && (
 <span
 className="text-[11px] font-medium px-1.5 py-0.5 rounded-full shrink-0"
 style={{ background: "var(--la-accent-soft)", color: "var(--la-accent-text)" }}
 >
 Selected
 </span>
 )}
 </p>
 <p
 className="mt-0.5 text-[12.5px] truncate"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 {l.subtitle}
 </p>
 </div>

 <div
 className="shrink-0 flex items-center gap-1.5"
 onClick={(e) => e.stopPropagation()}
 >
 <button
 type="button"
 title="Regenerate"
 className="w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: "1px solid var(--la-line)",
 background: "var(--la-rail-bg)",
 color: "var(--la-text-2)",
 }}
 >
 <RotateCcw size={13} strokeWidth={1.5} />
 </button>
 <button
 type="button"
 title="Preview"
 aria-label={`Preview ${l.title}`}
 onClick={() => onPreview?.(l.title)}
 className="w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)] focus-visible:outline-none"
 style={{
 border: isActive ? "1px solid var(--la-accent)" : "1px solid var(--la-line)",
 background: isActive ? "var(--la-accent)" : "var(--la-rail-bg)",
 color: isActive ? "var(--la-white)" : "var(--la-accent)",
 }}
 >
 <Eye size={14} strokeWidth={1.5} />
 </button>
 </div>
 </motion.div>
 </TooltipTrigger>
 <TooltipContent side="top" className="text-xs">
 {isSelected ? "Click to deselect" : "Click to select"}
 </TooltipContent>
 </Tooltip>
 );
 })}
 </div>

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
 <BottomPrompter placeholder="Ask Luka about these letters..." />
 </div>
 </TooltipProvider>
 );
};

export default GenerateLettersView;
