import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageBanner } from "@/components/ui/page-banner";
import { loadClients } from "@/data/clientsData";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { SHOW_MULTI_OFFICE } from "@/lib/featureFlags";
import { closeXeroNotice, getXeroConnectionState, isXeroNoticeHidden, markXeroNoticeDone } from "@/lib/xeroPermissions";

/**
 * Dashboard announcement, shown while the firm has a client whose Xero connection is outdated.
 * × hides it for the session; "Mark as done" hides it for good, for this user.
 */
export function XeroReauthNotice({ region, className }: { region: "ca" | "us"; className?: string }) {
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
    <PageBanner
      variant="warning"
      role="status"
      title="Xero permissions have changed"
      description="You'll be asked to reauthorize Xero the next time you open each Xero engagement. It's a one-time step for each client."
      action={<Button variant="outline" size="sm" onClick={hide(markXeroNoticeDone)}>Mark as done</Button>}
      onDismiss={hide(closeXeroNotice)}
      className={className}
    />
  );
}
