import { loadClients } from "@/data/clientsData";
import { engagementsData } from "@/data/engagementsData";

/** An engagement from the client list. Some engagements are only there (e.g. Xero Vizhen's). */
export function findListedEngagement(engagementId: string | undefined) {
  if (!engagementId) return null;
  const client = loadClients().find(c => c.engagements?.some(e => e.id === engagementId));
  const found = client?.engagements?.find(e => e.id === engagementId);
  return client && found ? { client: client.entityName, status: found.status, yearEnd: found.periodEnd } : null;
}

type EngagementSummary = { client: string; status: string; yearEnd: string };

/** An engagement's client, status and year end: saved engagements first, then the demo data, then the client list. */
export function findEngagement(engagementId: string | undefined, engagements: ({ id: string } & EngagementSummary)[]): EngagementSummary | null {
  if (!engagementId) return null;
  return engagements.find(e => e.id === engagementId) ?? engagementsData[engagementId] ?? findListedEngagement(engagementId);
}
