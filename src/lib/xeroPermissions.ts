import { getClientSourceIntegration, isClientSourceBroken } from "@/lib/clientSource";
import { readJsonFromLocalStorage, removeLocalStorageKey, writeJsonToLocalStorage } from "@/lib/safeJson";

/**
 * Pulling the General Ledger needs 3 extra Xero permissions. Connections made before
 * that release are "outdated": they still work, but can't pull the GL until the user
 * re-approves. Re-authorizing keeps the same connection id, so engagements aren't affected.
 */

const STORAGE_KEY = "xero-permissions-updated";
const RESET_PARAM = "xero-reset";
const LANDING_PARAM = "landing";

export type ReauthLanding = "consent" | "window";

/**
 * Where Trial Balance's "Update permissions" button lands in the integration popup:
 * "consent" = straight on Xero's consent screen, "window" = the connected view with the amber notice.
 * ?landing=consent or ?landing=window overrides it for demos; read it through getReauthLanding().
 */
export const REAUTH_LANDING: ReauthLanding = "consent";

/** none = not connected to Xero; outdated = connected without the new permissions; broken = has to be authorized again. */
export type XeroConnectionState = "none" | "connected" | "outdated" | "broken";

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

let landingOverride: ReauthLanding | null = null;

function readLandingParam() {
  const value = new URLSearchParams(window.location.search).get(LANDING_PARAM);
  if (value === "consent" || value === "window") landingOverride = value;
}

// Read on load and remembered until the next one, because moving between pages drops the query string.
readLandingParam();

/** REAUTH_LANDING, unless the URL asked for the other option. */
export function getReauthLanding(): ReauthLanding {
  readLandingParam();
  return landingOverride ?? REAUTH_LANDING;
}

/** Client name -> ISO time its permissions were updated ("" = updated before times were recorded). */
function readUpdatedClients(): Record<string, string> {
  resetIfRequested();
  const stored = readJsonFromLocalStorage<unknown>(STORAGE_KEY, {});
  if (!stored || typeof stored !== "object") return {};
  // Earlier versions stored a plain list of names
  const entries: [unknown, unknown][] = Array.isArray(stored) ? stored.map(name => [name, ""]) : Object.entries(stored);
  return Object.fromEntries(
    entries
      .filter((entry): entry is [string, string] => entry.every(v => typeof v === "string"))
      .map(([name, updatedAt]) => [normalize(name), updatedAt])
      .filter(([name]) => name),
  );
}

/** undefined = never updated. */
function findUpdatedAt(clientName: string): string | undefined {
  const given = normalize(clientName);
  if (!given) return undefined;
  const updated = readUpdatedClients();
  if (given in updated) return updated[given];
  // Partial match: Trial Balance uses "Harbor Freight Logistics LLC", clientsData "Harbor Freight Logistics".
  return Object.entries(updated).find(([name]) => name.includes(given) || given.includes(name))?.[1];
}

/** True when the client is connected to Xero but hasn't approved the new permissions yet. */
export function isXeroConnectionOutdated(clientName: string): boolean {
  // A broken connection has to be authorized again anyway, which grants the new permissions too
  if (getClientSourceIntegration(clientName) !== "xero" || isClientSourceBroken(clientName)) return false;
  return findUpdatedAt(clientName) === undefined;
}

/** The client's Xero connection as one value. Broken wins over outdated. */
export function getXeroConnectionState(clientName: string): XeroConnectionState {
  if (getClientSourceIntegration(clientName) !== "xero") return "none";
  if (isClientSourceBroken(clientName)) return "broken";
  return isXeroConnectionOutdated(clientName) ? "outdated" : "connected";
}

/** ISO time the client's Xero permissions were last updated; null when they weren't, or the time wasn't recorded. */
export const getXeroPermissionsUpdatedAt = (clientName: string): string | null => findUpdatedAt(clientName) || null;

/** Record that these clients approved the new permissions just now, and notify listeners. */
export function markXeroPermissionsUpdated(...clientNames: string[]) {
  const names = clientNames.map(normalize).filter(Boolean);
  if (names.length === 0) return;
  const updatedAt = new Date().toISOString();
  writeJsonToLocalStorage(STORAGE_KEY, { ...readUpdatedClients(), ...Object.fromEntries(names.map(name => [name, updatedAt])) });
  window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
}

// Another window (e.g. the connection popup) changed the list: tell this window's listeners too.
window.addEventListener("storage", e => {
  if (e.key === STORAGE_KEY || e.key === null) window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
});
