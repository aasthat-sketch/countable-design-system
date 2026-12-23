import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import xeroWordmark from "@/assets/xero-wordmark.svg";
import { findIntegrationClient, INTEGRATION_PATH, isOtherOrgRequested } from "@/lib/accountingIntegration";
import {
  connectClientSource,
  getClientSourceIntegration,
  getSourceEntityName,
  isClientSourceBroken,
  repairClientSource,
  setSourceVerification,
} from "@/lib/clientSource";
import { DEMO_USER_INITIALS } from "@/lib/demoUser";
import { XERO_PERMISSION_GROUPS, markXeroPermissionsUpdated } from "@/lib/xeroPermissions";

// Xero's sample organisation, which the demo's "other organisation" switch returns
const DEMO_ORG = "Demo Company (Global)";

const linkClasses = "text-[#0078C8] hover:underline";

/** Xero's own document icon, not part of Countable's icon set. */
const XeroConsentDocIcon = () => (
  <svg width="48" height="60" viewBox="0 0 48 60" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="block">
    {/* document with folded top-right corner */}
    <path d="M7 2.5h25L42.5 13v43.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-53a1 1 0 0 1 1-1z" />
    <path d="M32 2.5V13h10.5" />
    {/* pie chart: 3/4 pie plus one slice pulled out to the top-right */}
    <path d="M22 28v-8a8 8 0 1 0 8 8z" />
    <path d="M24.5 25.5v-8a8 8 0 0 1 8 8z" />
    {/* two text lines */}
    <path d="M14 43h20" />
    <path d="M14 48.5h14" />
  </svg>
);

/**
 * Stand-in for Xero's own consent page (authorize.xero.com). It is Xero's design, not Countable's,
 * so it uses Xero's fixed colors and stays light in dark mode.
 */
export default function XeroConsent() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const clientParam = params.get("client") ?? "";
  const client = findIntegrationClient(clientParam);
  const clientName = client?.entityName ?? clientParam;
  // Only an existing Xero connection can be re-authorized; anything else is a new connection
  const isBroken = isClientSourceBroken(clientName);
  const isReauth = params.get("reauth") === "true" && getClientSourceIntegration(clientName) === "xero" && !isBroken;
  const returnsOtherOrg = (isBroken || isReauth) && isOtherOrgRequested();

  useEffect(() => {
    const previous = document.title;
    document.title = "Xero | User Consent";
    return () => { document.title = previous; };
  }, []);

  const goTo = (extra: Record<string, string>) =>
    navigate(`${INTEGRATION_PATH}?${new URLSearchParams({ ...extra, client: clientParam })}`, { replace: true });

  // Opened from an engagement: that page stays open behind this window, so there is nothing to go back to here
  const isEngagementPopup = params.get("reauth") === "true" && Boolean(window.opener);

  const cancel = () => {
    if (isEngagementPopup) window.close();
    else goTo({});
  };

  const allowAccess = () => {
    const isRepair = isBroken && !returnsOtherOrg;
    const isUpdate = isReauth && !returnsOtherOrg;
    if (isRepair) {
      repairClientSource(clientName, { entityName: getSourceEntityName(clientName), initials: DEMO_USER_INITIALS, verifiedAt: new Date().toISOString() });
    } else if (!isUpdate) {
      const lastOrg = getSourceEntityName(clientName);
      const otherOrg = lastOrg === DEMO_ORG ? client?.legalEntityName ?? clientName : DEMO_ORG;
      connectClientSource(clientName, "xero", undefined, { replace: returnsOtherOrg });
      setSourceVerification(clientName, "pending", returnsOtherOrg ? otherOrg : undefined);
    }
    // New connections are made with the full permission set, so they are never outdated.
    // Updating the same organisation changes nothing else: same connection, same entity.
    // Clients and open engagements hear about it through the storage event, see xeroPermissions.ts.
    markXeroPermissionsUpdated(clientName, client?.legalEntityName ?? "");
    // A different organisation still has to be verified in the integration window
    if (isEngagementPopup && !returnsOtherOrg) window.close();
    else goTo(isRepair || isUpdate ? {} : { xero: "true" });
  };

  return (
    <main className="flex min-h-screen justify-center bg-white px-6 py-8 text-[#000A1E]">
      <div className="w-full max-w-[480px]">
        <img src={xeroWordmark} alt="Xero" className="mx-auto h-7" />
        <h1 className="mt-6 text-center text-[17px] font-normal leading-6 tracking-normal">
          <span className="font-bold">Countable.co</span> wants access to:
        </h1>
        <hr className="mt-5 border-[#CCCED2]" />
        <section className="py-5 text-[15px] leading-6">
          <h2 className="text-[15px] font-bold leading-6 tracking-normal">Organisation data</h2>
          <div className="mt-3 flex items-start gap-4 leading-5">
            <span className="shrink-0 text-[#5A6066]"><XeroConsentDocIcon /></span>
            <div className="space-y-1">
              <p className="-mb-1 font-bold">Countable</p>
              {XERO_PERMISSION_GROUPS.map(({ heading, permissions }) => (
                <div key={heading}>
                  <p>{heading}</p>
                  <ul className="list-disc pl-6">
                    {permissions.map(permission => <li key={permission}>{permission}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
        <hr className="border-[#CCCED2]" />
        <div className="mt-4 space-y-3 text-[13px] leading-5 text-[#59606D]">
          <p>
            By allowing access, you agree to the transfer of your data between Xero and this application in accordance with Xero's{" "}
            <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>Terms of use</a> and the application provider's{" "}
            <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>terms of use</a> and{" "}
            <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>privacy policy</a>.
          </p>
          <p>
            You can disconnect at any time by going to{" "}
            <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>Connected apps</a> in your Xero settings.
          </p>
        </div>
        <button
          type="button"
          onClick={allowAccess}
          className="mt-5 h-10 w-full rounded-[4px] bg-[#0078C8] text-[15px] font-bold text-white transition-colors hover:bg-[#006DB6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078C8] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          Allow access
        </button>
        <button
          type="button"
          onClick={cancel}
          className="mx-auto mt-3 block rounded-[4px] px-4 py-1.5 text-[15px] font-bold text-[#0078C8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078C8]"
        >
          Cancel
        </button>
      </div>
    </main>
  );
}
