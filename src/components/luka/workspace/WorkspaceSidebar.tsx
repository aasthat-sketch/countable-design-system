import { useState } from "react";
import { AlertTriangle, Building2, CirclePlus, MessagesSquare, MoreVertical, Pin, PinOff, Search, Settings, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { pageBannerVariants } from "@/components/ui/page-banner-variants";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { cn } from "@/lib/utils";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import type { WorkspaceEngagement } from "./useWorkspaces";

const XERO_FLAG = "Xero needs reauthorization";

interface WorkspaceSidebarProps {
  pinned: WorkspaceEngagement[];
  recents: WorkspaceEngagement[];
  /** Engagement ID of the open workspace */
  activeCode?: string;
  onOpen: (workspace: WorkspaceEngagement) => void;
  onNewWorkspace: () => void;
  onTogglePin: (code: string) => void;
  onDelete: (code: string) => void;
  onSettings: () => void;
}

/** Luka's left panel in Workspaces. */
export function WorkspaceSidebar({ pinned, recents, activeCode, onOpen, onNewWorkspace, onTogglePin, onDelete, onSettings }: WorkspaceSidebarProps) {
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<WorkspaceEngagement | null>(null);
  useSourceConnectionUpdates();

  const term = search.trim().toLowerCase();
  const matches = (w: WorkspaceEngagement) => `${w.name} ${w.code}`.toLowerCase().includes(term);

  const renderRow = (w: WorkspaceEngagement, isPinned: boolean) => {
    const isActive = w.code === activeCode;
    const blocked = getXeroConnectionState(w.name) === "outdated";
    return (
      <li key={w.code} className="group relative">
        <button
          type="button"
          aria-current={isActive || undefined}
          onClick={() => onOpen(w)}
          className={cn(
            "flex h-[57px] w-full flex-col justify-center rounded-[10px] pl-4 pr-10 text-left text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            isActive ? "bg-primary/[0.08]" : "hover:bg-muted",
          )}
        >
          <span className="w-full truncate text-[16px] leading-5">{w.name}</span>
          <span className={cn("flex w-full items-center gap-1.5 leading-5", isPinned ? "text-[16px]" : "text-[13px]")}>
            <span className="truncate">{w.code}</span>
            {blocked && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex shrink-0" role="img" aria-label={XERO_FLAG}>
                    <AlertTriangle className={cn("h-3.5 w-3.5", pageBannerVariants.warning.iconClass)} aria-hidden="true" />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{XERO_FLAG}</p></TooltipContent>
              </Tooltip>
            )}
          </span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${w.code}`}
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-primary/10 focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => onTogglePin(w.code)}>
              {isPinned ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}
              {isPinned ? "Unpin" : "Pin"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDeleting(w)} className="text-destructive focus:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </li>
    );
  };

  const renderSection = (label: string, Icon: typeof Pin, items: WorkspaceEngagement[], isPinned: boolean) => (
    <section aria-label={label}>
      <h3 className="flex h-10 items-center gap-2 border-b border-border px-4 text-[14px] font-normal uppercase leading-5 text-foreground">
        <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />{label}
      </h3>
      <ul className="px-2.5 py-1">{items.filter(matches).map(w => renderRow(w, isPinned))}</ul>
    </section>
  );

  return (
    <aside className="z-10 flex w-[360px] shrink-0 flex-col overflow-hidden rounded-l-2xl border-r border-border bg-white" aria-label="Workspaces">
      <div className="space-y-3 px-4 pb-3 pt-4">
        <label className="flex h-9 items-center gap-3 rounded-[10px] border border-border px-3 focus-within:border-primary">
          <Search className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
          <input
            type="text"
            aria-label="Search workspaces"
            placeholder="Search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[16px] font-normal text-foreground outline-none placeholder:font-normal placeholder:text-foreground/60"
          />
        </label>
        <Button className="w-full justify-start px-2.5 text-[14px]" onClick={onNewWorkspace}>
          <CirclePlus aria-hidden="true" />New Workspace
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {renderSection("Pinned", MessagesSquare, pinned, true)}
        {renderSection("Recents", Building2, recents, false)}
        {term && ![...pinned, ...recents].some(matches) && <p className="px-6 py-3 text-[13px] text-muted-foreground">No workspaces match “{search.trim()}”</p>}
      </div>
      <div className="border-t border-border px-4 py-1">
        <button type="button" onClick={onSettings} className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-4 text-[16px] text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
          <Settings className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />Settings
        </button>
      </div>

      <AlertDialog open={!!deleting} onOpenChange={open => { if (!open) setDeleting(null); }}>
        <AlertDialogContent className="max-w-[400px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete workspace?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {deleting?.code} from your workspaces. The engagement itself isn't deleted, so you can add it again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (deleting) onDelete(deleting.code); }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  );
}
