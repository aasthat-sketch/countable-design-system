import { forwardRef, useLayoutEffect, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { FileSpreadsheet, FileText, Inbox, Link2, Minus, PanelLeft, SquareArrowOutUpRight, X } from "lucide-react";
import quickbooksIcon from "@/assets/quickbooks-icon.svg";
import quickbooksLogo from "@/assets/quickbooks-intuit-logo.png";
import xeroLogo from "@/assets/xero-logo.png";
import xeroIcon from "@/assets/xero-logo.svg";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import type { LukaMode } from "@/components/luka/LukaPanelTop";
import { sourceLabel, type ClientSourceIntegration } from "@/lib/clientSource";
import { cn } from "@/lib/utils";
import { LukaTeamButton } from "./LukaTeamButton";

export interface LukaHeaderEngagement {
  client: string;
  /** Empty when only a client is chosen */
  id: string;
  /** Type and year end */
  detail?: string;
  /** null = no data source yet */
  source?: ClientSourceIntegration | "csv";
  /** Set when the connection needs attention */
  sourceIssue?: "outdated" | "broken" | null;
}

interface ChipAction {
  onClick: () => void;
  open?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

interface LukaHeaderProps {
  /** Workspaces shows chips (client, ID), the integration, team and credits. Threads shows plain text (client, type and year end) and the source's icon */
  mode: LukaMode;
  panelOpen: boolean;
  onClosePanel: () => void;
  engagement: LukaHeaderEngagement | null;
  /** Opens the engagement choice while nothing is selected; leave out for no chip */
  choose?: ChipAction;
  /** Clicking a selected chip; leave out for chips that only show the engagement */
  onClient?: ChipAction;
  onEngagement?: ChipAction;
  /** Clicking the source's icon while it needs reauthorizing */
  onReauthorize?: () => void;
  /** The open picker, and the wrapper its outside clicks are checked against */
  picker?: ReactNode;
  pickerRef?: Ref<HTMLDivElement>;
  /** Shown before the team, only while it applies (File Locked, Share) */
  status?: ReactNode;
  /** The popped-out window has no window controls: the browser window closes it */
  controls: { onMinimize: () => void; expand: ReactNode; onPopOut: () => void; onClose: () => void } | null;
}

/** Demo data: the same allowance for every engagement */
const CREDITS = { used: 10, total: 50 };
const PROVIDER = { xero: { name: "Xero", logo: xeroLogo, icon: xeroIcon }, quickbooks: { name: "QuickBooks", logo: quickbooksLogo, icon: quickbooksIcon } };
const ISSUE = { outdated: "Needs reauthorization", broken: "Connection broken" };

/* Steps taken, in order, until the row fits. The client name gives way before any of them (NAME_W).
   The engagement ID and the window controls are in none of them. */
const FIT_STEPS = ["team", "credits", "source", "tight", "client", "compact", "no-credits", "no-team", "no-source", "no-client"];
/** Below this the padding and window controls tighten */
const NARROW_W = 520;
/** The client chip's widest, from what the Workspaces details leave free. The same in both modes. */
const NAME_W = { min: 92, max: 280 };
const DETAILS_W = 736;

const IconButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <button type="button" className="la-icon-btn" aria-label={label} onClick={onClick}>{children}</button>
    </TooltipTrigger>
    <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
  </Tooltip>
);

interface ChipProps {
  className?: string;
  icon?: ReactNode;
  text: string;
  /** Spoken before the text, e.g. "Client" */
  name?: string;
  tip?: string;
  action?: ChipAction;
}

function Chip({ className, icon, text, name, tip, action }: ChipProps) {
  const body = <>{icon}<span className="la-hdr-chip-txt">{text}</span></>;
  const label = name ? `${name}: ${text}` : text;
  const chip = action ? (
    <button ref={action.ref} type="button" className={cn("la-hdr-chip", className)} aria-label={name ? `${label}, change` : label} aria-haspopup="dialog" aria-expanded={action.open} onClick={action.onClick}>{body}</button>
  ) : (
    <span className={cn("la-hdr-chip", className)} role="group" aria-label={label} tabIndex={tip ? 0 : undefined}>{body}</span>
  );
  if (!tip) return chip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{chip}</TooltipTrigger>
      <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip"><p>{tip}</p></TooltipContent>
    </Tooltip>
  );
}

/** The data source as one 16px icon; the tooltip has the words. When Xero needs reauthorizing, clicking it asks for that. */
function SourceIcon({ source, needsReauth, onReauthorize }: { source: NonNullable<LukaHeaderEngagement["source"]>; needsReauth?: boolean; onReauthorize?: () => void }) {
  const provider = source === "xero" || source === "quickbooks" ? PROVIDER[source] : null;
  const label = source === "csv" ? "CSV upload" : `${sourceLabel(source)} · ${needsReauth ? ISSUE.outdated : "Connected"}`;
  const icon = provider ? <img src={provider.icon} alt="" width={16} height={16} /> : <FileSpreadsheet size={16} strokeWidth={1.5} aria-hidden="true" />;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {needsReauth && onReauthorize
          ? <button type="button" className="la-hdr-source needs-reauth" aria-label={label} onClick={onReauthorize}>{icon}</button>
          : <span className="la-hdr-source" role="img" aria-label={label} tabIndex={0}>{icon}</span>}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
    </Tooltip>
  );
}

function SourceBadge({ source, issue }: { source: "xero" | "quickbooks"; issue?: "outdated" | "broken" | null }) {
  const { name, logo, icon } = PROVIDER[source];
  const label = issue ? `${name}: ${ISSUE[issue].toLowerCase()}` : `Connected to ${name}`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("la-hdr-src", issue && `is-${issue}`)} role="img" aria-label={label} tabIndex={0}>
          <img className="la-hdr-src-logo" src={logo} alt="" />
          <img className={cn("la-hdr-src-icon", `is-${source}`)} src={icon} alt="" />
          {issue && <span className="la-hdr-src-txt">{ISSUE[issue]}</span>}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
    </Tooltip>
  );
}

const Credits = () => {
  const label = `${CREDITS.used} of ${CREDITS.total} credits used`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="la-hdr-credits" role="img" aria-label={label} tabIndex={0}>
          <Link2 size={16} strokeWidth={1.5} aria-hidden="true" />
          <span className="la-hdr-meter" aria-hidden="true"><span style={{ width: `${(CREDITS.used / CREDITS.total) * 100}%` }} /></span>
          <span className="la-hdr-count" aria-hidden="true">{CREDITS.used}<span>/{CREDITS.total}</span></span>
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
    </Tooltip>
  );
};

/** Luka's header: one row, shared by Threads and Workspaces. */
export function LukaHeader({ mode, panelOpen, onClosePanel, engagement, choose, onClient, onEngagement, onReauthorize, picker, pickerRef, status, controls }: LukaHeaderProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);

  const details = mode === "workspace" ? engagement : null;
  const badge = details?.source === "xero" || details?.source === "quickbooks" ? details.source : null;

  // Contents differ in width (names, IDs, provider), so the row is measured rather than given fixed breakpoints
  const contents = [mode, engagement?.client, engagement?.id, engagement?.detail, engagement?.source, engagement?.sourceIssue, panelOpen, !!status, !!controls].join("|");
  useLayoutEffect(() => {
    const row = rowRef.current;
    const end = endRef.current;
    if (!row || !end) return;
    const fit = () => {
      if (!row.clientWidth) return;
      // By width alone, so the shared items stay put when the mode changes
      const narrow = row.clientWidth < NARROW_W;
      row.toggleAttribute("data-narrow", narrow);
      row.style.setProperty("--la-hdr-name", `${narrow ? NAME_W.max : Math.min(NAME_W.max, Math.max(NAME_W.min, row.clientWidth - DETAILS_W))}px`);
      for (let n = 0; n <= FIT_STEPS.length; n++) {
        row.dataset.fit = FIT_STEPS.slice(0, n).join(" ");
        if (end.offsetLeft <= row.clientWidth - parseFloat(getComputedStyle(row).paddingRight)) return;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(row);
    // Text widths change once the web font is in
    let live = true;
    void document.fonts?.ready.then(() => { if (live) fit(); });
    return () => { live = false; ro.disconnect(); };
  }, [contents]);

  return (
    <div ref={rowRef} className="la-bar la-hdr">
      {panelOpen && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="la-icon-btn la-panel-btn is-on" aria-label="Close sidebar" aria-pressed={true} onClick={onClosePanel}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Close sidebar</p></TooltipContent>
        </Tooltip>
      )}
      <div className="la-hdr-eng" ref={pickerRef}>
        {engagement && !details ? (
          <>
            <Chip className="is-client is-plain" name="Client" text={engagement.client} tip={engagement.client} action={onClient} />
            <span className="la-hdr-sep" aria-hidden="true">›</span>
            <Chip className="is-eng is-plain" name="Engagement" text={engagement.id ? engagement.detail || "Engagement" : "No engagement"} tip={engagement.detail} action={onEngagement} />
          </>
        ) : engagement ? (
          <>
            <Chip className="is-client" icon={<FileText size={14} strokeWidth={1.5} aria-hidden="true" />} name="Client" text={engagement.client} tip={engagement.client} action={onClient} />
            <Chip className="is-id" icon={<Inbox size={14} strokeWidth={1.5} aria-hidden="true" />} name="Engagement" text={engagement.id || "No engagement"} tip={[engagement.client, engagement.detail].filter(Boolean).join(" · ")} action={onEngagement} />
          </>
        ) : choose && (
          <Chip className="is-id" icon={<Inbox size={14} strokeWidth={1.5} aria-hidden="true" />} text="Choose engagement" action={choose} />
        )}
        {picker}
      </div>
      {badge && <SourceBadge source={badge} issue={details?.sourceIssue} />}
      {engagement?.source && !details && <SourceIcon source={engagement.source} needsReauth={!!engagement.sourceIssue} onReauthorize={onReauthorize} />}
      <span className="la-hdr-space" />
      {status}
      {details?.id && <LukaTeamButton clientName={details.client} />}
      {details?.id && <Credits />}
      {controls && (
        <div className="la-hdr-win" role="group" aria-label="Window">
          <IconButton label="Minimize Luka" onClick={controls.onMinimize}><Minus size={18} strokeWidth={1.5} /></IconButton>
          {controls.expand}
          <IconButton label="Open in new window" onClick={controls.onPopOut}><SquareArrowOutUpRight size={18} strokeWidth={1.5} /></IconButton>
          <IconButton label="Close Luka" onClick={controls.onClose}><X size={18} strokeWidth={1.5} /></IconButton>
        </div>
      )}
      <span ref={endRef} className="la-hdr-end" aria-hidden="true" />
    </div>
  );
}

/** A short status in the header. Its text folds away on narrow widths; the tooltip keeps it. */
export const LukaHeaderStatus = forwardRef<HTMLSpanElement, { icon: ReactNode; children: string }>(({ icon, children }, ref) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <span ref={ref} className="la-hdr-status" role="status" aria-label={children} tabIndex={0}>{icon}<span>{children}</span></span>
    </TooltipTrigger>
    <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{children}</p></TooltipContent>
  </Tooltip>
));
LukaHeaderStatus.displayName = "LukaHeaderStatus";
