import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Search, Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { XeroReauthContent } from "@/components/XeroReauthContent";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { cn } from "@/lib/utils";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import quickbooksLogo from "@/assets/quickbooks-intuit-logo.png";
import xeroLogo from "@/assets/xero-logo.png";
import { sourceConnectedEngagements, type WorkspaceEngagement } from "./useWorkspaces";

interface AddEngagementModalProps {
 open: boolean;
 onClose: () => void;
 onSelect: (engagement: WorkspaceEngagement) => void;
}

const SourceBadge = ({ source }: { source: WorkspaceEngagement["source"] }) => (
 <img
 src={source === "quickbooks" ? quickbooksLogo : xeroLogo}
 alt={source}
 className="h-6 w-auto object-contain shrink-0"
 />
);

const AddEngagementModal = ({ open, onClose, onSelect }: AddEngagementModalProps) => {
 const [search, setSearch] = useState("");
 // Second step: the engagement whose client has to reauthorize Xero first. null = the list
 const [reauth, setReauth] = useState<WorkspaceEngagement | null>(null);
 const titleId = useId();
 const descriptionId = useId();
 const panelRef = useRef<HTMLDivElement>(null);
 const listRef = useRef<HTMLDivElement>(null);
 const listScroll = useRef(0);
 useSourceConnectionUpdates();

 const needsReauth = (engagement: WorkspaceEngagement) => getXeroConnectionState(engagement.name) === "outdated";
 const choose = (engagement: WorkspaceEngagement) => {
 if (!needsReauth(engagement)) { onSelect(engagement); return; }
 listScroll.current = listRef.current?.scrollTop ?? 0;
 setReauth(engagement);
 };
 const backToList = () => setReauth(null);

 // Every opening starts at the top of the list
 useEffect(() => {
 if (open) return;
 setReauth(null);
 listScroll.current = 0;
 }, [open]);
 const wasReauth = useRef(false);
 useLayoutEffect(() => {
 if (!open || wasReauth.current === !!reauth) return;
 wasReauth.current = !!reauth;
 if (!reauth && listRef.current) listRef.current.scrollTop = listScroll.current;
 // The button that was pressed is gone, so keep the focus in the dialog
 panelRef.current?.focus({ preventScroll: true });
 }, [open, reauth]);

 const engagements = useMemo(() => (open ? sourceConnectedEngagements() : []), [open]);

 const filtered = useMemo(() => {
 const term = search.toLowerCase().trim();
 if (!term) return engagements;
 return engagements.filter(
 (e) =>
 e.name.toLowerCase().includes(term) ||
 e.code.toLowerCase().includes(term)
 );
 }, [engagements, search]);

 // On the page itself, so it also covers Luka's left panel
 return createPortal(
 <AnimatePresence>
 {open && (
 <>
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.2 }}
 onClick={onClose}
 className="fixed inset-0 z-[120] bg-black/40"
 />
 <div className="fixed inset-0 z-[121] flex items-center justify-center p-6 pointer-events-none">
 <motion.div
 initial={{ opacity: 0, y: 16, scale: 0.97 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: 12, scale: 0.97 }}
 transition={{ type: "spring", stiffness: 320, damping: 28 }}
 ref={panelRef}
 role="dialog"
 aria-modal="true"
 aria-labelledby={titleId}
 aria-describedby={reauth ? descriptionId : undefined}
 tabIndex={-1}
 onKeyDown={(e) => {
 if (e.key !== "Escape" || !reauth) return;
 e.preventDefault();
 backToList();
 }}
 className="pointer-events-auto la-ws-modal relative w-full max-w-2xl rounded-[12px] bg-white flex flex-col overflow-hidden outline-none"
 style={{
 border: "1px solid var(--la-line)",
 boxShadow: "var(--la-menu-shadow)",
 maxHeight: "min(86vh, 820px)",
 }}
 >
 <button
 type="button"
 onClick={onClose}
 className="absolute top-5 right-5 z-10 w-8 h-8 rounded-[8px] flex items-center justify-center hover:bg-[var(--la-hover-bg)] transition-colors"
 aria-label="Close"
 >
 <X size={20} className="text-[var(--la-text-2)]" />
 </button>
 {reauth ? (
 <div className="mx-auto w-full max-w-[480px] overflow-y-auto px-8 pb-8 pt-10">
 <XeroReauthContent
 clientName={reauth.name}
 onReauthorized={() => {
 toast.success("Xero connection reauthorized");
 onSelect(reauth);
 }}
 secondary={{ label: "Back to engagements", onClick: backToList }}
 titleId={titleId}
 descriptionId={descriptionId}
 />
 </div>
 ) : (
 <>
 {/* Header */}
 <div className="px-7 pt-7 pb-5">
 <div
 className="w-12 h-12 rounded-[12px] flex items-center justify-center mb-4"
 style={{ background: "var(--la-tint-10)" }}
 >
 <Building2 size={22} style={{ color: "var(--la-icon)" }} />
 </div>
 <h2 id={titleId} className="text-xl font-medium leading-tight" style={{ color: "var(--la-text)" }}>
 Add Engagement to Workspace
 </h2>
 <p className="text-sm mt-1.5 leading-relaxed" style={{ color: "var(--la-text-2)" }}>
 Select from the below source connected engagements to add to your workspace for automation
 </p>
 </div>

 {/* Search */}
 <div className="px-7 pb-4">
 <div
 className="la-ws-modal-search relative flex items-center rounded-[8px]"
 >
 <Search size={18} className="absolute left-4 text-[var(--la-text-2)]" />
 <input
 type="text"
 value={search}
 onChange={(e) => setSearch(e.target.value)}
 placeholder="Search Clients"
 className="w-full bg-transparent pl-12 pr-4 py-3 text-sm outline-none"
 style={{ color: "var(--la-text)" }}
 />
 </div>
 </div>

 {/* List */}
 <div ref={listRef} className="px-7 pb-7 pt-2 flex-1 overflow-y-auto">
 <div className="flex flex-col gap-3">
 {filtered.map((eng) => {
 const outdated = needsReauth(eng);
 return (
 <div
 key={eng.code}
 className="group relative flex items-center gap-4 px-4 py-3.5 rounded-[12px] cursor-pointer bg-white transition-colors hover:bg-[var(--la-tint-5)]"
 style={{ border: "1px solid var(--la-line)" }}
 onClick={() => choose(eng)}
 >
 <div
 className={cn("w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0", outdated && "opacity-50")}
 style={{ background: "var(--la-tint-10)" }}
 >
 <Building2 size={18} style={{ color: "var(--la-icon)" }} />
 </div>

 <div className={cn("flex-1 min-w-0", outdated && "opacity-50")}>
 <div className="text-base font-medium truncate" style={{ color: "var(--la-text)" }}>
 {eng.name}
 </div>
 <div className="text-sm mt-0.5" style={{ color: "var(--la-text-2)" }}>
 {eng.code}
 </div>
 </div>

 {outdated && (
 <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--la-warning-line)] bg-[var(--la-warning-soft)] px-2.5 py-1 text-[12px] font-medium leading-4 text-[var(--la-warning-text)]">
 <AlertTriangle className="h-3.5 w-3.5 text-[var(--la-warning-text)]" aria-hidden="true" />
 Needs reauthorization
 </span>
 )}

 <SourceBadge source={eng.source} />

 {/* Inline + add icon (reserves space to avoid layout shift) */}
 <button
 type="button"
 onClick={(e) => {
 e.stopPropagation();
 choose(eng);
 }}
 className="w-8 h-8 rounded-[8px] flex items-center justify-center text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 hover:brightness-95 shrink-0"
 style={{
 background: "var(--la-accent)",
 }}
 aria-label={`Add ${eng.name}`}
 >
 <Plus size={15} strokeWidth={2.6} />
 </button>
 </div>
 );
 })}

 {filtered.length === 0 && (
 <div className="text-center py-8 text-sm text-[var(--la-text-2)]">
 No engagements match "{search}"
 </div>
 )}
 </div>
 </div>
 </>
 )}
 </motion.div>
 </div>
 </>
 )}
 </AnimatePresence>,
 document.body,
 );
};

export default AddEngagementModal;
