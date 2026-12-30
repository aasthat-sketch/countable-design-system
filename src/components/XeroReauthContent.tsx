import { useEffect, useRef, useState, type ElementType } from "react";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { openAccountingIntegration } from "@/lib/accountingIntegration";
import { XERO_PERMISSIONS_EVENT, getXeroConnectionState } from "@/lib/xeroPermissions";

const POPUP_CHECK_MS = 300;

interface XeroReauthContentProps {
  clientName: string;
  /** The client's connection was reauthorized, in the popup or in another tab. The parent takes this away. */
  onReauthorized?: () => void;
  /** Inside a Radix dialog: its title and description parts, which bring their own ids. */
  Title?: ElementType;
  Description?: ElementType;
}

/** Asks to reauthorize a client's outdated Xero connection. Goes in a dialog; Luka only tells the user what to do (LukaXeroActionRequired). */
export function XeroReauthContent({
  clientName, onReauthorized, Title = "h2", Description = "p",
}: XeroReauthContentProps) {
  const [popup, setPopup] = useState<Window | null>(null);
  const [notCompleted, setNotCompleted] = useState(false);
  const finished = useRef(false);

  // In a ref, so a parent that renders often doesn't keep restarting the popup check
  const onReauthorizedRef = useRef(onReauthorized);
  useEffect(() => { onReauthorizedRef.current = onReauthorized; });

  useEffect(() => {
    finished.current = false;
    setPopup(null);
    setNotCompleted(false);
  }, [clientName]);

  useEffect(() => {
    const finishIfApproved = () => {
      if (finished.current || getXeroConnectionState(clientName) !== "connected") return;
      finished.current = true;
      // One id, so it can't show twice
      toast.success("Xero connection reauthorized", { id: "xero-reauthorized" });
      onReauthorizedRef.current?.();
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
  }, [clientName, popup]);

  const reauthorize = () => {
    setNotCompleted(false);
    setPopup(openAccountingIntegration(clientName, { reauth: true }));
  };

  return (
    <div className="flex flex-col text-left">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
          <TriangleAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <Badge variant="warning">Action required</Badge>
      </div>
      <Title className="mt-4 text-[18px] font-semibold leading-7 tracking-normal text-foreground">Reauthorize your Xero connection</Title>
      {/* Exact sizes rather than text-sm, which index.css forces to 1rem */}
      <Description className="mt-4 text-[15px] font-normal leading-6 text-[#101828] dark:text-foreground">
        Xero permissions have changed. Click Reauthorize to update them.
      </Description>
      <div className="mt-6">
        <div role="status">
          {notCompleted && (
            <p className="mb-3 text-[13px] text-amber-700 dark:text-amber-400">Reauthorization wasn't completed. Try again when you're ready.</p>
          )}
        </div>
        <div className="flex justify-end">
          <Button type="button" onClick={reauthorize}>Reauthorize</Button>
        </div>
      </div>
    </div>
  );
}
