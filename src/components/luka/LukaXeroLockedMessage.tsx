import { Button } from "@/components/ui/button";

/** Luka's reply when the engagement's client has to reauthorize Xero first (see getXeroConnectionState). */
export function LukaXeroLockedMessage({ clientName, onGoToEngagement }: { clientName: string; onGoToEngagement: () => void }) {
  return (
    <div className="la-reply la-msg" role="status">
      <div className="flex items-start gap-3">
        <div className="la-avatar la-avatar-luka mt-0.5" aria-hidden="true" />
        <div className="la-reply-card min-w-0 flex-1">
          <p>
            Xero needs to be reauthorized for {clientName} before I can work on this engagement. Open the engagement and click Reauthorize.
          </p>
          <Button type="button" onClick={onGoToEngagement}>Go to engagement</Button>
        </div>
      </div>
    </div>
  );
}
