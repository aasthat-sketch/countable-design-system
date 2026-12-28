import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, Search } from "lucide-react";
import { lukaMenuMotion } from "@/components/luka/LukaMenu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { cn } from "@/lib/utils";
import { groupByClient, isClosed, loadPickerEngagements, matchesQuery, recentClients, type PickerClient, type PickerEngagement } from "./pickerEngagements";

const WIDTH = 360;
/** Kept clear on each side of Luka */
const EDGE = 24;

interface EngagementPickerProps {
  /** The part of the header that was clicked: the menu opens under it */
  anchor: RefObject<HTMLElement>;
  selectedId?: string;
  onSelect: (engagement: PickerEngagement) => void;
  /** Leave out when nothing is selected */
  onClear?: () => void;
  onClose: () => void;
}

/** A client, or one of its engagements when `engagement` is set */
interface Row {
  key: string;
  clientKey: string;
  client: PickerClient;
  engagement?: PickerEngagement;
  /** Set on clients that open and close */
  open?: boolean;
}

/** "In Progress" → "In progress" */
const sentence = (text: string) => text[0] + text.slice(1).toLowerCase();

/** Clients first; one with several engagements opens in place. Focus stays in the search field; the arrows move through the rows. */
export function EngagementPicker({ anchor, selectedId, onSelect, onClear, onClose }: EngagementPickerProps) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const menuRef = useRef<HTMLDivElement>(null);
  const [all] = useState(loadPickerEngagements);
  const [recentNames] = useState(recentClients);
  const [query, setQuery] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  /** Without a query: the one client that is open */
  const [expanded, setExpanded] = useState<string | null>(null);
  /** With a query every match starts open: these were closed by hand */
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const q = query.trim();
  const clients = groupByClient(showClosed ? all : all.filter((e) => !isClosed(e)));
  const sections = q
    ? [{ label: "", clients: clients.filter((c) => c.engagements.some((e) => matchesQuery(e, q))) }]
    : [
        { label: "Recent", clients: recentNames.map((n) => clients.find((c) => c.name === n)).filter((c): c is PickerClient => !!c) },
        { label: "All clients", clients },
      ].filter((s) => s.clients.length > 0);
  const groups = sections.map(({ label, clients: listed }) => ({
    label,
    rows: listed.flatMap((client): Row[] => {
      const clientKey = `${label}|${client.name}`;
      const several = client.engagements.length > 1;
      const open = q ? !collapsed.includes(clientKey) : several && expanded === clientKey;
      const lines = !open ? [] : q ? client.engagements.filter((e) => matchesQuery(e, q)) : client.engagements;
      return [
        { key: clientKey, clientKey, client, open: several ? open : undefined },
        ...lines.map((engagement) => ({ key: `${clientKey}|${engagement.id}`, clientKey, client, engagement })),
      ];
    }),
  }));
  const rows = groups.flatMap((g) => g.rows);
  // Enter on a fresh search picks the top match rather than closing its client
  const first = q && rows[0]?.open ? 1 : 0;
  const found = rows.findIndex((r) => r.key === activeKey);
  const active = found < 0 ? first : found;
  const rowId = (key: string) => `${id}-${key}`;

  // Under what was clicked, but inside Luka: the panel beside the header can leave it narrower than the menu
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const luka = menu?.closest<HTMLElement>(".luka-alive");
    const bar = menu?.offsetParent;
    if (!menu || !luka || !bar) return;
    const place = () => {
      const edges = luka.getBoundingClientRect();
      const width = Math.min(WIDTH, edges.width - EDGE * 2);
      const wanted = (anchor.current ?? bar).getBoundingClientRect().left;
      const left = Math.max(edges.left + EDGE, Math.min(wanted, edges.right - EDGE - width));
      menu.style.width = `${width}px`;
      menu.style.left = `${left - bar.getBoundingClientRect().left}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(luka);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [anchor]);

  // A client opened near the bottom scrolls up until its engagements show, but never past itself
  const openedKey = q ? null : expanded;
  useEffect(() => {
    if (!openedKey) return;
    const lines = menuRef.current?.querySelectorAll<HTMLElement>("[aria-level='2']");
    lines?.[lines.length - 1]?.scrollIntoView({ block: "nearest" });
    document.getElementById(`${id}-${openedKey}`)?.scrollIntoView({ block: "nearest" });
  }, [openedKey, id]);

  const move = (to: number) => {
    const row = rows[to];
    if (!row) return;
    setActiveKey(row.key);
    const el = document.getElementById(rowId(row.key));
    // The first row brings its section label back into view too
    if (to === 0) el?.parentElement?.scrollIntoView({ block: "start" });
    else el?.scrollIntoView({ block: "nearest" });
  };
  const setOpen = (row: Row, open: boolean) => {
    setActiveKey(row.clientKey);
    if (q) setCollapsed((keys) => (open ? keys.filter((k) => k !== row.clientKey) : [...keys, row.clientKey]));
    else setExpanded(open ? row.clientKey : null);
  };
  const act = (row: Row) => {
    if (row.engagement) onSelect(row.engagement);
    else if (row.open === undefined) onSelect(row.client.engagements[0]);
    else setOpen(row, !row.open);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const row = rows[active];
    if (e.nativeEvent.isComposing || !row) return;
    const { selectionStart, selectionEnd, value } = e.currentTarget;
    // In typed text ← and → move the caret until it reaches that end
    const atEnd = selectionStart === value.length;
    const atStart = selectionEnd === 0;
    const run = (fn: () => void) => { e.preventDefault(); fn(); };
    if (e.key === "ArrowDown") run(() => move(Math.min(active + 1, rows.length - 1)));
    else if (e.key === "ArrowUp") run(() => move(Math.max(active - 1, 0)));
    else if (e.key === "Enter") run(() => act(row));
    else if (e.key === "ArrowRight" && atEnd && row.open === false) run(() => setOpen(row, true));
    else if (e.key === "ArrowRight" && atEnd && row.open) run(() => move(active + 1));
    else if (e.key === "ArrowLeft" && atStart && (row.open || row.engagement)) run(() => setOpen(row, false));
  };

  return (
    <motion.div
      ref={menuRef}
      className="la-menu la-engp"
      role="dialog"
      aria-label="Choose engagement"
      {...lukaMenuMotion(reduceMotion)}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    >
      <label className="la-menu-search">
        <Search strokeWidth={1.5} aria-hidden="true" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-haspopup="tree"
          aria-controls={`${id}-list`}
          aria-activedescendant={rows[active] && rowId(rows[active].key)}
          aria-autocomplete="list"
          aria-label="Search client or engagement"
          placeholder="Search client or engagement"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setCollapsed([]); setExpanded(null); setActiveKey(null); }}
          onKeyDown={onKeyDown}
        />
      </label>
      <div className="la-engp-scroll">
        <div id={`${id}-list`} role="tree" aria-label="Clients and engagements">
          {groups.map((group) => (
            <div key={group.label} role="group" aria-label={group.label || "Results"}>
              {group.label && <div className="la-menu-label" aria-hidden="true">{group.label}</div>}
              {group.rows.map((row) => {
                const { engagement, client, open } = row;
                const current = engagement ? engagement.id === selectedId : client.engagements.some((e) => e.id === selectedId);
                const body = (
                  <div
                    key={row.key}
                    id={rowId(row.key)}
                    role="treeitem"
                    aria-level={engagement ? 2 : 1}
                    aria-expanded={open}
                    aria-selected={current}
                    data-highlighted={row === rows[active] ? "" : undefined}
                    // An open client leaves the highlight to its selected engagement
                    className={cn("la-menu-row", engagement && "la-engp-line", current && !open && "is-current")}
                    onMouseMove={() => { if (row !== rows[active]) setActiveKey(row.key); }}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => act(row)}
                  >
                    {engagement ? (
                      <span className="la-engp-txt">{engagement.type} · {engagement.yearEnd}</span>
                    ) : (
                      <span className="la-menu-txt"><span className="la-menu-title">{client.name}</span></span>
                    )}
                    {open !== undefined && <ChevronRight size={16} strokeWidth={1.5} className="la-menu-chev" aria-hidden="true" />}
                  </div>
                );
                return engagement ? (
                  <Tooltip key={row.key}>
                    <TooltipTrigger asChild>{body}</TooltipTrigger>
                    <TooltipContent><p>{engagement.id} · {sentence(engagement.status)}</p></TooltipContent>
                  </Tooltip>
                ) : body;
              })}
            </div>
          ))}
        </div>
        {rows.length === 0 && <div className="la-engp-empty" role="status">No clients or engagements match “{q}”</div>}
        <button type="button" className="la-engp-toggle" aria-pressed={showClosed} onClick={() => setShowClosed((v) => !v)}>{showClosed ? "Hide completed" : "Show completed"}</button>
      </div>
      {onClear && (
        <>
          <div className="la-menu-div" />
          <button type="button" className="la-menu-row" onClick={onClear}>Clear engagement</button>
        </>
      )}
    </motion.div>
  );
}
