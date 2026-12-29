import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, X, Search, Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataSourceBadge, StatusBadge } from "@/components/EngagementBadges";
import { XeroReauthContent } from "@/components/XeroReauthContent";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { cn } from "@/lib/utils";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import { loadWorkspaceOptions, type WorkspaceEngagement } from "./useWorkspaces";

interface AddEngagementModalProps {
 open: boolean;
 /** Engagement IDs that already have a workspace */
 addedCodes: string[];
 onClose: () => void;
 onSelect: (engagement: WorkspaceEngagement) => void;
}

const AddEngagementModal = ({ open, addedCodes, onClose, onSelect }: AddEngagementModalProps) => {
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
 const choose = ({ name, code, source }: WorkspaceEngagement) => {
 const engagement = { name, code, source };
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

 const engagements = useMemo(() => (open ? loadWorkspaceOptions() : []), [open]);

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
 className="pointer-events-auto la-ws-modal relative w-full max-w-3xl rounded-[12px] bg-white flex flex-col overflow-hidden outline-none"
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
 const added = addedCodes.includes(eng.code);
 return (
 <button
 key={eng.code}
 type="button"
 disabled={added}
 onClick={() => choose(eng)}
 className={cn("group flex w-full shrink-0 items-center gap-4 rounded-[12px] border border-[var(--la-line)] bg-white px-4 py-3 text-left transition-colors", added ? "cursor-default opacity-50" : "hover:bg-[var(--la-tint-5)]")}
 >
 <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--la-tint-10)]">
 <Building2 size={18} className="text-[var(--la-icon)]" aria-hidden="true" />
 </span>
 <span className="min-w-0 flex-1">
 <span className="block truncate text-[0.875rem] font-semibold leading-5 text-[var(--la-text)]" title={eng.name}>{eng.name}</span>
 <span className="block truncate text-[0.875rem] leading-5 text-[var(--la-text-2)]">{eng.code}</span>
 </span>
 {eng.source && <DataSourceBadge provider={eng.source} className="shrink-0" />}
 <span className="flex w-[92px] shrink-0"><StatusBadge status={eng.status} /></span>
 {/* As wide as its longest content, so the pills line up */}
 <span className="flex w-[172px] shrink-0 justify-end">
 {added ? (
 <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[var(--la-text-2)]">
 <CheckCircle2 size={16} aria-hidden="true" />
 Added
 </span>
 ) : needsReauth(eng) ? (
 <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--la-warning-line)] bg-[var(--la-warning-soft)] px-2.5 py-1 text-[12px] font-medium leading-4 text-[var(--la-warning-text)]">
 <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
 Needs reauthorization
 </span>
 ) : (
 <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--la-accent)] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
 <Plus size={15} aria-hidden="true" />
 </span>
 )}
 </span>
 </button>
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
