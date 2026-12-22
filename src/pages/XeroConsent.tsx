import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FileChartColumn } from "lucide-react";
import xeroWordmark from "@/assets/xero-wordmark.svg";
import { findIntegrationClient, INTEGRATION_PATH } from "@/lib/accountingIntegration";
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

const linkClasses = "text-[#0078C8] hover:underline";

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
  // Demo switch: ?different=true makes Xero return another organisation than the one last connected
  const returnsDifferentEntity = params.get("different") === "true";

  useEffect(() => {
    const previous = document.title;
    document.title = "Xero | Allow access";
    return () => { document.title = previous; };
  }, []);

  const goTo = (extra: Record<string, string>) =>
    navigate(`${INTEGRATION_PATH}?${new URLSearchParams({ ...extra, client: clientParam, ...(returnsDifferentEntity && isClientSourceBroken(clientName) && { different: "true" }) })}`, { replace: true });

  const allowAccess = () => {
    const isRepair = isBroken && !returnsDifferentEntity;
    if (isRepair) {
      repairClientSource(clientName, { entityName: getSourceEntityName(clientName), initials: DEMO_USER_INITIALS, verifiedAt: new Date().toISOString() });
    } else if (!isReauth) {
      connectClientSource(clientName, "xero");
      setSourceVerification(clientName, "pending", isBroken ? client?.legalEntityName : undefined);
    }
    // New connections are made with the full permission set, so they are never outdated.
    // Re-authorizing changes nothing else: same connection, same entity.
    markXeroPermissionsUpdated(clientName, client?.legalEntityName ?? "");
    if (isRepair) goTo({});
    else goTo(isReauth ? { updated: "true" } : { xero: "true" });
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
          <div className="mt-3 flex gap-4">
            <FileChartColumn className="h-6 w-6 shrink-0 text-[#59606D]" strokeWidth={1.5} aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-bold">Countable</p>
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
        {/* Wording to confirm against Xero's live page */}
        <p className="mt-4 text-[13px] leading-5 text-[#59606D]">
          By clicking Allow access, you agree to the transfer of your data between Xero and this application in accordance with Xero's{" "}
          <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>Terms of use</a> and the application provider's{" "}
          <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>terms of use</a> and{" "}
          <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>privacy policy</a>. You can disconnect at any time by going to{" "}
          <a href="#" className={linkClasses} onClick={e => e.preventDefault()}>Connected apps</a> in your Xero settings.
        </p>
        <button
          type="button"
          onClick={allowAccess}
          className="mt-5 h-10 w-full rounded-[4px] bg-[#0078C8] text-[15px] font-bold text-white transition-colors hover:bg-[#006DB6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078C8] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          Allow access
        </button>
        <button
          type="button"
          onClick={() => goTo({})}
          className="mx-auto mt-3 block rounded-[4px] px-4 py-1.5 text-[15px] font-bold text-[#0078C8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078C8]"
        >
          Cancel
        </button>
      </div>
    </main>
  );
}
