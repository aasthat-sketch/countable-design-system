import { getClientSourceIntegration, isClientSourceBroken } from "@/lib/clientSource";
import { readJsonFromLocalStorage, removeLocalStorageKey, writeJsonToLocalStorage } from "@/lib/safeJson";

/**
 * Pulling the General Ledger needs 3 extra Xero permissions. Connections made before
 * that release are "outdated": they still work, but can't pull the GL until the user
 * re-approves. Re-authorizing keeps the same connection id, so engagements aren't affected.
 */

const STORAGE_KEY = "xero-permissions-updated";
const RESET_PARAM = "xero-reset";

/** Fired on window whenever a client's Xero permissions are updated. */
export const XERO_PERMISSIONS_EVENT = "xero-permissions-changed";

/** What Xero's consent page says Countable can access. */
export const XERO_PERMISSION_GROUPS = [
  { heading: "View and manage your:", permissions: ["Attachments", "Business transactions", "Organisation settings"] },
  { heading: "View your:", permissions: ["General ledger", "Contacts", "Reports"] },
];

const normalize = (name: string) => (name || "").trim().toLowerCase();

let resetDone = false;

/** Demo reset: ?xero-reset clears the list once per page load, so later approvals stick. */
function resetIfRequested() {
  if (resetDone || !new URLSearchParams(window.location.search).has(RESET_PARAM)) return;
  resetDone = true;
  removeLocalStorageKey(STORAGE_KEY);
}

// Also run on load, before a route redirect can drop the query string.
resetIfRequested();

function readUpdatedClients(): string[] {
  resetIfRequested();
  const stored = readJsonFromLocalStorage<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(stored)) return [];
  return stored.filter((n): n is string => typeof n === "string").map(normalize).filter(Boolean);
}

/** True when the client is connected to Xero but hasn't approved the new permissions yet. */
export function isXeroConnectionOutdated(clientName: string): boolean {
  // A broken connection has to be authorized again anyway, which grants the new permissions too
  if (getClientSourceIntegration(clientName) !== "xero" || isClientSourceBroken(clientName)) return false;
  const given = normalize(clientName);
  // Partial match: Trial Balance uses "Harbor Freight Logistics LLC", clientsData "Harbor Freight Logistics".
  return !readUpdatedClients().some(name => name.includes(given) || given.includes(name));
}

/** Record that these clients approved the new permissions, and notify listeners. */
export function markXeroPermissionsUpdated(...clientNames: string[]) {
  const names = clientNames.map(normalize).filter(Boolean);
  if (names.length === 0) return;
  writeJsonToLocalStorage(STORAGE_KEY, Array.from(new Set([...readUpdatedClients(), ...names])));
  window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
}

// Another window (e.g. the connection popup) changed the list: tell this window's listeners too.
window.addEventListener("storage", e => {
  if (e.key === STORAGE_KEY || e.key === null) window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
});
