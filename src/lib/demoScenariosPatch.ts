import { CLIENTS_KEY, clientsData, type Client } from "@/data/clientsData";
import { DEMO_USER_INITIALS } from "@/lib/demoUser";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";
import { ENG_KEY, SEED_ENGAGEMENTS, type EngagementRecord } from "@/store/engagementsStore";

// One-time demo data: the engagements that show each accounting connection state were added after browsers had already
// stored the lists. This puts them at the top of the stored lists once, then sets the flag. Engagements people created
// stay, below them; engagements people deleted aren't brought back.
const DONE_KEY = "cds_demo_scenarios_v1";

const SCENARIO_IDS = [
  "AUD-CRT-Dec312025", "AUD-CRT-Dec312024", "AUD-CRT-Dec312023", "COM-CRT-Dec312022",
  "REV-SL-Dec312025", "COM-XV-Jun302026", "AUD-NPM-Dec312025", "COM-CSV-Dec312025",
];
const isScenario = ({ id }: { id: string }) => SCENARIO_IDS.includes(id);

function patchEngagements(stored: EngagementRecord[]): EngagementRecord[] {
  const scenarios = SEED_ENGAGEMENTS.filter(isScenario).map(seed => {
    const existing = stored.find(e => e.id === seed.id);
    return existing ? { ...existing, ...seed, team: existing.team } : seed;
  });
  const rest = stored.filter(e => !isScenario(e)).map(e => {
    const seed = SEED_ENGAGEMENTS.find(s => s.id === e.id);
    return seed
      ? { ...e, status: seed.status, statusVariant: seed.statusVariant, createdBy: seed.createdBy }
      : { ...e, createdBy: e.createdBy ?? DEMO_USER_INITIALS };
  });
  return [...scenarios, ...rest];
}

function patchClients(stored: Client[]): Client[] {
  return stored.map(client => {
    const seeded = clientsData.find(c => c.id === client.id)?.engagements;
    if (!seeded || !Array.isArray(client.engagements)) return client;
    const rest = client.engagements.filter(e => !isScenario(e)).map(e => ({ ...e, status: seeded.find(s => s.id === e.id)?.status ?? e.status }));
    return { ...client, engagements: [...seeded.filter(isScenario), ...rest] };
  });
}

export function applyDemoScenariosPatch(): void {
  if (readJsonFromLocalStorage<boolean>(DONE_KEY, false)) return;
  const engagements = readJsonFromLocalStorage<EngagementRecord[] | null>(ENG_KEY, null);
  if (Array.isArray(engagements)) writeJsonToLocalStorage(ENG_KEY, patchEngagements(engagements));
  const clients = readJsonFromLocalStorage<Client[] | null>(CLIENTS_KEY, null);
  if (Array.isArray(clients)) writeJsonToLocalStorage(CLIENTS_KEY, patchClients(clients));
  writeJsonToLocalStorage(DONE_KEY, true);
}
