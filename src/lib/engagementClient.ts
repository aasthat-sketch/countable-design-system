import { loadClients } from "@/data/clientsData";
import { engagementsData } from "@/data/engagementsData";

/** An engagement from the client list. Some engagements are only there (e.g. Xero Vizhen's). */
export function findListedEngagement(engagementId: string | undefined) {
  if (!engagementId) return null;
  const client = loadClients().find(c => c.engagements?.some(e => e.id === engagementId));
  const found = client?.engagements?.find(e => e.id === engagementId);
  return client && found ? { client: client.entityName, status: found.status, yearEnd: found.periodEnd } : null;
}

/** Name of the client an engagement belongs to: saved engagements first, then the demo data, then the client list. */
export function findEngagementClientName(engagementId: string | undefined, engagements: { id: string; client: string }[]): string | null {
  if (!engagementId) return null;
  return engagements.find(e => e.id === engagementId)?.client
    ?? engagementsData[engagementId]?.client
    ?? findListedEngagement(engagementId)?.client
    ?? null;
}
