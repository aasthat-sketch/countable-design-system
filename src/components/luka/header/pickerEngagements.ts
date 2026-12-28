import { loadClients } from "@/data/clientsData";
import { getClientSourceIntegration, type ClientSourceIntegration } from "@/lib/clientSource";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import { loadEngagements } from "@/store/engagementsStore";

export interface PickerEngagement {
  client: string;
  id: string;
  /** "Audit", "Compilation" */
  type: string;
  yearEnd: string;
  status: "New" | "In Progress" | "Completed" | "Archived";
}

export interface PickerClient {
  name: string;
  /** Latest year end first */
  engagements: PickerEngagement[];
}

export interface EngagementSource {
  /** null = none yet */
  source: ClientSourceIntegration | "csv";
  /** Set when Xero has to be authorized again */
  sourceIssue: "outdated" | "broken" | null;
}

/** Demo data: engagements only this picker lists. The platform's own screens don't have them. */
const MOCK: PickerEngagement[] = [
  { id: "AUD-LDG-Sep302026", client: "Lakeshore Dental Group", type: "Audit", yearEnd: "Sep 30, 2026", status: "In Progress" },
  { id: "AUD-LDG-Sep302025", client: "Lakeshore Dental Group", type: "Audit", yearEnd: "Sep 30, 2025", status: "Completed" },
  { id: "REV-CHB-Oct312026", client: "Copper Hill Brewing Co.", type: "Review", yearEnd: "Oct 31, 2026", status: "New" },
  { id: "AUD-NPM-Dec312024", client: "Northline Precision Manufacturing Inc.", type: "Audit", yearEnd: "Dec 31, 2024", status: "Completed" },
];
/** Demo data: the connection of clients the platform doesn't have */
const MOCK_SOURCES: Record<string, ClientSourceIntegration> = { "Lakeshore Dental Group": "xero", "Copper Hill Brewing Co.": "quickbooks" };
/** Demo data: nothing connected and nothing uploaded yet. Any other client with no connection uses CSV. */
const NO_SOURCE = ["NorthView Properties", "check add"];

const typeName = (type: string) => type.replace(/\s*\(.*\)\s*$/, "");
const plainName = (name: string) => name.toLowerCase().replace(/\b(inc|llc|ltd|corp)\b\.?/g, "").replace(/\s+/g, " ").trim();
/** The Clients list shortens some names: "Harbor Freight Logistics" is "Harbor Freight Logistics LLC" on its engagements */
const sameClient = (a: string, b: string) => {
  const [x, y] = [plainName(a), plainName(b)];
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `);
};

/** Every engagement the picker can list: the platform's, the Clients list's, then the picker's own */
export function loadPickerEngagements(): PickerEngagement[] {
  const all: PickerEngagement[] = loadEngagements().map((e) => ({ id: e.id, client: e.client, type: typeName(e.type), yearEnd: e.yearEnd, status: e.status }));
  const names = [...new Set(all.map((e) => e.client))];
  const listed = loadClients().filter((c) => c.status !== "Archived").flatMap((c) => {
    const client = names.find((n) => sameClient(n, c.entityName)) ?? c.entityName;
    return (c.engagements ?? []).map((e): PickerEngagement => ({ id: e.id, client, type: typeName(e.type), yearEnd: e.periodEnd, status: e.status }));
  });
  const ids = new Set(all.map((e) => e.id));
  for (const e of [...listed, ...MOCK]) {
    if (ids.has(e.id)) continue;
    ids.add(e.id);
    all.push(e);
  }
  return all;
}

/** A to Z. Clients with nothing to pick are left out. */
export function groupByClient(engagements: PickerEngagement[]): PickerClient[] {
  const clients = new Map<string, PickerEngagement[]>();
  for (const e of engagements) clients.set(e.client, [...(clients.get(e.client) ?? []), e]);
  return [...clients]
    .map(([name, list]) => ({ name, engagements: list.sort((a, b) => Date.parse(b.yearEnd) - Date.parse(a.yearEnd)) }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

/** Where Luka reads the client's data from */
export function engagementSource(client: string): EngagementSource {
  const source = client in MOCK_SOURCES ? MOCK_SOURCES[client] : getClientSourceIntegration(client);
  const state = source === "xero" ? getXeroConnectionState(client) : null;
  return { source: source ?? (NO_SOURCE.includes(client) ? null : "csv"), sourceIssue: state === "outdated" || state === "broken" ? state : null };
}

export const isClosed = (e: PickerEngagement) => e.status === "Completed" || e.status === "Archived";

/** Every word has to appear in the client, type, year end or ID */
export const matchesQuery = (e: PickerEngagement, query: string) => {
  const text = `${e.client} ${e.type} ${e.yearEnd} ${e.id}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word));
};

const RECENT_KEY = "luka-recent-clients-v1";
/** Demo data: the clients used before the first choice */
const RECENT_SEED = ["Northline Precision Manufacturing Inc.", "Lakeshore Dental Group", "Harbor Freight Logistics LLC", "Pinnacle Tech", "Moncayo Inc"];
const RECENT_MAX = 5;

export const recentClients = (): string[] => {
  const stored = readJsonFromLocalStorage<unknown>(RECENT_KEY, RECENT_SEED);
  return Array.isArray(stored) ? stored.filter((name): name is string => typeof name === "string") : RECENT_SEED;
};
export const markClientUsed = (name: string) =>
  writeJsonToLocalStorage(RECENT_KEY, [name, ...recentClients().filter((x) => x !== name)].slice(0, RECENT_MAX));
