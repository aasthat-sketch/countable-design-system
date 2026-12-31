import { readJsonFromLocalStorage, removeLocalStorageKey, writeJsonToLocalStorage } from "@/lib/safeJson";
import { XERO_RESET_REQUESTED } from "@/lib/xeroPermissions";

/**
 * Threads holding the "action required" message. Luka starts over on every page, and these send the user to another
 * page to reauthorize, so they are saved to be there when the user comes back.
 */
export interface SavedXeroThread {
  id: string;
  name: string;
  eng: string;
  pinned: boolean;
  createdAt: string;
  lastActivityAt: string;
  messages: { role: string }[];
}

const STORAGE_KEY = "luka-xero-threads";

// Demo: ?xero-reset starts over
if (XERO_RESET_REQUESTED) removeLocalStorageKey(STORAGE_KEY);

const isSaved = (t: Partial<SavedXeroThread> | null): t is SavedXeroThread =>
  !!t && [t.id, t.name, t.eng, t.createdAt, t.lastActivityAt].every(v => typeof v === "string") && Array.isArray(t.messages);

export function loadXeroThreads(): SavedXeroThread[] {
  const stored = readJsonFromLocalStorage<unknown>(STORAGE_KEY, []);
  return Array.isArray(stored) ? stored.filter(isSaved) : [];
}

export const saveXeroThreads = (threads: SavedXeroThread[]) => writeJsonToLocalStorage(STORAGE_KEY, threads);
