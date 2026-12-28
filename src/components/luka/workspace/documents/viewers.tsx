import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { LukaTip } from "@/components/luka/LukaTooltip";
import { cn } from "@/lib/utils";
import type { Cell, Sheet } from "./documentContent";

/* The document preview's viewers: pages (Word and PDF), a sheet (Excel) and an image. All read only. */

const GUTTER = 32;
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const ToolButton = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <LukaTip label={label}>
    <button type="button" className="la-icon-btn" aria-label={label} aria-disabled={disabled || undefined} onClick={() => { if (!disabled) onClick(); }}>{children}</button>
  </LukaTip>
);

const Zoom = ({ zoom, onZoom }: { zoom: number; onZoom: (zoom: number) => void }) => {
  const i = ZOOMS.indexOf(zoom);
  return (
    <div className="la-doc-tools" role="group" aria-label="Zoom">
      <ToolButton label="Zoom out" disabled={i === 0} onClick={() => onZoom(ZOOMS[i - 1])}><ZoomOut size={16} strokeWidth={1.5} /></ToolButton>
      <span className="la-doc-zoom" aria-live="polite">{zoom * 100}%</span>
      <ToolButton label="Zoom in" disabled={i === ZOOMS.length - 1} onClick={() => onZoom(ZOOMS[i + 1])}><ZoomIn size={16} strokeWidth={1.5} /></ToolButton>
    </div>
  );
};

/** One text page. The line markers are described in documentContent. */
export const TextPage = ({ lines }: { lines: string[] }) => {
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isRow = (l?: string) => !!l && l.includes(" | ");
    if (line.startsWith("## ")) out.push(<h4 key={i}>{line.slice(3)}</h4>);
    else if (line.startsWith("# ")) out.push(<h3 key={i}>{line.slice(2)}</h3>);
    else if (line.startsWith("~ ")) out.push(<p key={i} className="is-centre">{line.slice(2)}</p>);
    else if (line.startsWith("_ ")) out.push(<p key={i} className="is-sign">{line.slice(2)}</p>);
    else if (line.startsWith("- ")) {
      const start = i;
      while (lines[i + 1]?.startsWith("- ")) i++;
      out.push(<ul key={start}>{lines.slice(start, i + 1).map((l) => <li key={l}>{l.slice(2)}</li>)}</ul>);
    } else if (isRow(line)) {
      const start = i;
      while (isRow(lines[i + 1])) i++;
      out.push(<table key={start}><tbody>{lines.slice(start, i + 1).map((l) => <tr key={l}>{l.split(" | ").map((c, n) => <td key={n}>{c}</td>)}</tr>)}</tbody></table>);
    } else out.push(<p key={i}>{line}</p>);
  }
  return <>{out}</>;
};

interface PagesProps {
  kind: "word" | "pdf";
  pages: ReactNode[];
  /** Panel width; pages fill it up to a sheet of paper's width */
  width: number;
  /** Pages with tables shrink below this instead of reflowing */
  minWidth?: number;
}

/** Pages on a grey desk. PDF: page navigation and zoom on top. Word: page count and zoom in a status bar below. */
export const PagesViewer = ({ kind, pages, width, minWidth = 300 }: PagesProps) => {
  const desk = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const room = width - GUTTER;
  const pageWidth = Math.max(minWidth, Math.min(680, room));
  const scale = Math.min(1, room / pageWidth) * zoom;

  const tops = () => {
    const el = desk.current!;
    return [...el.querySelectorAll(".la-doc-page")].map((p) => p.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop);
  };
  const onScroll = () => {
    const el = desk.current!;
    const atEnd = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setPage(atEnd ? pages.length - 1 : Math.max(0, tops().filter((t) => t <= el.scrollTop + el.clientHeight / 2).length - 1));
  };
  const goTo = (n: number) => { desk.current?.scrollTo({ top: tops()[n] - 16 }); setPage(n); };

  return (
    <>
      {kind === "pdf" && (
        <div className="la-doc-bar">
          <nav className="la-doc-tools" aria-label="Pages">
            <ToolButton label="Previous page" disabled={page === 0} onClick={() => goTo(page - 1)}><ChevronLeft size={16} strokeWidth={1.5} /></ToolButton>
            <span aria-live="polite">Page {page + 1} of {pages.length}</span>
            <ToolButton label="Next page" disabled={page === pages.length - 1} onClick={() => goTo(page + 1)}><ChevronRight size={16} strokeWidth={1.5} /></ToolButton>
          </nav>
          <Zoom zoom={zoom} onZoom={setZoom} />
        </div>
      )}
      <div ref={desk} className="la-doc-desk" tabIndex={0} role="group" aria-label="Document pages" onScroll={onScroll}>
        <div className="la-doc-pages">
          {pages.map((content, i) => (
            <article key={i} className={cn("la-doc-page", `is-${kind}`)} aria-label={`Page ${i + 1}`} style={{ width: pageWidth, zoom: scale }}>{content}</article>
          ))}
        </div>
      </div>
      {kind === "word" && (
        <div className="la-doc-bar is-status">
          <span>Page {page + 1} of {pages.length}</span>
          <Zoom zoom={zoom} onZoom={setZoom} />
        </div>
      )}
    </>
  );
};

/** A picture, fitted to the panel; zooming in scrolls. */
export const ImageViewer = ({ width, ratio, children }: { width: number; ratio: number; children: ReactNode }) => {
  const desk = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    if (desk.current) ro.observe(desk.current);
    return () => ro.disconnect();
  }, []);
  const fit = Math.min(width - GUTTER, height * ratio);
  return (
    <>
      <div className="la-doc-bar"><span>{zoom === 1 && "Fitted to the panel"}</span><Zoom zoom={zoom} onZoom={setZoom} /></div>
      <div ref={desk} className="la-doc-desk is-image" tabIndex={0} role="group" aria-label="Image">
        <div className="la-doc-pages"><div className="la-doc-image" style={{ width: fit * zoom, height: (fit * zoom) / ratio }}>{children}</div></div>
      </div>
    </>
  );
};

const column = (i: number) => String.fromCharCode(65 + i);
const show = (value: Cell, isId: boolean) =>
  typeof value !== "number" ? value : isId ? value : value < 0 ? `(${Math.abs(value).toLocaleString("en-CA")})` : value.toLocaleString("en-CA");

/** An Excel sheet: name box and formula bar, column letters, row numbers, cells, and sheet tabs at the bottom. */
export const SheetViewer = ({ sheets }: { sheets: Sheet[] }) => {
  const [tab, setTab] = useState(0);
  const [cell, setCell] = useState({ r: 0, c: 0 });
  const grid = useRef<HTMLDivElement>(null);
  const sheet = sheets[tab];
  // Blank cells around the data, as in Excel
  const cols = Math.max(8, sheet.widths.length + 2);
  const rows = Math.max(40, sheet.rows.length + 8);
  const idColumns = useMemo(() => new Set((sheet.rows[3] ?? []).flatMap((h, i) => (h === "Account" ? [i] : []))), [sheet]);
  const valueAt = (r: number, c: number): Cell => sheet.rows[r]?.[c] ?? null;

  const onKeyDown = (e: KeyboardEvent) => {
    const step = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!step) return;
    e.preventDefault();
    const next = { r: Math.min(rows - 1, Math.max(0, cell.r + step[0])), c: Math.min(cols - 1, Math.max(0, cell.c + step[1])) };
    setCell(next);
    grid.current?.querySelector(`[data-cell="${next.r}-${next.c}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <>
      <div className="la-xl-formula">
        <span className="la-xl-name" aria-label="Selected cell">{column(cell.c)}{cell.r + 1}</span>
        <span className="la-xl-fx" aria-hidden="true">fx</span>
        <span className="la-xl-value" aria-live="polite">{valueAt(cell.r, cell.c)}</span>
      </div>
      <div ref={grid} className="la-xl" tabIndex={0} role="group" aria-label={`Sheet: ${sheet.name}. Use the arrow keys to move between cells.`} onKeyDown={onKeyDown}>
        <table style={{ width: 44 + Array.from({ length: cols }, (_, c) => sheet.widths[c] ?? 88).reduce((a, b) => a + b, 0) }}>
          <colgroup><col style={{ width: 44 }} />{Array.from({ length: cols }, (_, c) => <col key={c} style={{ width: sheet.widths[c] ?? 88 }} />)}</colgroup>
          <thead><tr><th aria-hidden="true" />{Array.from({ length: cols }, (_, c) => <th key={c} scope="col" className={cn(c === cell.c && "is-on")}>{column(c)}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={r} className={cn(sheet.bold.includes(r + 1) && "is-bold")}>
                <th scope="row" className={cn(r === cell.r && "is-on")}>{r + 1}</th>
                {Array.from({ length: cols }, (_, c) => {
                  const value = valueAt(r, c);
                  const isAmount = typeof value === "number" && !idColumns.has(c);
                  return (
                    <td key={c} data-cell={`${r}-${c}`} className={cn(isAmount && "is-num", r === cell.r && c === cell.c && "is-active", r < 2 && c === 0 && "is-title")} onClick={() => setCell({ r, c })}>
                      {show(value, !isAmount)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="la-xl-tabs" role="tablist" aria-label="Sheets">
        {sheets.map((s, i) => (
          <button key={s.name} type="button" role="tab" aria-selected={i === tab} onClick={() => { setTab(i); setCell({ r: 0, c: 0 }); grid.current?.scrollTo({ top: 0, left: 0 }); }}>{s.name}</button>
        ))}
      </div>
    </>
  );
};
