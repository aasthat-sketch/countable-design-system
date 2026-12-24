import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { openAccountingIntegration } from "@/lib/accountingIntegration";
import { XERO_PERMISSIONS_EVENT, getXeroConnectionState } from "@/lib/xeroPermissions";

const POPUP_CHECK_MS = 300;

interface XeroReauthDialogProps {
  open: boolean;
  clientName: string;
  /** Completed and Archived engagements can be viewed without reauthorizing. */
  engagementStatus: string;
  /** The client's connection was reauthorized, in the popup or in another tab. The parent closes the dialog. */
  onReauthorized: () => void;
  onCancel: () => void;
  onSkip: () => void;
}

/** Asks the user to reauthorize a client's outdated Xero connection. */
export function XeroReauthDialog({ open, clientName, engagementStatus, onReauthorized, onCancel, onSkip }: XeroReauthDialogProps) {
  const [popup, setPopup] = useState<Window | null>(null);
  const [notCompleted, setNotCompleted] = useState(false);
  const finished = useRef(false);

  const canSkip = engagementStatus === "Completed" || engagementStatus === "Archived";
  const dismiss = canSkip ? onSkip : onCancel;

  useEffect(() => {
    if (!open) return;
    finished.current = false;
    setPopup(null);
    setNotCompleted(false);
  }, [open, clientName]);

  useEffect(() => {
    if (!open) return;
    const finishIfApproved = () => {
      if (finished.current || getXeroConnectionState(clientName) !== "connected") return;
      finished.current = true;
      onReauthorized();
    };
    window.addEventListener(XERO_PERMISSIONS_EVENT, finishIfApproved);
    // A popup can't tell us it was closed, so check on it
    const timer = popup && window.setInterval(() => {
      if (!popup.closed) return;
      finishIfApproved();
      setPopup(null);
      if (!finished.current) setNotCompleted(true);
    }, POPUP_CHECK_MS);
    return () => {
      window.removeEventListener(XERO_PERMISSIONS_EVENT, finishIfApproved);
      if (timer) window.clearInterval(timer);
    };
  }, [open, clientName, popup, onReauthorized]);

  const reauthorize = () => {
    setNotCompleted(false);
    setPopup(openAccountingIntegration(clientName, { reauth: true }));
  };

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) dismiss(); }}>
      <DialogContent
        overlayClassName="bg-gray-500/60"
        className="flex flex-col items-center gap-0 rounded-[10px] px-8 pb-8 pt-10 text-center focus:outline-none sm:max-w-[480px] sm:rounded-[10px]"
        // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
        onOpenAutoFocus={e => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
        // As in Verify Entity, a click outside doesn't answer the question
        onInteractOutside={e => e.preventDefault()}
      >
        <span className="mb-6 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <DialogTitle className="mb-3 text-lg font-semibold leading-7 tracking-normal">Reauthorize your Xero connection</DialogTitle>
        {/* 0.875rem rather than text-sm, which index.css forces to 1rem */}
        <DialogDescription className="text-[0.875rem] leading-6">
          Permissions in Xero have changed. To keep the connection for{" "}
          <span className="font-semibold text-foreground">{clientName}</span> active and continue pulling data, Countable needs you to
          reauthorize it.
        </DialogDescription>
        <p className="mt-2 text-balance text-xs text-muted-foreground/80">Someone with access to this client's Xero organisation needs to do this.</p>
        <div className="mt-8 w-full">
          <div role="status">
            {notCompleted && (
              <p className="mb-3 text-xs text-amber-700 dark:text-amber-400">Reauthorization wasn't completed. Try again when you're ready.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={dismiss}>{canSkip ? "Skip and view" : "Cancel"}</Button>
            <Button onClick={reauthorize}>Reauthorize</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
