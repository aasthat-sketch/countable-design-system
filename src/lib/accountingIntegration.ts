import { toast } from "sonner";
import { loadClients } from "@/data/clientsData";

export const INTEGRATION_PATH = "/accounting-integration";
export const XERO_CONSENT_PATH = `${INTEGRATION_PATH}/xero-consent`;

const OTHER_ORG_PARAM = "xero-other-org";

// Demo switch: ?xero-other-org makes Xero return another organisation than the one last connected.
// Remembered until the next load, because moving between pages drops the query string.
let otherOrgRequested = false;

export function isOtherOrgRequested(): boolean {
  const params = new URLSearchParams(window.location.search);
  // ?different=true is the switch's earlier name
  if (params.has(OTHER_ORG_PARAM) || params.get("different") === "true") otherOrgRequested = true;
  return otherOrgRequested;
}
isOtherOrgRequested();

const normalize = (value: string) => value.trim().toLowerCase();

/** The popup's ?client= value is a client id. Engagements only know the client's name, so that is accepted too. */
export function findIntegrationClient(idOrName: string) {
  const clients = loadClients();
  const name = normalize(idOrName);
  return clients.find(c => c.id === idOrName)
    ?? clients.find(c => [c.entityName, c.legalEntityName].some(n => n && normalize(n) === name));
}

/** Open the platform's accounting-integration window, on Xero's consent page when re-authorizing. Returns null when the browser blocks it. */
export function openAccountingIntegration(idOrName: string, { reauth = false } = {}) {
  const params = new URLSearchParams({ client: findIntegrationClient(idOrName)?.id ?? idOrName });
  if (reauth) params.set("reauth", "true");
  if (isOtherOrgRequested()) params.set(OTHER_ORG_PARAM, "true");
  // BASE_URL ends in "/" and holds the GitHub Pages project path
  const path = (reauth ? XERO_CONSENT_PATH : INTEGRATION_PATH).slice(1);
  const popup = window.open(`${import.meta.env.BASE_URL}${path}?${params}`, "countable-integration", "width=1020,height=700");
  if (popup) popup.focus();
  else toast.error("Allow pop-ups for this site to manage the accounting connection");
  return popup;
}
