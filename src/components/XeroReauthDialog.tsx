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
        className="max-w-[500px] gap-5 rounded-[10px] p-6 text-center focus:outline-none sm:rounded-[10px]"
        // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
        onOpenAutoFocus={e => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <div className="flex flex-col items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <DialogTitle className="text-lg font-bold leading-6 tracking-normal">Update your Xero permissions</DialogTitle>
            <DialogDescription>
              To pull the general ledger for <span className="font-bold text-foreground">{clientName}</span>, Countable needs a few more
              permissions from Xero. Your trial balance and adjusting entries won't change.
            </DialogDescription>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Remind me later</Button>
          <Button
            className="bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 focus-visible:bg-primary"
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
