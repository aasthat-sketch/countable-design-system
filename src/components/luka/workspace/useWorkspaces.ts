import { useCallback, useEffect, useState } from "react";
import { loadClients } from "@/data/clientsData";
import { getClientSourceIntegration } from "@/lib/clientSource";
import { findEngagement } from "@/lib/engagementClient";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";
import { XERO_RESET_REQUESTED } from "@/lib/xeroPermissions";
import { loadEngagements } from "@/store/engagementsStore";

/** The engagement a workspace automates. */
export interface WorkspaceEngagement {
  name: string;
  code: string;
  source?: "quickbooks" | "xero";
}

/** One the "Add Engagement to Workspace" dialog lists. */
export interface WorkspaceOption extends WorkspaceEngagement {
  status: "New" | "In Progress";
}

interface WorkspaceLists {
  pinned: WorkspaceEngagement[];
  recents: WorkspaceEngagement[];
}

const STORAGE_KEY = "luka-workspaces";

// Demo data only: the workspaces listed before the user opens any
const DEMO_PINNED = ["AUD-NPM-Dec312025"];
const DEMO_RECENTS = [
  "AUD-US-Dec312024", "REV-HFL-Dec312024", "COM-QB-Dec312025", "COM-XV-Jun302025", "COM-CSV-Dec312024",
  "COM-CON-Dec312024", "COM-CHE-Dec252024", "AUD-PIN-Dec312025", "AUD-S41-Mar312025", "COM-GIG-Apr302026", "COM-OTH-Dec312024",
];

const toWorkspace = (code: string, name: string): WorkspaceEngagement => {
  const source = getClientSourceIntegration(name);
  return { code, name, source: source === "xero" || source === "quickbooks" ? source : undefined };
};

const fromCodes = (codes: string[]) => {
  const saved = loadEngagements();
  return codes.flatMap(code => {
    const found = findEngagement(code, saved);
    return found ? [toWorkspace(code, found.client)] : [];
  });
};

const isWorkspaceList = (value: unknown): value is WorkspaceEngagement[] =>
  Array.isArray(value) && value.every(w => typeof w?.name === "string" && typeof w?.code === "string");

function loadWorkspaces(): WorkspaceLists {
  const stored = readJsonFromLocalStorage<Partial<WorkspaceLists> | null>(STORAGE_KEY, null);
  if (stored && isWorkspaceList(stored.pinned) && isWorkspaceList(stored.recents)) return { pinned: stored.pinned, recents: stored.recents };
  return { pinned: fromCodes(DEMO_PINNED), recents: fromCodes(DEMO_RECENTS) };
}

/** When each workspace was told to reauthorize Xero, by code. Kept, as the user leaves the page to do it and comes back. */
const XERO_ASKED_KEY = "luka-workspace-xero-asked";
const loadXeroAsked = () => readJsonFromLocalStorage<Record<string, number>>(XERO_ASKED_KEY, {});
export const getXeroAskedAt = (code: string): number | undefined => loadXeroAsked()[code];
export const saveXeroAskedAt = (code: string, at: number) => writeJsonToLocalStorage(XERO_ASKED_KEY, { ...loadXeroAsked(), [code]: at });
function forgetXeroAsked(code: string) {
  const { [code]: _, ...rest } = loadXeroAsked();
  writeJsonToLocalStorage(XERO_ASKED_KEY, rest);
}

/** Demo: ?xero-reset takes this one out again, so adding it with an outdated Xero connection can be shown more than once. */
const RESET_WORKSPACE = "AUD-SL-Mar312024";
if (XERO_RESET_REQUESTED) {
  writeJsonToLocalStorage(XERO_ASKED_KEY, {});
  const { pinned, recents } = loadWorkspaces();
  const others = (list: WorkspaceEngagement[]) => list.filter(w => w.code !== RESET_WORKSPACE);
  writeJsonToLocalStorage(STORAGE_KEY, { pinned: others(pinned), recents: others(recents) });
}

/** Engagements that can be added to a workspace: the open ones. Completed and archived files have nothing to automate. */
export function loadWorkspaceOptions(): WorkspaceOption[] {
  const byCode = new Map<string, WorkspaceEngagement & { status: string }>();
  const add = (code: string, name: string, status: string) => { if (!byCode.has(code)) byCode.set(code, { ...toWorkspace(code, name), status }); };
  loadEngagements().forEach(e => add(e.id, e.client, e.status));
  loadClients().forEach(c => { if (c.status !== "Archived") c.engagements?.forEach(e => add(e.id, c.entityName, e.status)); });
  return [...byCode.values()].filter((w): w is WorkspaceOption => w.status === "New" || w.status === "In Progress");
}

/** The pinned and recent workspaces in Luka's left panel, kept between visits. */
export function useWorkspaces() {
  const [lists, setLists] = useState(loadWorkspaces);
  useEffect(() => { writeJsonToLocalStorage(STORAGE_KEY, lists); }, [lists]);

  /** Lists a workspace first under Recents, unless it is already listed. */
  const add = useCallback((workspace: WorkspaceEngagement) => {
    setLists(prev => [...prev.pinned, ...prev.recents].some(w => w.code === workspace.code) ? prev : { ...prev, recents: [workspace, ...prev.recents] });
  }, []);

  const togglePin = useCallback((code: string) => {
    setLists(prev => {
      const pinned = prev.pinned.find(w => w.code === code);
      if (pinned) return { pinned: prev.pinned.filter(w => w !== pinned), recents: [pinned, ...prev.recents] };
      const recent = prev.recents.find(w => w.code === code);
      return recent ? { pinned: [...prev.pinned, recent], recents: prev.recents.filter(w => w !== recent) } : prev;
    });
  }, []);

  const remove = useCallback((code: string) => {
    forgetXeroAsked(code);
    setLists(prev => ({ pinned: prev.pinned.filter(w => w.code !== code), recents: prev.recents.filter(w => w.code !== code) }));
  }, []);

  return { ...lists, add, togglePin, remove };
}
