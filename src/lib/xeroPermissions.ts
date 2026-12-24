import { getClientSourceIntegration, isClientSourceBroken } from "@/lib/clientSource";
import { DEMO_USER_INITIALS } from "@/lib/demoUser";
import { readJsonFromLocalStorage, removeLocalStorageKey, writeJsonToLocalStorage } from "@/lib/safeJson";

/**
 * Pulling the General Ledger needs 3 extra Xero permissions. Connections made before
 * that release are "outdated": they still work, but can't pull the GL until the user
 * re-approves. Re-authorizing keeps the same connection id, so engagements aren't affected.
 */

const STORAGE_KEY = "xero-permissions-updated";
/** Users who marked the dashboard notice as done. */
const NOTICE_DONE_KEY = "xero-reauth-notice-done";
const RESET_PARAM = "xero-reset";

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

/** Demo reset: ?xero-reset clears the list and the dashboard notice's "done" once per page load, so later approvals stick. */
function resetIfRequested() {
  if (resetDone || !new URLSearchParams(window.location.search).has(RESET_PARAM)) return;
  resetDone = true;
  removeLocalStorageKey(STORAGE_KEY);
  removeLocalStorageKey(NOTICE_DONE_KEY);
}

// Also run on load, before a route redirect can drop the query string.
resetIfRequested();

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

/** Record that these clients approved the new permissions just now, and notify listeners. */
export function markXeroPermissionsUpdated(...clientNames: string[]) {
  const names = clientNames.map(normalize).filter(Boolean);
  if (names.length === 0) return;
  const updatedAt = new Date().toISOString();
  writeJsonToLocalStorage(STORAGE_KEY, { ...readUpdatedClients(), ...Object.fromEntries(names.map(name => [name, updatedAt])) });
  window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
}

function readNoticeDoneUsers(): string[] {
  const stored = readJsonFromLocalStorage<unknown>(NOTICE_DONE_KEY, []);
  return Array.isArray(stored) ? stored.filter((user): user is string => typeof user === "string") : [];
}

/** True when the signed-in user marked the dashboard notice as done. */
export const isXeroNoticeDone = () => readNoticeDoneUsers().includes(DEMO_USER_INITIALS);

/** Hide the dashboard notice for good, for the signed-in user only. */
export function markXeroNoticeDone() {
  if (!isXeroNoticeDone()) writeJsonToLocalStorage(NOTICE_DONE_KEY, [...readNoticeDoneUsers(), DEMO_USER_INITIALS]);
}

// Another window (e.g. the connection popup) changed the list: tell this window's listeners too.
window.addEventListener("storage", e => {
  if (e.key === STORAGE_KEY || e.key === null) window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
});

// The popup can also say so directly; the approval itself is read from localStorage.
window.addEventListener("message", e => {
  if (e.origin !== window.location.origin) return;
  if (e.data === STORAGE_KEY || e.data?.type === STORAGE_KEY) window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
});
