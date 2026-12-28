import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search } from "lucide-react";
import quickbooksIcon from "@/assets/quickbooks-icon.svg";
import xeroIcon from "@/assets/xero-logo.svg";
import { lukaMenuMotion } from "@/components/luka/LukaMenu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { sourceLabel } from "@/lib/clientSource";
import { cn } from "@/lib/utils";
import { engagementSource, isClosed, loadPickerEngagements, matchesQuery, recentEngagementIds, type PickerEngagement } from "./pickerEngagements";

const WIDTH = 480;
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

function RowSource({ client }: { client: string }) {
  const { source, sourceIssue } = engagementSource(client);
  if (sourceIssue) return <span className="la-engp-warn">Reauthorize</span>;
  if (source === "xero" || source === "quickbooks") return <img src={source === "xero" ? xeroIcon : quickbooksIcon} alt={sourceLabel(source)} width={16} height={16} />;
  return <span>{sourceLabel(source)}</span>;
}

/** One step: search or scroll, then pick. Focus stays in the search field; the arrows move through the rows. */
export function EngagementPicker({ anchor, selectedId, onSelect, onClear, onClose }: EngagementPickerProps) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const menuRef = useRef<HTMLDivElement>(null);
  const [all] = useState(loadPickerEngagements);
  const [recentIds] = useState(recentEngagementIds);
  const [query, setQuery] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [active, setActive] = useState(0);

  const q = query.trim();
  const listed = showClosed ? all : all.filter((e) => !isClosed(e));
  const recent = recentIds.map((r) => listed.find((e) => e.id === r)).filter((e): e is PickerEngagement => !!e);
  const sections = q
    ? [{ label: "", items: listed.filter((e) => matchesQuery(e, q)) }]
    : [{ label: "Recent", items: recent }, { label: "All engagements", items: listed }].filter((s) => s.items.length > 0);
  const rows = sections.flatMap((s) => s.items);
  const rowId = (i: number) => `${id}-row-${i}`;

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

  const move = (to: number) => {
    setActive(to);
    // The first row brings its section label back into view too
    const row = document.getElementById(rowId(to));
    (to === 0 ? row?.parentElement : row)?.scrollIntoView({ block: to === 0 ? "start" : "nearest" });
  };
  useEffect(() => { setActive(0); }, [q, showClosed]);

  let n = -1;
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
          aria-controls={`${id}-list`}
          aria-activedescendant={rows[active] && rowId(active)}
          aria-autocomplete="list"
          aria-label="Search client, engagement or ID"
          placeholder="Search client, engagement or ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !rows.length) return;
            if (e.key === "ArrowDown") { e.preventDefault(); move(Math.min(active + 1, rows.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); move(Math.max(active - 1, 0)); }
            if (e.key === "Enter" && rows[active]) { e.preventDefault(); onSelect(rows[active]); }
          }}
        />
      </label>
      <div className="la-engp-scroll">
        <div id={`${id}-list`} role="listbox" aria-label="Engagements">
          {sections.map((section) => (
            <div key={section.label} role="group" aria-label={section.label || "Results"}>
              {section.label && <div className="la-menu-label" aria-hidden="true">{section.label}</div>}
              {section.items.map((e) => {
                const i = ++n;
                return (
                  <Tooltip key={e.id}>
                    <TooltipTrigger asChild>
                      <div
                        id={rowId(i)}
                        role="option"
                        aria-selected={e.id === selectedId}
                        data-highlighted={i === active ? "" : undefined}
                        className={cn("la-menu-row is-two", e.id === selectedId && "is-current")}
                        onMouseMove={() => { if (i !== active) setActive(i); }}
                        onMouseDown={(ev) => ev.preventDefault()}
                        onClick={() => onSelect(e)}
                      >
                        <span className="la-menu-txt">
                          <span className="la-menu-title">{e.client}</span>
                          <span className="la-menu-sub">{e.type} · {e.yearEnd}<span className="la-engp-id"> · {e.id}</span></span>
                        </span>
                        <span className="la-engp-end">
                          <span>{e.status}</span>
                          <RowSource client={e.client} />
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent><p>Created {e.created}</p></TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </div>
        {rows.length === 0 && <div className="la-engp-empty" role="status">No engagements match “{q}”</div>}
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
