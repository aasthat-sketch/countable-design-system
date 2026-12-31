import { getClientSourceIntegration, isClientSourceBroken, resetClientConnection } from "@/lib/clientSource";
import { DEMO_USER_INITIALS } from "@/lib/demoUser";
import {
  readJsonFromLocalStorage,
  removeLocalStorageKey,
  writeJsonToLocalStorage,
} from "@/lib/safeJson";

/**
 * Countable now needs 3 extra Xero permissions. Connections made before that release are
 * "outdated" until the user re-approves. Re-authorizing keeps the same connection id, so engagements aren't affected.
 */

const STORAGE_KEY = "xero-permissions-updated";
/** Users who marked the dashboard notice as done. */
const NOTICE_DONE_KEY = "xero-reauth-notice-done";
/** In sessionStorage: the user who ignored the dashboard notice in this session. */
const NOTICE_IGNORED_KEY = "xero-reauth-notice-ignored";
const RESET_PARAM = "xero-reset";
/** Demo clients ?xero-reset puts back: the first two are outdated, the last one is broken. */
const RESET_CLIENTS = ["CR tickets", "Shipping Line Inc.", "Xero Vizhen"];

/** none = not connected to Xero; outdated = connected without the new permissions; broken = has to be authorized again. */
export type XeroConnectionState = "none" | "connected" | "outdated" | "broken";

/** Fired on window whenever a client's Xero permissions are updated. */
export const XERO_PERMISSIONS_EVENT = "xero-permissions-changed";

/** What Xero's consent page says Countable can access. */
export const XERO_PERMISSION_GROUPS = [
  { heading: "View and manage your:", permissions: ["Attachments", "Business transactions", "Organisation settings"] },
  { heading: "View your:", permissions: ["Contacts", "Reports"] },
];

const normalize = (name: string) => (name || "").trim().toLowerCase();

/** The page was opened with ?xero-reset. Read on load, before a route redirect can drop the query string. */
export const XERO_RESET_REQUESTED = new URLSearchParams(window.location.search).has(RESET_PARAM);

let resetDone = false;
/** The dashboard notice was closed. Not stored, so it is back after a reload. */
let noticeClosed = false;

/** Same client under a shorter or longer name: "Harbor Freight Logistics LLC" is "Harbor Freight Logistics" in clientsData. */
const sameClient = (a: string, b: string) => a.includes(b) || b.includes(a);

/** Demo reset: ?xero-reset puts the demo clients and the dashboard notice back once per page load, so later approvals stick. Other clients keep theirs. */
function resetIfRequested() {
  if (resetDone || !XERO_RESET_REQUESTED) return;
  resetDone = true;
  RESET_CLIENTS.forEach(resetClientConnection);
  removeLocalStorageKey(NOTICE_DONE_KEY);
  sessionStorage.removeItem(NOTICE_IGNORED_KEY);
  const kept = Object.entries(readUpdatedClients()).filter(([name]) => !RESET_CLIENTS.some(client => sameClient(name, normalize(client))));
  writeJsonToLocalStorage(STORAGE_KEY, Object.fromEntries(kept));
}

// Also run on load, so whatever reads the connections first finds them reset.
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
  return Object.entries(updated).find(([name]) => sameClient(name, given))?.[1];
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

/** True when the signed-in user marked the dashboard notice as done, ignored it in this session, or closed it since the page loaded. */
export const isXeroNoticeHidden = () =>
  noticeClosed || readNoticeDoneUsers().includes(DEMO_USER_INITIALS) || sessionStorage.getItem(NOTICE_IGNORED_KEY) === DEMO_USER_INITIALS;

/** Hide the dashboard notice for good, for the signed-in user only. */
export function markXeroNoticeDone() {
  writeJsonToLocalStorage(NOTICE_DONE_KEY, [...new Set([...readNoticeDoneUsers(), DEMO_USER_INITIALS])]);
}

/** Hide the dashboard notice until the next visit (a new tab or browser session). */
export const ignoreXeroNotice = () => sessionStorage.setItem(NOTICE_IGNORED_KEY, DEMO_USER_INITIALS);

/** Hide the dashboard notice until the page is loaded again. */
export const closeXeroNotice = () => { noticeClosed = true; };

// Another window (e.g. the connection popup) changed the list: tell this window's listeners too.
window.addEventListener("storage", e => {
  if (e.key === STORAGE_KEY || e.key === null) window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
});

// The popup can also say so directly; the approval itself is read from localStorage.
window.addEventListener("message", e => {
  if (e.origin !== window.location.origin) return;
  if (e.data === STORAGE_KEY || e.data?.type === STORAGE_KEY) window.dispatchEvent(new Event(XERO_PERMISSIONS_EVENT));
});
