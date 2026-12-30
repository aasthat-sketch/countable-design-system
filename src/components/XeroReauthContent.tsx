import { useEffect, useRef, useState, type ElementType } from "react";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";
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
    // Sizes and colours are the production confirmation dialog's
    <div className="flex flex-col items-center text-center text-foreground">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[hsl(42_99%_65%)] bg-[hsl(42_100%_98%)] text-[hsl(38_92%_50%)]">
        <TriangleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <Title className="mt-4 text-[18px] font-semibold leading-[1.3] tracking-normal">Reauthorize your Xero connection</Title>
      <Description className="mt-2 text-[16px] font-normal leading-[1.4]">
        Xero permissions have changed. Click Reauthorize to update them.
      </Description>
      <div className="mt-8 flex w-full flex-col items-center">
        <div role="status">
          {notCompleted && (
            <p className="mb-3 text-[13px] leading-[1.4] text-[hsl(28_97%_44%)]">Reauthorization wasn't completed. Try again when you're ready.</p>
          )}
        </div>
        {/* As wide as one of production's two buttons */}
        <Button type="button" className="w-[168px] rounded-[8px] text-[14px] font-medium" onClick={reauthorize}>Reauthorize</Button>
      </div>
    </div>
  );
}
