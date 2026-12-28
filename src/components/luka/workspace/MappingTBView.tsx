import { motion } from "framer-motion";
import {
 Sparkles,
 CheckCircle2,
 TrendingUp,
 AlertCircle,
 Copy,
 Download,
 Archive,
 Share2,
 RefreshCw,
} from "lucide-react";
import { LukaMark } from "../LukaMark";
import BottomPrompter from "./BottomPrompter";

const FONT = "inherit";

const METRICS = [
 { value: "150", label: "Total TB Accounts" },
 { value: "8", label: "Unmapped Identified" },
 { value: "7", label: "Auto-mapped by Luka" },
];

const MappingTBView = () => {
 return (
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
 Based on behavioral mapping, I have classified and mapped the highlighted rows
 from how your team has historically grouped similar accounts.
 </p>

 {/* Metrics row */}
 <div className="mt-5 grid grid-cols-3 gap-3">
 {METRICS.map((m, idx) => (
 <motion.div
 key={m.label}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.35, delay: idx * 0.08, ease: "easeOut" }}
 className="px-4 py-3.5 rounded-[12px]"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-line)",
 boxShadow: "none",
 }}
 >
 <p
 className="text-[26px] font-medium leading-none"
 style={{
 color: "var(--la-text)",
 fontFamily: "inherit",
 }}
 >
 {m.value}
 </p>
 <p
 className="mt-2 text-[12.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 {m.label}
 </p>
 </motion.div>
 ))}
 </div>

 {/* Summary card */}
 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.4, delay: 0.3 }}
 className="mt-4 p-5 rounded-[12px]"
 style={{
 background:
 "var(--la-panel-bg)",
 border: "1px solid var(--la-border-accent)",
 }}
 >
 <div className="flex items-start gap-3">
 <div
 className="shrink-0 w-10 h-10 rounded-[8px] flex items-center justify-center"
 style={{
 background:
 "var(--la-accent)",
 boxShadow: "var(--la-pri-shadow)",
 }}
 >
 <Sparkles size={16} style={{ color: "var(--la-white)" }} strokeWidth={1.5} />
 </div>
 <div className="min-w-0 flex-1">
 <p
 className="text-[14px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 Summary
 </p>
 <p
 className="mt-2 text-[14px] leading-relaxed"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 I fetched <strong>150 trial balance accounts</strong> from QuickBooks and
 identified <strong>8 unmapped accounts</strong>. Using behavioral mapping
 from how your team has historically grouped similar accounts, I auto-mapped{" "}
 <strong>7 of them</strong> with high confidence. After applying the
 auto-mapping, total debits and total credits both equal{" "}
 <strong>$2,847,392.45</strong> — the trial balance is{" "}
 <strong>fully reconciled</strong> with zero variance.
 </p>

 <ul className="mt-4 flex flex-col gap-2">
 <li className="flex items-start gap-2.5">
 <CheckCircle2
 size={16}
 style={{ color: "var(--la-success)" }}
 strokeWidth={1.5}
 className="shrink-0 mt-0.5"
 />
 <span
 className="text-[13.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 Debit and credit columns match exactly after auto-mapping
 </span>
 </li>
 <li className="flex items-start gap-2.5">
 <CheckCircle2
 size={16}
 style={{ color: "var(--la-success)" }}
 strokeWidth={1.5}
 className="shrink-0 mt-0.5"
 />
 <span
 className="text-[13.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 7 accounts mapped using prior engagement patterns
 </span>
 </li>
 <li className="flex items-start gap-2.5">
 <TrendingUp
 size={16}
 style={{ color: "var(--la-accent)" }}
 strokeWidth={1.5}
 className="shrink-0 mt-0.5"
 />
 <span
 className="text-[13.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 Mapping accuracy:{" "}
 <strong style={{ color: "var(--la-text)" }}>87.5%</strong>{" "}
 <span style={{ color: "var(--la-text-2)" }}>auto-resolved (7/8)</span>
 </span>
 </li>
 <li className="flex items-start gap-2.5">
 <AlertCircle
 size={16}
 style={{ color: "var(--la-warning)" }}
 strokeWidth={1.5}
 className="shrink-0 mt-0.5"
 />
 <span
 className="text-[13.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 <strong style={{ color: "var(--la-text)" }}>1 account</strong> remains
 pending — requires manual review before sign-off
 </span>
 </li>
 </ul>
 </div>
 </div>
 </motion.div>

 {/* Action toolbar */}
 <div className="la-ws-acts mt-4">
 {[
 { icon: Copy, label: "Copy", active: true },
 { icon: Download, label: "Download", active: true },
 { icon: Archive, label: "Archive", active: true },
 { icon: Share2, label: "Share", active: true },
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
 <BottomPrompter placeholder="Ask Luka about the trial balance mapping..." />
 </div>
 );
};

export default MappingTBView;
