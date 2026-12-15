/**
 * Luka search (frame build): a dialog inside Luka's bounds, like Settings.
 * Input + close, type tabs, Recents and Actions when empty, grouped results (All) or a flat list (a type tab),
 * ↑ ↓ to move, ← → to change type, Enter to open, Esc to close. Demo data only; rows use the shared menu row style.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Briefcase, Building2, ChevronRight, FileSpreadsheet, FileText, LayoutGrid, MessageCircle, Plus, Search, X, Zap } from "lucide-react";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { LukaMenuRowBody } from "@/components/luka/LukaMenu";

export type LukaSearchType = "thread" | "workspace" | "artifact" | "engagement" | "client";
export type LukaSearchItem = {
  id: string;
  type: LukaSearchType;
  title: string;
  /** Muted " · context" after the title (client or engagement) */
  context?: string;
  /** Right-side meta (version, year end, engagement count) */
  meta?: string;
  /** Last used, for Recents */
  at?: number;
  /** Spreadsheet artifacts get the sheet icon */
  sheet?: boolean;
};
export type LukaSearchAction = { id: string; title: string; icon: "thread" | "workspace" };

const TABS: { key: "all" | LukaSearchType; label: string; group: string }[] = [
  { key: "all", label: "All", group: "" },
  { key: "thread", label: "Threads", group: "Threads" },
  { key: "workspace", label: "Workspaces", group: "Workspaces" },
  { key: "artifact", label: "Artifacts", group: "Artifacts" },
  { key: "engagement", label: "Engagements", group: "Engagements" },
  { key: "client", label: "Clients", group: "Clients" },
];
const PER_GROUP = 4;

const typeIcon = (it: LukaSearchItem) =>
  it.type === "thread" ? <MessageCircle /> : it.type === "workspace" ? <Zap /> : it.type === "artifact" ? (it.sheet ? <FileSpreadsheet /> : <FileText />)
    : it.type === "engagement" ? <Briefcase /> : <Building2 />;

/* The matched part of the title in medium weight */
const Highlight = ({ text, q }: { text: string; q: string }) => {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="la-srch-hit">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
};

type Row = { kind: "item"; item: LukaSearchItem } | { kind: "action"; action: LukaSearchAction };

export default function LukaSearchDialog({
  open, onClose, container, returnFocusRef, items, actions, onOpenItem, onAction, onAsk,
}: {
  open: boolean;
  onClose: () => void;
  container: HTMLElement | null;
  returnFocusRef?: React.RefObject<HTMLElement>;
  items: LukaSearchItem[];
  actions: LukaSearchAction[];
  onOpenItem: (it: LukaSearchItem) => void;
  onAction: (a: LukaSearchAction) => void;
  onAsk: (q: string) => void;
}) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQ(""); setTab("all"); setActive(0); } }, [open]);
  useEffect(() => setActive(0), [q, tab]);

  const query = q.trim().toLowerCase();
  // Sections: [label, rows]. Empty: Recents (8, newest first) then Actions. Query: grouped (All) or flat (a type)
  // `type` marks a type group in All: its heading switches to that tab
  const sections = useMemo<{ label?: string; type?: LukaSearchType; rows: Row[] }[]>(() => {
    const ofTab = (it: LukaSearchItem) => tab === "all" || it.type === tab;
    if (!query) {
      const recents = items.filter((it) => it.at && ofTab(it)).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, 8);
      const out: { label?: string; type?: LukaSearchType; rows: Row[] }[] = [{ label: "Recents", rows: recents.map((item) => ({ kind: "item", item })) }];
      if (tab === "all") out.push({ label: "Actions", rows: actions.map((action) => ({ kind: "action", action })) });
      return out.filter((s) => s.rows.length);
    }
    const hits = items.filter((it) => ofTab(it) && `${it.title} ${it.context ?? ""}`.toLowerCase().includes(query))
      // Title matches first, then context matches; each newest first
      .sort((a, b) => Number(!a.title.toLowerCase().includes(query)) - Number(!b.title.toLowerCase().includes(query)) || (b.at ?? 0) - (a.at ?? 0));
    if (tab !== "all") return hits.length ? [{ rows: hits.map((item) => ({ kind: "item", item })) }] : [];
    return TABS.slice(1).map((t) => ({ label: t.group, type: t.key as LukaSearchType, rows: hits.filter((h) => h.type === t.key).slice(0, PER_GROUP).map((item) => ({ kind: "item" as const, item })) })).filter((s) => s.rows.length);
  }, [items, actions, query, tab]);
  const flat = sections.flatMap((s) => s.rows);

  const run = (r: Row | undefined) => {
    if (!r) return;
    onClose();
    if (r.kind === "item") onOpenItem(r.item); else onAction(r.action);
  };
  // Keep the highlighted row in view
  useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % flat.length : (i - 1 + flat.length) % flat.length));
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      const i = TABS.findIndex((t) => t.key === tab);
      setTab(TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length].key);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (flat.length) run(flat[active]); else if (query) { onClose(); onAsk(q.trim()); }
    }
  };

  let idx = -1;
  const rowEl = (r: Row): ReactNode => {
    idx += 1;
    const i = idx;
    const on = i === active;
    const key = r.kind === "item" ? `${r.item.type}-${r.item.id}` : `a-${r.action.id}`;
    const common = {
      id: `la-srch-opt-${i}`,
      role: "option" as const,
      "aria-selected": on,
      "data-idx": i,
      "data-type": r.kind === "item" ? r.item.type : "action",
      "data-highlighted": on ? "" : undefined,
      className: "la-menu-row la-srch-row",
      onMouseMove: () => { if (!on) setActive(i); },
      onMouseDown: (e: React.MouseEvent) => e.preventDefault(), // keep focus in the input
      onClick: () => run(r),
    };
    if (r.kind === "action") {
      return <div key={key} {...common}><LukaMenuRowBody icon={r.action.icon === "thread" ? <Plus /> : <LayoutGrid />} title={r.action.title} /></div>;
    }
    const it = r.item;
    return (
      <div key={key} {...common}>
        <LukaMenuRowBody
          icon={typeIcon(it)}
          title={<><Highlight text={it.title} q={query} />{it.context && <span className="la-srch-ctx"> · {it.context}</span>}</>}
          hint={it.meta}
        />
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogPortal container={container ?? undefined}>
        {/* The same reduced backdrop as Settings, inside Luka only */}
        <DialogOverlay className={cn("bg-black/40", container && "absolute")} />
        <DialogPrimitive.Content
          className={cn("la-srch", container ? "absolute" : "fixed")}
          aria-label="Search"
          onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}
          onCloseAutoFocus={(e) => { const el = returnFocusRef?.current; if (el && el.isConnected) { e.preventDefault(); el.focus(); } }}
          onKeyDown={onKeyDown}
        >
          <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Search threads, workspaces, artifacts, engagements and clients</DialogPrimitive.Description>
          <div className="la-srch-top">
            {/* A field like the message box: the same border, and the same focus colour */}
            <div className="la-srch-field">
            <Search size={18} strokeWidth={1.5} aria-hidden="true" />
            <input
              ref={inputRef}
              className="la-srch-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search threads, workspaces, artifacts, engagements and clients"
              aria-label="Search"
              role="combobox"
              aria-expanded={flat.length > 0}
              aria-controls="la-srch-list"
              aria-activedescendant={flat.length ? `la-srch-opt-${active}` : undefined}
              autoComplete="off"
              spellCheck={false}
            />
            </div>
            <DialogPrimitive.Close className="la-icon-btn la-srch-x" aria-label="Close search"><X size={18} strokeWidth={1.5} /></DialogPrimitive.Close>
          </div>
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="la-srch-tabs">
            <TabsList aria-label="Result type">
              {/* Switch on press and keep focus in the input (preventing the default also stops the tabs' own switch) */}
              {TABS.map((t) => <TabsTrigger key={t.key} value={t.key} tabIndex={-1} onMouseDown={(e) => { e.preventDefault(); if (e.button === 0) setTab(t.key); }}>{t.label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
          <div ref={listRef} id="la-srch-list" className="la-srch-list" role="listbox" aria-label="Results">
            {sections.map((s, si) => (
              <div key={s.label ?? si} role="group" aria-label={s.label}>
                {s.type ? (
                  // A type group in All: the heading opens that tab (See all on hover)
                  <button
                    type="button"
                    tabIndex={-1}
                    className="la-menu-label la-srch-grp"
                    aria-label={`See all ${s.label}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTab(s.type!)}
                  >
                    <span>{s.label}</span>
                    <span className="la-srch-all" aria-hidden="true">See all<ChevronRight size={14} strokeWidth={1.5} /></span>
                  </button>
                ) : s.label && <div className="la-menu-label" role="presentation">{s.label}</div>}
                {s.rows.map(rowEl)}
              </div>
            ))}
            {query && !flat.length && (
              <div className="la-srch-empty" role="status">
                <p>No matches for ‘{q.trim()}’</p>
                <button type="button" className="la-menu-act" onClick={() => { onClose(); onAsk(q.trim()); }}>Ask Luka instead</button>
              </div>
            )}
          </div>
          <div className="la-srch-foot" aria-hidden="true">
            <span>Close <kbd>Esc</kbd></span><span>Change type <kbd>←</kbd> <kbd>→</kbd></span><span>Open <kbd>↵</kbd></span>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
