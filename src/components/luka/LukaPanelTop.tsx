import type { ReactNode, Ref } from "react";
import { MessagesSquare, Plus, Search, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { cn } from "@/lib/utils";

export type LukaMode = "threads" | "workspace";

const MODES = [
  { id: "threads", label: "Threads", icon: MessagesSquare },
  { id: "workspace", label: "Workspaces", icon: Zap },
] as const;
const NEW_LABEL: Record<LukaMode, string> = { threads: "New thread", workspace: "New Workspace" };

interface ModeProps {
  mode: LukaMode;
  onMode: (mode: LukaMode) => void;
}

/** The icon switch: side by side in the open panel, stacked in the collapsed rail. */
function ModeSwitch({ mode, onMode, stacked }: ModeProps & { stacked?: boolean }) {
  return (
    <div className={cn("la-seg2 is-icons", stacked && "is-stacked la-strip-only")} role="tablist" aria-label="Luka mode" aria-orientation={stacked ? "vertical" : "horizontal"}>
      {MODES.map(({ id, label, icon: Icon }) => (
        <Tooltip key={id}>
          <TooltipTrigger asChild>
            <button type="button" role="tab" aria-selected={mode === id} aria-label={label} className={cn("la-seg2-btn", mode === id && "is-on")} onClick={() => onMode(id)}>
              <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent side={stacked ? "right" : "bottom"} align={stacked ? "center" : "start"} sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

interface PanelFilter {
  label: string;
  value: string;
  onChange: (value: string) => void;
  inputRef: Ref<HTMLInputElement>;
}

/** The search field that filters the panel's list in place. */
export const LukaPanelSearch = ({ label, value, onChange, inputRef }: PanelFilter) => (
  <label className="la-search la-ws-search">
    <Search size={16} strokeWidth={1.5} aria-hidden="true" />
    <input ref={inputRef} type="text" aria-label={label} placeholder="Search" value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
);

interface LukaPanelTopProps extends ModeProps {
  /** "rail" = the open panel; "strip" = the collapsed rail */
  where: "rail" | "strip";
  onNew: () => void;
  searchKey: string;
  /** The open panel: Threads opens the search dialog. The collapsed rail: opens the panel beside it on its search field */
  onSearch: (opener: HTMLElement) => void;
  /** Workspaces filters its list in place */
  filter?: PanelFilter;
  /** Review-only alternative to the icon switch */
  switchOverride?: ReactNode;
}

/** Top of Luka's left panel, the same in Threads and Workspaces: mode switch, new, search. */
export function LukaPanelTop({ where, mode, onMode, onNew, searchKey, onSearch, filter, switchOverride }: LukaPanelTopProps) {
  const newLabel = NEW_LABEL[mode];

  if (where === "strip") {
    return (
      <>
        <ModeSwitch mode={mode} onMode={onMode} stacked />
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="la-fly-row is-new la-strip-only" aria-label={newLabel} onClick={onNew}>
              <span className="la-fly-ico"><Plus size={18} strokeWidth={1.5} /></span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>{newLabel}</p></TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="la-fly-row la-strip-only" aria-label="Search" onClick={(e) => onSearch(e.currentTarget)}>
              <span className="la-fly-ico"><Search size={18} strokeWidth={1.5} /></span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>Search</p></TooltipContent>
        </Tooltip>
      </>
    );
  }

  return (
    <div className={"la-ptop la-rail-top"}>
      <div className="la-ptop-row">
        {switchOverride ?? <ModeSwitch mode={mode} onMode={onMode} />}
        {mode === "workspace" ? (
          <Button type="button" variant="default" size="sm" className="la-new-c" onClick={onNew}>
            <Plus strokeWidth={1.5} aria-hidden="true" />{newLabel}
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="default" size="sm" className="la-new-c la-new-i" aria-label={newLabel} onClick={onNew}>
                <Plus strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end" sideOffset={6} className="la-tooltip"><p>{newLabel}</p></TooltipContent>
          </Tooltip>
        )}
      </div>
      {filter ? (
        <LukaPanelSearch {...filter} />
      ) : (
        <button type="button" className="la-search-row" aria-label="Search" aria-keyshortcuts="Meta+K Control+K" onClick={(e) => onSearch(e.currentTarget)}>
          <Search size={18} strokeWidth={1.5} aria-hidden="true" />
          <span className="la-search-row-lbl">Search</span>
          <kbd className="la-kbd" aria-hidden="true">{searchKey}</kbd>
        </button>
      )}
    </div>
  );
}
