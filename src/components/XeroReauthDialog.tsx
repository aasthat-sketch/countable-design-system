import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface XeroReauthDialogProps {
  open: boolean;
  /** Called with false by "Remind me later", the close button, Escape and a click outside. */
  onOpenChange: (open: boolean) => void;
  clientName: string;
  /** Called after the dialog closes, to start the Xero approval. */
  onUpdate: () => void;
}

export function XeroReauthDialog({ open, onOpenChange, clientName, onUpdate }: XeroReauthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Lighter overlay than the default, so the trial balance stays readable behind the dialog */}
      <DialogContent
        overlayClassName="bg-gray-500/60"
        className="flex max-w-[480px] flex-col gap-0 rounded-[10px] px-7 pb-7 pt-8 text-center focus:outline-none sm:rounded-[10px]"
        // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
        onOpenAutoFocus={e => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <span className="mx-auto mb-5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <DialogTitle className="text-lg font-semibold leading-7 tracking-normal">Update your Xero permissions</DialogTitle>
        {/* 1.6 line height: leading-relaxed is 1.625 */}
        <DialogDescription className="mx-auto mt-2 max-w-[380px] leading-[1.6]">
          To pull the general ledger for <span className="font-semibold text-foreground">{clientName}</span>, Countable needs a few more
          permissions from Xero. Your trial balance and adjusting entries won't change.
        </DialogDescription>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-10" onClick={() => onOpenChange(false)}>Remind me later</Button>
          <Button
            className="h-10 bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 focus-visible:bg-primary"
            onClick={() => {
              onOpenChange(false);
              onUpdate();
            }}
          >
            Update permissions
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
