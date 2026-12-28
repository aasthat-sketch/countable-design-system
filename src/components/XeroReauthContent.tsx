import { useEffect, useRef, useState, type ElementType } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openAccountingIntegration } from "@/lib/accountingIntegration";
import { cn } from "@/lib/utils";
import { XERO_PERMISSIONS_EVENT, getXeroConnectionState } from "@/lib/xeroPermissions";

const POPUP_CHECK_MS = 300;

interface XeroReauthContentProps {
  clientName: string;
  /** The client's connection was reauthorized, in the popup or in another tab. The parent takes this away. */
  onReauthorized: () => void;
  /** Another way to go, such as "Back to engagements". Reauthorizing is required, so most places have none. */
  secondary?: { label: string; onClick: () => void };
  /** Ids for the parent's aria-labelledby and aria-describedby. */
  titleId?: string;
  descriptionId?: string;
  /** Inside a Radix dialog: its title and description parts, which bring their own ids. */
  Title?: ElementType;
  Description?: ElementType;
}

/** Asks to reauthorize a client's outdated Xero connection. Goes in a dialog, a dialog step or an inline card. */
export function XeroReauthContent({
  clientName, onReauthorized, secondary, titleId, descriptionId, Title = "h2", Description = "p",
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
      onReauthorizedRef.current();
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
    <div className="flex w-full flex-col items-center text-center">
      <span className="mb-6 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <Title {...(titleId && { id: titleId })} className="mb-3 text-lg font-semibold leading-7 tracking-normal">Reauthorize your Xero connection</Title>
      {/* 0.875rem rather than text-sm, which index.css forces to 1rem */}
      <Description {...(descriptionId && { id: descriptionId })} className="text-[0.875rem] leading-6 text-muted-foreground">
        Permissions in Xero have changed. To keep the connection for{" "}
        <span className="font-semibold text-foreground">{clientName}</span> active and continue pulling data, Countable needs you to
        reauthorize it.
      </Description>
      <p className="mt-2 text-balance text-xs text-muted-foreground/80">Someone with access to this client's Xero organisation needs to do this.</p>
      <div className="mt-8 w-full">
        <div role="status">
          {notCompleted && (
            <p className="mb-3 text-xs text-amber-700 dark:text-amber-400">Reauthorization wasn't completed. Try again when you're ready.</p>
          )}
        </div>
        <div className={cn("grid gap-3", secondary && "grid-cols-2")}>
          {secondary && <Button type="button" variant="outline" onClick={secondary.onClick}>{secondary.label}</Button>}
          <Button type="button" onClick={reauthorize}>Reauthorize</Button>
        </div>
      </div>
    </div>
  );
}
