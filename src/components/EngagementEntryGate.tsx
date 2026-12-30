import { useEffect, useMemo, useState } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { XeroReauthDialog } from "@/components/XeroReauthDialog";
import { EngagementXeroReauthContext, useEngagementXeroReauth, type EngagementXeroReauth } from "@/hooks/useEngagementEntry";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { findEngagement } from "@/lib/engagementClient";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import { useEngagements } from "@/store/EngagementsContext";

/** The engagement shows its own loading state for half a second; the modal comes up after it. */
const PAGE_LOAD_MS = 600;

/** Finished engagements can be read without live data, so there the user may continue without reauthorizing. */
const DISMISSIBLE_STATUSES = ["Completed", "Archived"];

/**
 * Knows whether the open engagement's client has to reauthorize Xero.
 * Asked on every entry: a dismissal lasts until the user leaves the engagement, whichever of its pages they visit.
 */
export function EngagementEntryGate({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { engagements } = useEngagements();
  useSourceConnectionUpdates();

  const engagementId = matchPath("/engagements/:engagementId/*", pathname)?.params.engagementId;
  const [visit, setVisit] = useState({ engagementId, dismissed: false, loaded: false });
  // During render, so the engagement is never shown unlocked first
  if (visit.engagementId !== engagementId) setVisit({ engagementId, dismissed: false, loaded: false });

  useEffect(() => {
    if (!engagementId) return;
    const timer = window.setTimeout(() => setVisit(v => ({ ...v, loaded: true })), PAGE_LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [engagementId]);

  const engagement = findEngagement(engagementId, engagements);
  const clientName = engagement && !visit.dismissed && getXeroConnectionState(engagement.client) === "outdated" ? engagement.client : null;
  const dismissible = !!engagement && DISMISSIBLE_STATUSES.includes(engagement.status);

  const reauth = useMemo<EngagementXeroReauth | null>(
    () => clientName ? {
      clientName,
      visible: visit.loaded,
      dismiss: dismissible ? () => setVisit(v => ({ ...v, dismissed: true })) : undefined,
    } : null,
    [clientName, visit.loaded, dismissible],
  );

  return <EngagementXeroReauthContext.Provider value={reauth}>{children}</EngagementXeroReauthContext.Provider>;
}

/**
 * A page's content area, locked while the engagement has to be reauthorized. What is outside it, such as the
 * left rail and the header, keeps working. The parent has to be positioned: the modal covers all of it.
 */
export function EngagementContentGate({ children }: { children: React.ReactNode }) {
  const reauth = useEngagementXeroReauth();
  return (
    <>
      {/* Always there, so locking and unlocking doesn't remount the page */}
      <div className="contents" {...(reauth ? { inert: "" } : {})}>{children}</div>
      {reauth?.visible && <XeroReauthDialog clientName={reauth.clientName} onDismiss={reauth.dismiss} />}
    </>
  );
}
