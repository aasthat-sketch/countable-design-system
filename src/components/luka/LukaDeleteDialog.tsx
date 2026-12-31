import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface LukaDeleteDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onCancel: () => void;
  onDelete: () => void;
  /** Luka's own holder, so the dialog and its backdrop cover Luka only */
  container?: HTMLElement | null;
  /** Where focus goes once the dialog has closed */
  onReturnFocus: () => void;
}

/** Luka's delete confirmation, shared by Threads and Workspaces: focus starts on Cancel. */
export function LukaDeleteDialog({ open, title, children, onCancel, onDelete, container, onReturnFocus }: LukaDeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogPortal container={container ?? undefined}>
        <DialogOverlay className={cn("bg-black/40", container && "absolute")} />
        <DialogPrimitive.Content
          className={cn("la-del-dlg", container && "is-scoped")}
          onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).querySelector<HTMLButtonElement>("[data-del-cancel]")?.focus(); }}
          onCloseAutoFocus={(e) => { e.preventDefault(); onReturnFocus(); }}
        >
          <DialogPrimitive.Title className="la-del-title">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="la-del-body">{children}</DialogPrimitive.Description>
          <div className="la-del-acts">
            <Button type="button" variant="secondary" size="sm" data-del-cancel onClick={onCancel}>Cancel</Button>
            <Button type="button" variant="ghost" size="sm" className="la-del-btn" onClick={onDelete}>Delete</Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
