import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { XeroReauthContent } from "@/components/XeroReauthContent";

interface XeroReauthDialogProps {
  open: boolean;
  clientName: string;
  /** Completed and Archived engagements can be viewed without reauthorizing. */
  engagementStatus: string;
  /** The client's connection was reauthorized, in the popup or in another tab. The parent closes the dialog. */
  onReauthorized: () => void;
  /** Closed with × or Escape: the user stays where they were. */
  onClose: () => void;
  onSkip: () => void;
}

/**
 * Stops the user in front of an engagement until its Xero connection is reauthorized.
 * Only for the entry gate, where no other dialog is open. Elsewhere, put XeroReauthContent in what is already on screen.
 */
export function XeroReauthDialog({ open, clientName, engagementStatus, onReauthorized, onClose, onSkip }: XeroReauthDialogProps) {
  const canSkip = engagementStatus === "Completed" || engagementStatus === "Archived";

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) onClose(); }}>
      <DialogContent
        overlayClassName="bg-gray-500/60"
        className="rounded-[10px] px-8 pb-8 pt-10 focus:outline-none sm:max-w-[480px] sm:rounded-[10px]"
        // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
        onOpenAutoFocus={e => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
        // As in Verify Entity, a click outside doesn't answer the question
        onInteractOutside={e => e.preventDefault()}
      >
        <XeroReauthContent
          clientName={clientName}
          onReauthorized={onReauthorized}
          secondary={canSkip ? { label: "Skip and view", onClick: onSkip } : undefined}
          Title={DialogTitle}
          Description={DialogDescription}
        />
      </DialogContent>
    </Dialog>
  );
}
