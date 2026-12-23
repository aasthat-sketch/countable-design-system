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
        className="flex flex-col items-center gap-0 rounded-[10px] p-0 focus:outline-none sm:max-w-[480px] sm:rounded-[10px]"
        // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
        onOpenAutoFocus={e => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <div className="flex w-full flex-col items-center px-8 pb-8 pt-10 text-center">
          <span className="mb-6 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <DialogTitle className="mb-3 text-lg font-semibold leading-7 tracking-normal">Update your Xero permissions</DialogTitle>
          {/* 0.875rem rather than text-sm, which index.css forces to 1rem; /80 because muted-foreground is nearly as dark as foreground */}
          <DialogDescription className="mb-8 max-w-[360px] text-[0.875rem] leading-6 text-muted-foreground/80">
            To pull the general ledger for <span className="font-semibold text-foreground">{clientName}</span>, Countable needs a few more
            permissions from Xero. Your trial balance and adjusting entries won't change.
          </DialogDescription>
          <div className="grid w-full grid-cols-2 gap-3">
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
