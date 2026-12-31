import { motion } from "framer-motion";
import {
 FileText,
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

const FONT = "inherit";

interface Note {
 title: string;
 description?: string;
}

// Standard CSRS 4200 Compilation Engagement notes
const NOTES: Note[] = [
 { title: "Nature of Operations" },
 { title: "Basis of Accounting" },
 { title: "Compilation Engagement" },
 { title: "Summary of Significant Accounting Policies" },
 { title: "Cash and Cash Equivalents" },
 { title: "Accounts Receivable", description: "Trade receivables net of allowance for doubtful accounts" },
 { title: "Inventory", description: "Inventory balance exists; discloses valuation method (lower of cost/NRV, FIFO, avg cost)" },
 { title: "Capital Assets", description: "Detected fixed asset balances; schedule shows cost, accumulated depreciation, net book value" },
 { title: "Accounts Payable and Accrued Liabilities" },
 { title: "Long-Term Debt" },
 { title: "Income Taxes" },
 { title: "Share Capital" },
 { title: "Related Party Transactions" },
 { title: "Commitments and Contingencies" },
 { title: "Subsequent Events" },
 { title: "Comparative Figures" },
];

interface Props {
 activePreview?: string | null;
 onPreview?: (title: string) => void;
}

const NotesGeneratorView = ({ activePreview = null, onPreview }: Props = {}) => {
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
 I have generated the standard CSRS 4200 Notes to Financial Information as per the
 data analyzed and applied the default disclosures. Preview any note to review or
 edit before saving, downloading, or sharing with the client.
 </p>

 <div className="mt-4 flex flex-col gap-2.5">
 {NOTES.map((note, idx) => (
 <motion.div
 key={note.title}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.3), ease: "easeOut" }}
 onClick={() => onPreview?.(note.title)}
 className="la-doc-card flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] transition-all hover:border-[var(--la-success-line)] hover:shadow-[0_2px_10px_color-mix(in_srgb,var(--la-success)_8%,transparent)]"
 style={activePreview === note.title ? OPEN_CARD : { background: "var(--la-white)", border: "1px solid var(--la-line)" }}
 >
 <div className="flex items-center gap-3 min-w-0 flex-1">
 <div
 className="shrink-0 w-9 h-9 rounded-[8px] flex items-center justify-center"
 style={{ background: "var(--la-tint-10)" }}
 >
 <FileText
 size={16}
 strokeWidth={1.5}
 style={{ color: "var(--la-icon)" }}
 />
 </div>
 <div className="min-w-0 flex-1 flex items-baseline gap-2 flex-wrap">
 <button
 type="button"
 aria-current={activePreview === note.title || undefined}
 className="la-doc-card-open text-left text-[14px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {note.title}
 </button>
 {note.description && (
 <span
 className="text-[12.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 {note.description}
 </span>
 )}
 </div>
 </div>
 <button
 type="button"
 onClick={(e) => { e.stopPropagation(); onPreview?.(note.title); }}
 aria-label={`Preview ${note.title}`}
 title={`Preview ${note.title}`}
 className="shrink-0 w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: activePreview === note.title ? "1px solid var(--la-accent)" : "1px solid var(--la-line)",
 background: activePreview === note.title ? "var(--la-accent)" : "var(--la-panel-bg)",
 color: activePreview === note.title ? "var(--la-white)" : "var(--la-accent)",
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
 transition={{ duration: 0.45, delay: 0.35, ease: "easeOut" }}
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
 <BottomPrompter placeholder="Ask Luka about the notes to financial information..." />
 </div>
 </div>
 );
};


export default NotesGeneratorView;
