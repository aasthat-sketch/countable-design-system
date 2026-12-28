import { getClientSourceIntegration, type ClientSourceIntegration } from "@/lib/clientSource";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";
import { loadEngagements } from "@/store/engagementsStore";

export interface PickerEngagement {
  client: string;
  id: string;
  /** "Audit", "Compilation" */
  type: string;
  yearEnd: string;
  status: "New" | "In Progress" | "Completed" | "Archived";
  /** "Dec 22, 2026" */
  created: string;
  updatedAt: number;
}

export interface EngagementSource {
  /** null = CSV */
  source: ClientSourceIntegration;
  sourceIssue: "outdated" | "broken" | null;
}

type Row = Omit<PickerEngagement, "updatedAt"> & { updated: string };

/** Demo data: engagements only this picker lists. The platform's Engagements screens don't have them. */
const MOCK: Row[] = [
  { id: "AUD-LDG-Sep302026", client: "Lakeshore Dental Group", type: "Audit", yearEnd: "Sep 30, 2026", status: "In Progress", created: "Nov 9, 2026", updated: "Dec 28, 2026 08:40" },
  { id: "REV-CHB-Oct312026", client: "Copper Hill Brewing Co.", type: "Review", yearEnd: "Oct 31, 2026", status: "New", created: "Dec 22, 2026", updated: "Dec 22, 2026 14:05" },
  { id: "COM-TOF-Sep302026", client: "Tofino Fisheries", type: "Compilation", yearEnd: "Sep 30, 2026", status: "In Progress", created: "Nov 30, 2026", updated: "Dec 21, 2026 11:20" },
  { id: "REV-PIN-Dec312025", client: "Pinnacle Tech", type: "Review", yearEnd: "Dec 31, 2025", status: "In Progress", created: "Mar 3, 2026", updated: "Dec 18, 2026 16:45" },
  { id: "AUD-LDG-Sep302025", client: "Lakeshore Dental Group", type: "Audit", yearEnd: "Sep 30, 2025", status: "Completed", created: "Oct 27, 2025", updated: "Feb 13, 2026 17:10" },
  { id: "AUD-NPM-Dec312024", client: "Northline Precision Manufacturing Inc.", type: "Audit", yearEnd: "Dec 31, 2024", status: "Completed", created: "Jan 13, 2025", updated: "Apr 30, 2025 15:30" },
  { id: "COM-MHF-Mar312025", client: "Maple Hill Farms", type: "Compilation", yearEnd: "Mar 31, 2025", status: "Archived", created: "Apr 22, 2025", updated: "Aug 6, 2025 10:15" },
];
/** Demo data: the connection of clients the platform doesn't have */
const MOCK_SOURCES: Record<string, ClientSourceIntegration> = { "Lakeshore Dental Group": "xero", "Copper Hill Brewing Co.": "quickbooks" };
/** Demo data: when the platform's own engagements last changed. Any other counts from when it was created. */
const UPDATED: Record<string, string> = {
  "AUD-NPM-Dec312025": "Dec 28, 2026 09:30",
  "AUD-US-Dec312024": "Dec 23, 2026 15:10",
  "AUD-SL-Mar312024": "Dec 17, 2026 13:25",
  "COM-CON-Dec312024": "Dec 11, 2026 09:50",
};

const day = (date: string) => date.match(/^\w+ \d+, \d{4}/)?.[0] ?? date;

/** Everything the picker can list, most recently updated first */
export function loadPickerEngagements(): PickerEngagement[] {
  const platform = loadEngagements().map((e): Row => ({
    id: e.id, client: e.client, type: e.type.replace(/\s*\(.*\)\s*$/, ""), yearEnd: e.yearEnd, status: e.status, created: day(e.dateCreated), updated: UPDATED[e.id] ?? e.dateCreated,
  }));
  return [...platform, ...MOCK.filter((m) => !platform.some((e) => e.id === m.id))]
    .map(({ updated, ...e }) => ({ ...e, updatedAt: Date.parse(updated) || 0 }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** The client's accounting connection, as on the Engagements list */
export function engagementSource(client: string): EngagementSource {
  const source = client in MOCK_SOURCES ? MOCK_SOURCES[client] : getClientSourceIntegration(client);
  const state = source === "xero" ? getXeroConnectionState(client) : null;
  return { source, sourceIssue: state === "outdated" || state === "broken" ? state : null };
}

export const isClosed = (e: PickerEngagement) => e.status === "Completed" || e.status === "Archived";

/** Every word has to appear in the client, type, year end or ID */
export const matchesQuery = (e: PickerEngagement, query: string) => {
  const text = `${e.client} ${e.type} ${e.yearEnd} ${e.id}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word));
};

const RECENT_KEY = "luka-recent-engagements-v1";
/** Demo data: what was used before the first choice */
const RECENT_SEED = ["AUD-NPM-Dec312025", "AUD-LDG-Sep302026", "AUD-US-Dec312024", "REV-PIN-Dec312025", "COM-TOF-Sep302026"];
const RECENT_MAX = 5;

export const recentEngagementIds = (): string[] => {
  const stored = readJsonFromLocalStorage<unknown>(RECENT_KEY, RECENT_SEED);
  return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : RECENT_SEED;
};
export const markEngagementUsed = (id: string) =>
  writeJsonToLocalStorage(RECENT_KEY, [id, ...recentEngagementIds().filter((x) => x !== id)].slice(0, RECENT_MAX));
