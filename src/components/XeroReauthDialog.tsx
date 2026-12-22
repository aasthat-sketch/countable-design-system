import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { accountingProviders } from "@/lib/accountingProviders";
import { ShieldCheck } from "lucide-react";

interface XeroReauthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName: string;
  /** Called after the dialog closes, to start the Xero approval. */
  onUpdate: () => void;
}

export function XeroReauthDialog({ open, onOpenChange, clientName, onUpdate }: XeroReauthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] rounded-[10px] sm:rounded-[10px] p-0">
        <div className="flex flex-col gap-4 p-6">
          <DialogHeader className="space-y-0 gap-3 text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-background">
              <img src={accountingProviders.xero.logo} alt="" className="h-6 w-6 object-contain" />
            </div>
            <DialogTitle className="text-lg font-semibold">Update your Xero permissions</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Countable now needs a few more permissions from Xero to pull the general ledger for{" "}
              <span className="font-semibold text-foreground">{clientName}</span>. Reconnect to approve them.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-2 rounded-[10px] border border-connection-success/25 bg-connection-success-surface p-3 text-sm text-connection-success">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>Your trial balance, mappings and adjusting entries stay as they are.</p>
          </div>

          <DialogFooter className="flex-row justify-end gap-2 pt-2 sm:space-x-0">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Remind me later
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onUpdate();
              }}
            >
              Update permissions
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
