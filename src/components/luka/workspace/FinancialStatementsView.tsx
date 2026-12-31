import { motion } from "framer-motion";
import {
 Eye,
 Sparkles,
 FileText as FileTextIcon,
 UploadCloud,
 Copy,
 Download,
 Archive,
 Share2,
 RefreshCw,
} from "lucide-react";
import { LukaMark } from "../LukaMark";
import BottomPrompter from "./BottomPrompter";
import { OPEN_CARD } from "./documents/documents";
import { FS_SECTIONS } from "./FinancialStatementPreview";



const FONT = "inherit";

const ThunderDocIcon = ({ size = 16, color = "var(--la-accent)" }: { size?: number; color?: string }) => (
 <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
 <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
 <path d="M14 3v5h5" />
 <path d="M12 11l-2 4h3l-2 4" />
 </svg>
);

interface Props {
 activePreview?: string | null;
 onPreview?: (section: string) => void;
}

const FinancialStatementsView = ({ activePreview = null, onPreview }: Props = {}) => {

 return (
 <div className="flex-1 flex min-w-0 overflow-hidden">
 <div className="flex-1 min-w-0 min-h-full flex flex-col overflow-y-auto">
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
 I have generated the Financial Statement template as per the data analyzed and
 applied the default settings fetched. Review the setting to regenerate the
 statements accordingly or upload your own.
 </p>

 <div className="mt-4 flex flex-col gap-2.5">
 {FS_SECTIONS.map((label, idx) => (
 <motion.div
 key={label}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, delay: idx * 0.05, ease: "easeOut" }}
 onClick={() => onPreview?.(label)}
 className="la-doc-card flex items-center justify-between px-4 py-3 rounded-[12px] transition-all hover:border-[var(--la-border-accent)] hover:shadow-[0_2px_10px_color-mix(in_srgb,var(--la-accent)_8%,transparent)]"
 style={activePreview === label ? OPEN_CARD : { background: "var(--la-white)", border: "1px solid var(--la-line)" }}
 >
 <div className="flex items-center gap-3 min-w-0">
 <div
 className="shrink-0 w-9 h-9 rounded-[8px] flex items-center justify-center"
 style={{ background: "var(--la-tint-10)" }}
 >
 <ThunderDocIcon size={16} color="var(--la-icon)" />
 </div>
 <button
 type="button"
 aria-current={activePreview === label || undefined}
 className="la-doc-card-open text-left text-[14px] font-medium truncate"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {label}
 </button>
 </div>
 <button
 type="button"
 onClick={(e) => { e.stopPropagation(); onPreview?.(label); }}
 aria-label={`Preview ${label}`}
 title={`Preview ${label}`}
 className="shrink-0 w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: activePreview === label ? "1px solid var(--la-accent)" : "1px solid var(--la-line)",
 background: activePreview === label ? "var(--la-accent)" : "var(--la-panel-bg)",
 color: activePreview === label ? "var(--la-white)" : "var(--la-accent)",
 }}
 >
 <Eye size={14} strokeWidth={1.5} />
 </button>

 </motion.div>
 ))}
 </div>

 {/* Regenerate / Upload prompt card */}
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.45, delay: 0.45, ease: "easeOut" }}
 className="la-ws-prompt mt-4 flex items-center gap-4 px-4 py-3.5 rounded-[12px]"
 style={{
 background: "var(--la-panel-bg)",
 border: "1px solid var(--la-border-accent)",
 }}
 >
 <div
 className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
 style={{
 background: "var(--la-accent-soft)",
 border: "1px solid var(--la-border-accent)",
 }}
 >
 <Sparkles size={16} strokeWidth={1.5} style={{ color: "var(--la-accent)" }} />
 </div>
 <p
 className="flex-1 text-[13.5px] leading-relaxed"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 Don't like what I have generated?{" "}
 <strong style={{ color: "var(--la-text)" }}>Choose from Templates</strong> or{" "}
 <strong style={{ color: "var(--la-text)" }}>Upload your own</strong> and I'll
 regenerate for you
 </p>
 <div className="flex items-center gap-2 shrink-0">
 <button
 type="button"
 className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors hover:bg-[var(--la-accent-soft)]"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-border-accent)",
 color: "var(--la-accent)",
 fontFamily: FONT,
 }}
 >
 <FileTextIcon size={13} strokeWidth={1.5} />
 Choose from Templates
 </button>
 <button
 type="button"
 className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors hover:bg-[var(--la-accent-soft)]"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-border-accent)",
 color: "var(--la-accent)",
 fontFamily: FONT,
 }}
 >
 <UploadCloud size={13} strokeWidth={1.5} />
 Upload your own
 </button>
 </div>
 </motion.div>

 {/* Action toolbar */}
 <div className="la-ws-acts mt-4">
 {[Copy, Download, Archive, Share2, RefreshCw].map((Icon, idx) => (
 <button
 key={idx}
 type="button"
 className="la-ws-act"
 >
 <Icon size={16} strokeWidth={1.5} />
 </button>
 ))}
 </div>

 <p className="mt-3 text-[11px]" style={{ color: "var(--la-text-2)", fontFamily: FONT }}>
 9:02 AM
 </p>
 </div>
 </div>
 </div>
 <BottomPrompter placeholder="Ask Luka about the financial statements..." />
 </div>
 </div>
 );
};

export default FinancialStatementsView;
