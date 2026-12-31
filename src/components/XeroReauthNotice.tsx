import { useState } from "react";
import { Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadClients } from "@/data/clientsData";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { SHOW_MULTI_OFFICE } from "@/lib/featureFlags";
import { closeXeroNotice, getXeroConnectionState, ignoreXeroNotice, isXeroNoticeHidden, markXeroNoticeDone } from "@/lib/xeroPermissions";

/**
 * Dashboard announcement, shown while the firm has a client whose Xero connection is outdated.
 * Done hides it for good, for this user; Ignore until the next session; × until the page is reloaded.
 */
export function XeroReauthNotice({ region }: { region: "ca" | "us" }) {
  useSourceConnectionUpdates();
  const [hidden, setHidden] = useState(isXeroNoticeHidden);
  if (hidden) return null;

  const hasOutdatedClient = loadClients()
    // Offices are region-based, as on the Clients page
    .filter(client => !SHOW_MULTI_OFFICE || client.clientCountry === region)
    .some(client => getXeroConnectionState(client.entityName) === "outdated");
  if (!hasOutdatedClient) return null;

  const hide = (remember: () => void) => () => {
    remember();
    setHidden(true);
  };

  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-[12px] border border-secondary-button-border bg-secondary-button-hover px-4 py-3 text-secondary-button-foreground"
    >
      <Info aria-hidden className="h-5 w-5 shrink-0 text-[#1C63A6] dark:text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold leading-snug">Mandatory action required</p>
        <p className="mt-0.5 text-[13px] font-normal leading-snug">Follow the prompts to reauthorize Xero connections for all Xero-connected files.</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="secondary" onClick={hide(ignoreXeroNotice)}>Ignore</Button>
        <Button onClick={hide(markXeroNoticeDone)}>Done</Button>
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={hide(closeXeroNotice)}>
          <X />
        </Button>
      </div>
    </div>
  );
}
