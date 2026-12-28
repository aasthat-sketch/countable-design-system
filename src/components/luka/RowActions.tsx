import { Pin, Trash2 } from "lucide-react";
import { LukaTip } from "@/components/luka/LukaTooltip";

interface RowActionsProps {
  isPinned: boolean;
  onPinToggle: () => void;
  /** `row` takes focus back if the user cancels */
  onDelete: (row: HTMLElement | null) => void;
}

/** Pin and Delete on a left-panel row, shared by Threads and Workspaces. Shown while the row (.luka-thread-item) is hovered or focused. */
export const RowActions = ({ isPinned, onPinToggle, onDelete }: RowActionsProps) => (
  <span className="la-acts">
    <LukaTip label={isPinned ? "Unpin" : "Pin"}>
      <button
        type="button"
        className="la-act"
        aria-label={isPinned ? "Unpin" : "Pin"}
        onClick={(e) => { e.stopPropagation(); onPinToggle(); }}
      >
        <Pin size={16} strokeWidth={1.5} />
      </button>
    </LukaTip>
    <LukaTip label="Delete">
      <button
        type="button"
        className="la-act is-delete"
        aria-label="Delete"
        onClick={(e) => { e.stopPropagation(); onDelete(e.currentTarget.closest<HTMLElement>(".luka-thread-item")); }}
      >
        <Trash2 size={16} strokeWidth={1.5} />
      </button>
    </LukaTip>
  </span>
);
