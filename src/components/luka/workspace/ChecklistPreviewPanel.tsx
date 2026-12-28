import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { toast } from "sonner";
import EditMenuDropdown from "./EditMenuDropdown";
import TellLukaVoiceOverlay from "./TellLukaVoiceOverlay";


const FONT = "inherit";

interface Row {
 question: string;
 answer: "Yes" | "No" | "NA";
 explanation: string;
}
interface Section {
 title: string;
 rows: Row[];
}

const CONTENT: Record<string, Section[]> = {
 "Client acceptance and continuance": [
 {
 title: "Quality Management",
 rows: [
 { question: "Determine whether accepting this engagement would contravene any of the firm's quality management policies.", answer: "No", explanation: "Reviewed against the firm's acceptance policy. No conflicts found." },
 ],
 },
 {
 title: "Engagement Risk Factors",
 rows: [
 { question: "New clients: Indicate who in the firm knows the prospective client and whether they recommend accepting it.", answer: "NA", explanation: "Continuing client since 2019." },
 { question: "New clients: Contact the predecessor practitioner about any reasons to decline the engagement.", answer: "NA", explanation: "Continuing client, so there is no predecessor." },
 { question: "All clients: Make inquiries and search the web for new risks that would affect the decision to continue.", answer: "Yes", explanation: "Search completed. Nothing adverse found." },
 { question: "All clients: Consider any risk factors identified from other sources.", answer: "Yes", explanation: "One customer makes up 21% of receivables." },
 { question: "All clients: Is there any indication that the financial information will be misleading?", answer: "No", explanation: "Records reconcile to the bank and to last year's file." },
 ],
 },
 ],
 Independence: [
 {
 title: "Threats to Independence",
 rows: [
 { question: "Does anyone on the engagement team have a financial interest in the client?", answer: "No", explanation: "Confirmed by every team member." },
 { question: "Does anyone on the team have a close personal relationship with management?", answer: "No", explanation: "Confirmed by every team member." },
 { question: "Did the firm prepare journal entries or source documents during the year?", answer: "Yes", explanation: "Adjusting entries prepared and approved by management." },
 { question: "If independence is impaired, will the compilation report say so?", answer: "Yes", explanation: "Disclosure included in the draft report." },
 ],
 },
 ],
 "Knowledge of client business": [
 {
 title: "Business and Operations",
 rows: [
 { question: "Document the nature of the business and its main sources of revenue.", answer: "Yes", explanation: "Wholesale distribution. Component sales are 82% of revenue." },
 { question: "Document ownership, management and related parties.", answer: "Yes", explanation: "Privately held. Management fees are paid to a related company." },
 { question: "Were there significant changes in operations this year?", answer: "No", explanation: "Same locations, products and key staff as last year." },
 ],
 },
 {
 title: "Accounting Records",
 rows: [
 { question: "Document the accounting system and who keeps the records.", answer: "Yes", explanation: "Cloud accounting software, kept by the controller." },
 { question: "Are bank accounts reconciled each month?", answer: "Yes", explanation: "All twelve reconciliations are on file." },
 ],
 },
 ],
 Planning: [
 {
 title: "Engagement Planning",
 rows: [
 { question: "Has a signed engagement letter been obtained?", answer: "Yes", explanation: "Letter prepared and waiting for signature." },
 { question: "Has the basis of accounting been discussed with management?", answer: "Yes", explanation: "Historical cost with selected accruals." },
 { question: "Do any third parties intend to use the financial information?", answer: "Yes", explanation: "The bank, for its annual loan review." },
 { question: "Have deadlines and staffing been agreed?", answer: "Yes", explanation: "Draft due three weeks after records are received." },
 ],
 },
 ],
 "Inspection completion": [
 {
 title: "File Completion",
 rows: [
 { question: "Do the financial statements agree to the adjusted trial balance?", answer: "Yes", explanation: "All balances agree." },
 { question: "Has management approved the adjusting entries?", answer: "No", explanation: "Three entries are waiting for approval." },
 { question: "Is the compilation report dated on or after management's approval?", answer: "NA", explanation: "Report not dated yet." },
 ],
 },
 ],
};

/** A checklist's questions, answers and explanations */
export const ChecklistContent = ({ title }: { title: string }) => {
 const sections = CONTENT[title] ?? [];
 return (
 <div
 className="rounded-[12px] overflow-hidden"
 style={{ border: "1px solid var(--la-line)" }}
 >
 {sections.map((sec, si) => (
 <div key={si}>
 {/* Section header */}
 <div
 className="flex items-center gap-2.5 px-4 py-3"
 style={{
 background: "var(--la-rail-bg)",
 borderBottom: "1px solid var(--la-line)",
 borderTop: si > 0 ? "1px solid var(--la-line)" : undefined,
 }}
 >
 <input
 type="checkbox"
 className="w-3.5 h-3.5 rounded"
 style={{ accentColor: "var(--la-accent)" }}
 />
 <span
 className="text-[13.5px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {sec.title}
 </span>
 </div>

 {/* Rows */}
 {sec.rows.map((r, ri) => (
 <div
 key={ri}
 className="grid items-start gap-3 px-4 py-3"
 style={{
 gridTemplateColumns: "20px 1fr 50px 1fr",
 borderBottom:
 ri === sec.rows.length - 1 && si === sections.length - 1
 ? "none"
 : "1px solid var(--la-line)",
 }}
 >
 <input
 type="checkbox"
 className="w-3.5 h-3.5 rounded mt-1"
 style={{ accentColor: "var(--la-accent)" }}
 />
 <span
 className="text-[12.5px] leading-relaxed"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 {r.question}
 </span>
 <span
 className="text-[12.5px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {r.answer}
 </span>
 <span
 className="text-[12.5px]"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 {r.explanation}
 </span>
 </div>
 ))}
 </div>
 ))}
 </div>
 );
};

interface Props {
 title: string;
 onClose: () => void;
}

const ChecklistPreviewPanel = ({ title, onClose }: Props) => {
 const [voiceOpen, setVoiceOpen] = useState(false);
 const [reloadKey, setReloadKey] = useState(0);


 useEffect(() => {
 const onKey = (e: KeyboardEvent) => {
 if (e.key === "Escape") onClose();
 };
 window.addEventListener("keydown", onKey);
 return () => window.removeEventListener("keydown", onKey);
 }, [onClose]);

 return (
 <motion.aside
 initial={{ width: 0, opacity: 0 }}
 animate={{ width: 640, opacity: 1 }}
 exit={{ width: 0, opacity: 0 }}
 transition={{
 width: { type: "spring", stiffness: 260, damping: 30, mass: 0.9 },
 opacity: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
 }}
 className="shrink-0 h-full flex flex-col overflow-hidden"
 style={{
 background: "var(--la-white)",
 borderLeft: "1px solid var(--la-line)",
 maxWidth: 640,
 contain: "layout paint size",
 willChange: "width",
 }}
 >
 <div
 className="h-full flex flex-col overflow-hidden relative"
 style={{ width: 640, minWidth: 640, maxWidth: 640, flexShrink: 0 }}
 >
 {/* Header */}
 <div
 className="shrink-0 flex items-center gap-3 px-5 py-4"
 style={{ borderBottom: "1px solid var(--la-line)" }}
 >
 <button
 type="button"
 onClick={onClose}
 title="Close preview & open Engagement File Progress"
 aria-label="Close preview and open Engagement File Progress"
 className="w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)] focus-visible:outline-none"
 style={{ border: "1px solid var(--la-line)", color: "var(--la-text-2)" }}
 ></button>
 <h2
 className="flex-1 min-w-0 truncate text-[16px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {title}
 </h2>
 <EditMenuDropdown onTellLuka={() => setVoiceOpen(true)} />
 <button
 type="button"
 disabled
 className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium cursor-not-allowed"
 style={{
 background: "var(--la-rail-bg)",
 border: "1px solid var(--la-line)",
 color: "var(--la-text-2)",
 fontFamily: FONT,
 }}
 >
 <Check size={13} strokeWidth={1.5} />
 Accept
 </button>
 </div>


 {/* Body */}
 <div key={reloadKey} className="flex-1 overflow-y-auto px-5 py-4">
 <ChecklistContent title={title} />
 </div>

 <TellLukaVoiceOverlay
 open={voiceOpen}
 onClose={() => setVoiceOpen(false)}
 onSend={() => {
 setVoiceOpen(false);
 toast.success("Luka is applying your edits…");
 setTimeout(() => {
 setReloadKey((k) => k + 1);
 toast.success("Preview updated with Luka's changes");
 }, 900);
 }}
 />
 </div>
 </motion.aside>
 );
};

export default ChecklistPreviewPanel;
