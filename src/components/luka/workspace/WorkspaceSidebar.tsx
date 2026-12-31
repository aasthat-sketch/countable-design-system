import { Building2, MessagesSquare, type LucideIcon } from "lucide-react";
import { RowActions } from "@/components/luka/RowActions";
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
        <button type="button" className="la-ws-open" aria-current={isActive || undefined} onClick={() => onOpen(w)}>
          <span className="la-ws-name">{w.name}</span>
          <span className="la-ws-code">{w.code}</span>
        </button>
        <RowActions isPinned={isPinned} onPinToggle={() => onTogglePin(w.code)} onDelete={(row) => onDelete(w, row?.querySelector<HTMLElement>(".la-ws-open") ?? null)} />
      </li>
    );
  };

  const renderSection = (sec: "pinned" | "recents", label: string, Icon: LucideIcon, items: WorkspaceEngagement[]) => (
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
