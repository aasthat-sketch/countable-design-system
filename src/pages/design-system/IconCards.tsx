/**
 * Icon cards for /design-system, shared by the Countable platform and Luka tabs.
 * - The card is the platform Icons card (border, radius, padding, 40px icon box, mono name below); the border
 *   darkens on hover. A download button shows in the top-right corner on hover ("Download SVG").
 * - Clicking a card (or Enter on it) opens a details popover next to it, in Luka's shared popover style
 *   (LukaPopoverContent): name, library, import (copy, "Copied" for 1.5s), size and stroke, colour, used in,
 *   tooltip, Download SVG. Closes with ×, Esc or a click outside; one open at a time.
 */
import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, Copy, Download, X } from "lucide-react";
import { LukaPopoverContent } from "@/components/luka/LukaMenu";
import { LukaTip } from "@/components/luka/LukaTooltip";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export const NOT_DEFINED = "Not defined";

export type IconDetails = {
  library: string;
  /** The import line, or null when the icon isn't importable (then `importNote` says where it lives) */
  importLine: string | null;
  importNote?: string;
  size: string;
  stroke: string;
  colour: React.ReactNode;
  usedIn: string;
  tooltip: string;
};

/* One popover open at a time, across both tabs */
let openId: string | null = null;
const listeners = new Set<() => void>();
const setOpenId = (id: string | null) => { openId = id; listeners.forEach((l) => l()); };
const useOpenId = () => React.useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => openId);

/** Saves an SVG string as <name>.svg */
export function saveSvg(name: string, svg: string) {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${name}.svg`; a.click();
  URL.revokeObjectURL(url);
}

// Luka's popover text: labels in secondary text (--la-text-2), values in primary text (--la-text), 13px / 20px
const ROW = "flex items-center gap-3 min-h-[36px] px-[10px] py-1 text-[13px] leading-5";
const LABEL = "w-[64px] flex-none text-[#4f545a]";
const VALUE = "min-w-0 flex-1 text-[#181b1f]";

function DetailsBody({ name, d, onDownload }: { name: string; d: IconDetails; onDownload: () => void }) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 1500); return () => clearTimeout(t); }, [copied]);
  const copy = () => { if (!d.importLine) return; navigator.clipboard?.writeText(d.importLine).catch(() => {}); setCopied(true); };
  return (
    <>
      <div className="flex items-center justify-between gap-2 pl-[10px] pb-1">
        <span className="la-pop-title font-mono truncate">{name}</span>
        <PopoverPrimitive.Close aria-label="Close" className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-[#4f545a] hover:bg-[rgba(24,27,31,0.05)] hover:text-[#181b1f] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(91,95,219,0.3)]">
          <X size={16} strokeWidth={1.5} />
        </PopoverPrimitive.Close>
      </div>
      <div className={ROW}><span className={LABEL}>Library</span><span className={VALUE}>{d.library}</span></div>
      <div className={ROW}>
        <span className={LABEL}>Import</span>
        <span className={`${VALUE} font-mono text-[12px] break-words`}>{d.importLine ?? <span className="font-sans text-[13px]">{NOT_DEFINED}{d.importNote && <span className="text-[#4f545a]"> ({d.importNote})</span>}</span>}</span>
        {d.importLine && (
          <button type="button" onClick={copy} aria-label={copied ? "Copied" : "Copy import"} className="flex h-6 flex-none items-center gap-1 rounded-md px-1 text-[#4f545a] hover:bg-[rgba(24,27,31,0.05)] hover:text-[#181b1f] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(91,95,219,0.3)]">
            {copied ? <><Check size={14} strokeWidth={1.5} /><span className="text-[12px]" role="status">Copied</span></> : <Copy size={14} strokeWidth={1.5} />}
          </button>
        )}
      </div>
      <div className={ROW}>
        <span className={LABEL}>Size</span><span className="w-[56px] flex-none text-[#181b1f]">{d.size}</span>
        <span className="flex-none text-[#4f545a]">Stroke</span><span className={VALUE}>{d.stroke}</span>
      </div>
      <div className={ROW}><span className={LABEL}>Colour</span><span className={VALUE}>{d.colour}</span></div>
      <div className={ROW}><span className={LABEL}>Used in</span><span className={VALUE}>{d.usedIn}</span></div>
      <div className={ROW}><span className={LABEL}>Tooltip</span><span className={VALUE}>{d.tooltip === NOT_DEFINED ? NOT_DEFINED : d.tooltip.split(" · ").map((t) => `“${t}”`).join(" · ")}</span></div>
      <div className="px-[10px] pt-2">
        <button type="button" className="la-pop-btn is-primary w-full" onClick={onDownload}><Download size={16} strokeWidth={1.5} />Download SVG</button>
      </div>
    </>
  );
}

export function IconCard({ id, name, children, iconClassName = "text-foreground", details, onDownload, tip = "luka" }: {
  id: string; name: string; children: React.ReactNode; iconClassName?: string;
  /** Read when the popover opens; gets the card's rendered svg */
  details: (svg: SVGSVGElement | null) => IconDetails;
  onDownload: (svg: SVGSVGElement | null) => void;
  /** Which tooltip the hover download uses: Luka's, or the platform's */
  tip?: "luka" | "platform";
}) {
  const open = useOpenId() === id;
  const iconRef = React.useRef<HTMLDivElement>(null);
  const svg = () => iconRef.current?.querySelector("svg") ?? null;
  const dl = (e?: React.MouseEvent) => { e?.stopPropagation(); onDownload(svg()); };
  const dlBtn = (
    <button type="button" onClick={dl} aria-label={`Download ${name}.svg`}
      className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity p-1 rounded hover:bg-muted">
      <Download className="h-3.5 w-3.5 text-primary" />
    </button>
  );
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={(o) => setOpenId(o ? id : open ? null : openId)}>
      <PopoverPrimitive.Anchor asChild>
        <div className={`group relative rounded-lg border bg-card hover:border-primary transition-colors ${open ? "border-primary" : "border-border"}`}>
          <PopoverPrimitive.Trigger asChild>
            <button type="button" aria-label={`${name}: details`} className="flex w-full flex-col items-center gap-2 p-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div ref={iconRef} className={`h-10 w-10 flex items-center justify-center ${iconClassName}`}>{children}</div>
              <span className="text-label-sm font-mono text-muted-foreground truncate max-w-full">{name}</span>
            </button>
          </PopoverPrimitive.Trigger>
          {tip === "luka" ? <LukaTip label="Download SVG">{dlBtn}</LukaTip> : (
            <Tooltip><TooltipTrigger asChild>{dlBtn}</TooltipTrigger><TooltipContent>Download SVG</TooltipContent></Tooltip>
          )}
        </div>
      </PopoverPrimitive.Anchor>
      <LukaPopoverContent side="right" align="start" style={{ width: 280 }} aria-label={`${name} details`}>
        {open && <DetailsBody name={name} d={details(svg())} onDownload={() => onDownload(svg())} />}
      </LukaPopoverContent>
    </PopoverPrimitive.Root>
  );
}
