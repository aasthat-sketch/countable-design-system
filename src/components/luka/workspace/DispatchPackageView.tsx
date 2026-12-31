import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
 ChevronDown,
 Download,
 Eye,
 Sparkles,
 Check,
 RefreshCw,
 Share2,
} from "lucide-react";
import { LukaMark } from "../LukaMark";
import BottomPrompter from "./BottomPrompter";
import { generatedDoc, type GeneratedGroup, type WorkspaceDoc } from "./documents/documents";

const FONT = "inherit";

interface Props {
 /** Id of the document open in the preview */
 openDocId?: string;
 onOpen: (doc: WorkspaceDoc) => void;
 onDownload: (doc: WorkspaceDoc) => void;
}

/** The preview each category opens */
const CATEGORY_GROUP: Record<string, GeneratedGroup> = { checklists: "checklist", letters: "letter", tb: "workpaper", proc: "workpaper", fs: "statement" };

interface CategoryItem {
 id: string;
 label: string;
}
interface Category {
 id: string;
 title: string;
 items: CategoryItem[];
}

const CATEGORIES: Category[] = [
 {
 id: "checklists",
 title: "Checklists",
 items: [
 { id: "cl-1", label: "Client acceptance and continuance" },
 { id: "cl-2", label: "Independence" },
 { id: "cl-3", label: "Knowledge of client business" },
 { id: "cl-4", label: "Planning" },
 { id: "cl-5", label: "Inspection completion" },
 ],
 },
 {
 id: "letters",
 title: "Letters",
 items: [
 { id: "lt-1", label: "Engagement Letter" },
 { id: "lt-2", label: "Management Responsibility Letter" },
 { id: "lt-3", label: "Communication of Significant Matters Letter" },
 { id: "lt-4", label: "Independence Disclosure Letter" },
 ],
 },
 {
 id: "tb",
 title: "Trial Balance & Adj. Entries",
 items: [
 { id: "tb-1", label: "Trial Balance" },
 { id: "tb-2", label: "Adjusting Entries" },
 ],
 },
 {
 id: "proc",
 title: "Procedures",
 items: [
 { id: "pr-1", label: "Capital Asset Amortization" },
 { id: "pr-2", label: "Long Term Debt" },
 ],
 },
 {
 id: "fs",
 title: "Financial Statements",
 items: [{ id: "fs-1", label: "Financial Statements" }],
 },
];

const TOTAL_ITEMS = CATEGORIES.reduce((s, c) => s + c.items.length, 0);

const CircleCheck = ({ checked }: { checked: boolean }) => (
 <span
 className="shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center transition-all"
 style={{
 border: checked ? "1.5px solid var(--la-accent)" : "1.5px solid var(--la-field-line)",
 background: checked ? "var(--la-accent)" : "var(--la-white)",
 }}
 >
 {checked && <Check size={11} strokeWidth={3} color="white" />}
 </span>
);

const IconBtn = ({
 children,
 title,
 onClick,
}: {
 children: React.ReactNode;
 title: string;
 onClick?: (e: React.MouseEvent) => void;
}) => (
 <button
 type="button"
 title={title}
 aria-label={title}
 onClick={onClick}
 className="shrink-0 w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors hover:bg-[var(--la-hover-bg)]"
 style={{
 border: "1px solid var(--la-line)",
 background: "var(--la-white)",
 color: "var(--la-accent)",
 }}
 >
 {children}
 </button>
);

const DispatchPackageView = ({ openDocId, onOpen, onDownload }: Props) => {
 const [selected, setSelected] = useState<Set<string>>(new Set());
 const [openCats, setOpenCats] = useState<Record<string, boolean>>(
 Object.fromEntries(CATEGORIES.map((c) => [c.id, true]))
 );
 const [packageOpen, setPackageOpen] = useState(false);

 const toggle = (id: string) => {
 setSelected((prev) => {
 const next = new Set(prev);
 if (next.has(id)) next.delete(id);
 else next.add(id);
 return next;
 });
 };

 const toggleCategory = (cat: Category) => {
 const allIds = cat.items.map((i) => i.id);
 const allSelected = allIds.every((id) => selected.has(id));
 setSelected((prev) => {
 const next = new Set(prev);
 if (allSelected) allIds.forEach((id) => next.delete(id));
 else allIds.forEach((id) => next.add(id));
 return next;
 });
 };

 const packageItems = useMemo(() => {
 const list: { catTitle: string; label: string; id: string }[] = [];
 CATEGORIES.forEach((c) =>
 c.items.forEach((i) => {
 if (selected.has(i.id)) list.push({ catTitle: c.title, label: i.label, id: i.id });
 })
 );
 return list;
 }, [selected]);

 return (
 <div className="min-h-full flex flex-col">
 <div className="flex-1 w-full max-w-full md:max-w-[92%] lg:max-w-[960px] mx-auto px-6 py-8">
 <div className="flex items-start gap-4">
 <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
 <LukaMark />
 </div>
 <div className="min-w-0 flex-1">
 <p
 className="text-[15px] leading-relaxed"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 I've generated all the documents for sending to the client. Select and add the
 documents you'd like to include in this engagement package, then send it to the
 client.
 </p>

 {/* Advisory note */}
 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.4 }}
 className="mt-3 flex items-start gap-3 px-3.5 py-2.5 rounded-[12px]"
 style={{
 background: "var(--la-panel-bg)",
 border: "1px dashed var(--la-border-accent)",
 }}
 >
 <div
 className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center mt-0.5"
 style={{ background: "var(--la-accent-soft)" }}
 >
 <Sparkles size={12} strokeWidth={1.5} color="var(--la-accent)" />
 </div>
 <p
 className="text-[12.5px] leading-relaxed"
 style={{ color: "var(--la-text-2)", fontFamily: FONT }}
 >
 Your files will be saved on the date added in the package. If there is a change to
 your files post the added date, please create the package again before you send it
 to the client to prevent discrepancies.
 </p>
 </motion.div>

 {/* Categories */}
 <div className="mt-4 flex flex-col gap-3">
 {CATEGORIES.map((cat, ci) => {
 const allIds = cat.items.map((i) => i.id);
 const count = allIds.filter((id) => selected.has(id)).length;
 const allSelected = count === allIds.length;
 const open = openCats[cat.id];
 return (
 <motion.div
 key={cat.id}
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, delay: ci * 0.04 }}
 className="rounded-[12px] overflow-hidden"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-line)",
 }}
 >
 {/* Header */}
 <div
 className="flex items-center gap-3 px-4 py-3"
 style={{ background: "var(--la-panel-bg)" }}
 >
 <button
 type="button"
 onClick={() => toggleCategory(cat)}
 className="shrink-0"
 aria-label={`Toggle all ${cat.title}`}
 >
 <CircleCheck checked={allSelected} />
 </button>
 <button
 type="button"
 onClick={() =>
 setOpenCats((p) => ({...p, [cat.id]: !p[cat.id] }))
 }
 className="flex items-center gap-2 flex-1 min-w-0 text-left"
 >
 <span
 className="text-[14px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {cat.title}
 </span>
 <span
 className="text-[11px] font-medium px-2 py-0.5 rounded-full"
 style={{
 background: "var(--la-accent-soft)",
 color: "var(--la-text-2)",
 fontFamily: FONT,
 }}
 >
 {count}/{allIds.length}
 </span>
 </button>
 <motion.div
 animate={{ rotate: open ? 180 : 0 }}
 transition={{ duration: 0.2 }}
 >
 <ChevronDown size={16} color="var(--la-text-2)" />
 </motion.div>
 </div>

 {/* Items */}
 <AnimatePresence initial={false}>
 {open && (
 <motion.div
 initial={{ height: 0, opacity: 0 }}
 animate={{ height: "auto", opacity: 1 }}
 exit={{ height: 0, opacity: 0 }}
 transition={{ duration: 0.25 }}
 className="overflow-hidden"
 >
 {cat.items.map((it) => {
 const doc = generatedDoc(CATEGORY_GROUP[cat.id], it.label);
 const isOpen = doc.id === openDocId;
 return (
 <div
 key={it.id}
 onClick={() => onOpen(doc)}
 className="la-doc-card flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--la-hover-bg)]"
 style={{ borderTop: "1px solid var(--la-line)", background: isOpen ? "var(--la-accent-soft)" : undefined }}
 >
 <button
 type="button"
 onClick={(e) => { e.stopPropagation(); toggle(it.id); }}
 className="shrink-0"
 aria-label={`Select ${it.label}`}
 >
 <CircleCheck checked={selected.has(it.id)} />
 </button>
 <button
 type="button"
 aria-current={isOpen || undefined}
 className="la-doc-card-open flex-1 min-w-0 text-left text-[13.5px] truncate"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 {it.label}
 </button>
 <IconBtn title="Download" onClick={(e) => { e.stopPropagation(); onDownload(doc); }}>
 <Download size={13} strokeWidth={1.5} />
 </IconBtn>
 <IconBtn title="Preview">
 <Eye size={13} strokeWidth={1.5} />
 </IconBtn>
 </div>
 );
 })}
 </motion.div>
 )}
 </AnimatePresence>
 </motion.div>
 );
 })}

 {/* Your Package */}
 <motion.div
 layout
 className="rounded-[12px] overflow-hidden"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-line)",
 }}
 >
 <button
 type="button"
 onClick={() => setPackageOpen((v) => !v)}
 className="w-full flex items-center gap-3 px-4 py-3"
 style={{ background: "var(--la-panel-bg)" }}
 >
 <span
 className="text-[14px] font-medium flex-1 text-left"
 style={{ color: "var(--la-text)", fontFamily: FONT }}
 >
 Your Package
 </span>
 <motion.span
 key={packageItems.length}
 initial={{ scale: 0.85 }}
 animate={{ scale: 1 }}
 transition={{ type: "spring", stiffness: 400, damping: 20 }}
 className="text-[11px] font-medium px-2 py-0.5 rounded-full"
 style={{
 background:
 packageItems.length > 0 ? "var(--la-success-soft)" : "var(--la-success-soft)",
 color: "var(--la-success-text)",
 fontFamily: FONT,
 }}
 >
 {packageItems.length}/{TOTAL_ITEMS}
 </motion.span>
 <motion.div
 animate={{ rotate: packageOpen ? 180 : 0 }}
 transition={{ duration: 0.2 }}
 >
 <ChevronDown size={16} color="var(--la-text-2)" />
 </motion.div>
 </button>
 <AnimatePresence initial={false}>
 {packageOpen && (
 <motion.div
 initial={{ height: 0, opacity: 0 }}
 animate={{ height: "auto", opacity: 1 }}
 exit={{ height: 0, opacity: 0 }}
 transition={{ duration: 0.25 }}
 className="overflow-hidden"
 >
 {packageItems.length === 0 ? (
 <div
 className="px-4 py-6 text-center text-[12.5px]"
 style={{
 color: "var(--la-text-2)",
 fontFamily: FONT,
 borderTop: "1px solid var(--la-line)",
 }}
 >
 No documents added yet. Select items above to build the package.
 </div>
 ) : (
 <div>
 <AnimatePresence initial={false}>
 {packageItems.map((p, ii) => (
 <motion.div
 key={p.id}
 layout
 initial={{ opacity: 0, x: -8 }}
 animate={{ opacity: 1, x: 0 }}
 exit={{ opacity: 0, x: 8 }}
 transition={{ duration: 0.2 }}
 className="flex items-center gap-3 px-4 py-2.5"
 style={{
 borderTop:
 ii === 0
 ? "1px solid var(--la-line)"
 : "1px solid var(--la-line)",
 }}
 >
 <span
 className="text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0"
 style={{
 background: "var(--la-rail-bg)",
 color: "var(--la-text-2)",
 fontFamily: FONT,
 }}
 >
 {p.catTitle}
 </span>
 <span
 className="flex-1 text-[13px] truncate"
 style={{
 color: "var(--la-text)",
 fontFamily: FONT,
 }}
 >
 {p.label}
 </span>
 <button
 type="button"
 onClick={() => toggle(p.id)}
 className="text-[11.5px] font-medium px-2 py-1 rounded-[6px] transition-colors"
 style={{
 color: "hsl(var(--destructive))",
 background: "hsl(var(--destructive) / 0.1)",
 fontFamily: FONT,
 }}
 >
 Remove
 </button>
 </motion.div>
 ))}
 </AnimatePresence>
 </div>
 )}
 </motion.div>
 )}
 </AnimatePresence>
 </motion.div>
 </div>

 {/* Footer toolbar */}
 <div className="la-ws-acts mt-4">
 <button type="button" title="Regenerate" className="la-ws-act">
 <RefreshCw size={16} strokeWidth={1.5} />
 </button>
 <button type="button" title="Share" className="la-ws-act">
 <Share2 size={16} strokeWidth={1.5} />
 </button>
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
 <BottomPrompter placeholder="Ask Luka about the engagement package..." />
 </div>
 );
};

export default DispatchPackageView;
