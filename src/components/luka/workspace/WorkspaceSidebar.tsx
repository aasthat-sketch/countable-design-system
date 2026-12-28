import { Building2, MessagesSquare, MoreVertical, Pin, PinOff, Trash2 } from "lucide-react";
import { LukaMenu, LukaMenuContent, LukaMenuItem, LukaMenuTrigger } from "@/components/luka/LukaMenu";
import { cn } from "@/lib/utils";
import type { WorkspaceEngagement } from "./useWorkspaces";

/* The workspace list in Luka's left panel. The panel itself (width, resize, collapse, hover-open, footer) is in
   AskLukaOverlay and its top is LukaPanelTop, both shared with Threads. */

interface WorkspacePanelListProps {
  pinned: WorkspaceEngagement[];
  recents: WorkspaceEngagement[];
  /** Engagement ID of the open workspace */
  activeCode?: string;
  search: string;
  onOpen: (workspace: WorkspaceEngagement) => void;
  onTogglePin: (code: string) => void;
  /** Asks before deleting; `row` takes focus back if the user cancels */
  onDelete: (workspace: WorkspaceEngagement, row: HTMLElement | null) => void;
}

/** Pinned and Recents, filtered by the search text. */
export function WorkspacePanelList({ pinned, recents, activeCode, search, onOpen, onTogglePin, onDelete }: WorkspacePanelListProps) {
  const term = search.trim().toLowerCase();
  const matches = (w: WorkspaceEngagement) => `${w.name} ${w.code}`.toLowerCase().includes(term);

  const renderRow = (w: WorkspaceEngagement, isPinned: boolean) => {
    const isActive = w.code === activeCode;
    return (
      <li key={w.code} className={cn("luka-thread-item la-ws-row", isActive && "is-active")}>
        <button type="button" className="la-ws-open" aria-current={isActive || undefined} data-ws={w.code} onClick={() => onOpen(w)}>
          <span className="la-ws-name">{w.name}</span>
          <span className="la-ws-code">{w.code}</span>
        </button>
        <span className="la-acts">
          <LukaMenu>
            <LukaMenuTrigger asChild>
              <button type="button" className="la-act" aria-label={`Actions for ${w.code}`}>
                <MoreVertical size={16} strokeWidth={1.5} />
              </button>
            </LukaMenuTrigger>
            <LukaMenuContent align="end">
              <LukaMenuItem icon={isPinned ? <PinOff /> : <Pin />} title={isPinned ? "Unpin" : "Pin"} onSelect={() => onTogglePin(w.code)} />
              <LukaMenuItem icon={<Trash2 />} title="Delete" danger onSelect={() => onDelete(w, document.querySelector<HTMLElement>(`.la-ws-open[data-ws="${CSS.escape(w.code)}"]`))} />
            </LukaMenuContent>
          </LukaMenu>
        </span>
      </li>
    );
  };

  const renderSection = (sec: "pinned" | "recents", label: string, Icon: typeof Pin, items: WorkspaceEngagement[]) => (
    <section aria-label={label}>
      <h3 className={cn("la-sec", sec === "pinned" && "is-first")} data-sec={sec}>
        <Icon size={14} strokeWidth={1.5} aria-hidden="true" />{label}
      </h3>
      <ul>{items.filter(matches).map((w) => renderRow(w, sec === "pinned"))}</ul>
    </section>
  );

  return (
    <>
      {renderSection("pinned", "Pinned", MessagesSquare, pinned)}
      {renderSection("recents", "Recents", Building2, recents)}
      {term && ![...pinned, ...recents].some(matches) && <p className="la-empty-note" role="status">No workspaces match “{search.trim()}”</p>}
    </>
  );
}
