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
const NEW_LABEL: Record<LukaMode, string> = { threads: "New thread", workspace: "New workspace" };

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

interface LukaPanelTopProps extends ModeProps {
  /** "rail" = the open panel; "fly" = the collapsed rail opened over the page; "strip" = the collapsed rail */
  where: "rail" | "fly" | "strip";
  onNew: () => void;
  searchKey: string;
  /** Threads opens the search dialog; the collapsed rail also uses it for Workspaces, to open the panel on its search field */
  onSearch: (opener: HTMLElement) => void;
  /** Workspaces filters its list in place */
  filter?: { value: string; onChange: (value: string) => void; inputRef: Ref<HTMLInputElement> };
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
            <button type="button" className="la-fly-row la-strip-only" aria-label="Search" aria-keyshortcuts={filter ? undefined : "Meta+K Control+K"} onClick={(e) => onSearch(e.currentTarget)}>
              <span className="la-fly-ico"><Search size={18} strokeWidth={1.5} /></span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>Search{!filter && <> <span className="la-tip-kbd">{searchKey}</span></>}</p></TooltipContent>
        </Tooltip>
      </>
    );
  }

  return (
    <div className={cn("la-ptop", where === "rail" ? "la-rail-top" : "is-fly")}>
      <div className="la-ptop-row">
        {switchOverride ?? <ModeSwitch mode={mode} onMode={onMode} />}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="default" size="sm" className="la-new-c la-new-i" aria-label={newLabel} onClick={onNew}>
              <Plus strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="end" sideOffset={6} className="la-tooltip"><p>{newLabel}</p></TooltipContent>
        </Tooltip>
      </div>
      {filter ? (
        <label className="la-search la-ws-search">
          <Search size={16} strokeWidth={1.5} aria-hidden="true" />
          <input ref={filter.inputRef} type="text" aria-label="Search workspaces" placeholder="Search" value={filter.value} onChange={(e) => filter.onChange(e.target.value)} />
        </label>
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
