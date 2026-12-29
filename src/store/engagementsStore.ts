export type EngagementRecord = {
 id: string;
 client: string;
 type: string;
 yearEnd: string;
 team: string;
 status: 'New' | 'In Progress' | 'Completed' | 'Archived';
 statusVariant: 'new' | 'inProgress' | 'completed' | 'archived';
 hasRF: boolean;
 dateCreated: string;
 firstYearAudit: boolean;
 /** Initials of the user who created it */
 createdBy?: string;
};

export const ENG_KEY = 'cds_engagements_v1';
const META_KEY = (id: string) => `engagement-meta-${id}`;

export const SEED_ENGAGEMENTS: EngagementRecord[] = [
 // One engagement for each accounting connection state, newest first
 { id: "AUD-CRT-Dec312025", client: "CR tickets", type: "Audit (AUD)", yearEnd: "Dec 31, 2025", team: "R. Chandra · Praveen D.", status: "New", statusVariant: "new", hasRF: false, dateCreated: "Dec 28, 2026 09:15 AM", firstYearAudit: false, createdBy: "AT" },
 { id: "AUD-CRT-Dec312024", client: "CR tickets", type: "Audit (AUD)", yearEnd: "Dec 31, 2024", team: "R. Chandra · Praveen D.", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Dec 23, 2026 02:40 PM", firstYearAudit: false, createdBy: "AT" },
 { id: "AUD-CRT-Dec312023", client: "CR tickets", type: "Audit (AUD)", yearEnd: "Dec 31, 2023", team: "R. Chandra · James Park", status: "Completed", statusVariant: "completed", hasRF: false, dateCreated: "Dec 22, 2026 11:05 AM", firstYearAudit: false, createdBy: "RC" },
 { id: "COM-CRT-Dec312022", client: "CR tickets", type: "Compilation (COM)", yearEnd: "Dec 31, 2022", team: "R. Chandra", status: "Archived", statusVariant: "archived", hasRF: false, dateCreated: "Dec 21, 2026 04:30 PM", firstYearAudit: false, createdBy: "PD" },
 { id: "REV-SL-Dec312025", client: "Shipping Line Inc.", type: "Review (REV)", yearEnd: "Dec 31, 2025", team: "R. Chandra · Praveen D.", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Dec 19, 2026 10:20 AM", firstYearAudit: false, createdBy: "AT" },
 { id: "COM-XV-Jun302026", client: "Xero Vizhen", type: "Compilation (COM)", yearEnd: "Jun 30, 2026", team: "R. Chandra", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Dec 18, 2026 03:45 PM", firstYearAudit: false, createdBy: "PD" },
 { id: "AUD-NPM-Dec312025", client: "Northline Precision Manufacturing Inc.", type: "Audit (AUD)", yearEnd: "Dec 31, 2025", team: "R. Chandra · S. Whitfield · D. Okonkwo", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Dec 17, 2026 09:00 AM", firstYearAudit: true, createdBy: "RC" },
 { id: "COM-CSV-Dec312025", client: "CSV client 41", type: "Compilation (COM)", yearEnd: "Dec 31, 2025", team: "R. Chandra", status: "New", statusVariant: "new", hasRF: false, dateCreated: "Dec 16, 2026 01:30 PM", firstYearAudit: false, createdBy: "AT" },
 // The rest of the demo
 { id: "AUD-US-Dec312024", client: "Harbor Freight Logistics LLC", type: "Audit (AUD)", yearEnd: "Dec 31, 2024", team: "R. Chandra · Praveen D.", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Jan 22, 2026 08:00 AM", firstYearAudit: false, createdBy: "PD" },
 { id: "AUD-SL-Mar312024", client: "Shipping Line Inc.", type: "Audit (AUD)", yearEnd: "Mar 31, 2024", team: "R. Chandra · Praveen D.", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Jan 21, 2026 10:00 AM", firstYearAudit: false, createdBy: "AT" },
 { id: "COM-CON-Dec312024", client: "Shipping Line Inc.", type: "Compilation (COM)", yearEnd: "Dec 31, 2024", team: "R. Chandra · Praveen D.", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Jan 21, 2026 09:00 AM", firstYearAudit: false, createdBy: "PD" },
 { id: "COM-PSP-Dec312023", client: "Source 40", type: "Compilation (COM)", yearEnd: "Dec 31, 2023", team: "R. Chandra · Praveen D.", status: "Completed", statusVariant: "completed", hasRF: false, dateCreated: "Dec 30, 2025 06:26 AM", firstYearAudit: false, createdBy: "RC" },
 { id: "COM-QB-Dec312025", client: "qb 40.1", type: "Compilation (COM)", yearEnd: "Dec 31, 2025", team: "R. Chandra · James Park", status: "In Progress", statusVariant: "inProgress", hasRF: true, dateCreated: "Jan 16, 2026 01:15 PM", firstYearAudit: false, createdBy: "JP" },
 { id: "COM-QB-Dec312024", client: "qb 40.1", type: "Compilation (COM)", yearEnd: "Dec 31, 2024", team: "R. Chandra · James Park", status: "Completed", statusVariant: "completed", hasRF: false, dateCreated: "Jan 13, 2026 01:36 AM", firstYearAudit: false, createdBy: "JP" },
 { id: "COM-CHE-Dec252024", client: "check add", type: "Compilation (COM)", yearEnd: "Dec 25, 2024", team: "R. Chandra", status: "New", statusVariant: "new", hasRF: false, dateCreated: "Jan 16, 2026 08:20 AM", firstYearAudit: false, createdBy: "AT" },
 { id: "COM-OTH-Dec312024", client: "Other Revenue", type: "Compilation (COM)", yearEnd: "Dec 31, 2024", team: "R. Chandra", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Jan 16, 2026 02:38 AM", firstYearAudit: false, createdBy: "RC" },
 { id: "T2-AUT-Dec312023", client: "Shipping Line Inc.", type: "T2 (Corporations)", yearEnd: "Dec 31, 2023", team: "R. Chandra · Praveen D.", status: "Archived", statusVariant: "archived", hasRF: false, dateCreated: "Dec 30, 2025 08:48 AM", firstYearAudit: false, createdBy: "PD" },
 { id: "COM-CAS-Dec312024", client: "cash flow ls", type: "Compilation (COM)", yearEnd: "Dec 31, 2024", team: "R. Chandra", status: "In Progress", statusVariant: "inProgress", hasRF: false, dateCreated: "Jan 13, 2026 09:21 AM", firstYearAudit: false, createdBy: "AT" },
 { id: "COM-QB-Jan142026", client: "qb 40.1", type: "Compilation (COM)", yearEnd: "Jan 14, 2026", team: "R. Chandra", status: "New", statusVariant: "new", hasRF: false, dateCreated: "Jan 13, 2026 04:36 AM", firstYearAudit: false, createdBy: "RC" },
 { id: "COM-SHR-Dec302023", client: "ShRoll Forward", type: "Compilation (COM)", yearEnd: "Dec 30, 2023", team: "R. Chandra", status: "Archived", statusVariant: "archived", hasRF: true, dateCreated: "Jan 13, 2026 03:51 AM", firstYearAudit: false, createdBy: "AT" },
];

function seedDemoEngagementMeta() {
 const key = 'engagement-meta-AUD-NPM-Dec312025';
 if (localStorage.getItem(key)) return;
 const meta: EngagementMeta = {
   firstYearAudit: true,
   accountingFramework: 'ASPE',
   accountingStandards: 'CAS',
   industry: 'Manufacturing',
   periodStart: 'Jan 1, 2025',
   periodEnd: 'Dec 31, 2025',
   auditPeriodType: 'Full Year',
   firstTimeAdoption: false,
   budget: '138',
 };
 localStorage.setItem(key, JSON.stringify(meta));
}

export function loadEngagements(): EngagementRecord[] {
 seedDemoEngagementMeta();
 try {
   const raw = localStorage.getItem(ENG_KEY);
   if (raw) return JSON.parse(raw);
 } catch {}
 return SEED_ENGAGEMENTS;
}

export function loadAuditEngagements(): EngagementRecord[] {
 return loadEngagements().filter(e => e.type === 'Audit (AUD)');
}

export function saveEngagements(list: EngagementRecord[]): void {
 try {
 localStorage.setItem(ENG_KEY, JSON.stringify(list));
 } catch {}
}

export type YearSourceKind = "csv" | "xero" | "quickbooks" | "sage";

export type EngagementMeta = {
 firstYearAudit: boolean;
 firstYearOnPlatform?: string;
 isRollForward?: string;
 firstYearTemplates?: string[];
 templateId?: string;
 accountingFramework?: string;
 industry?: string;
 accountingStandards?: string;
 budget?: string;
 purpose?: string; // Create Engagement V3
 intendedUsers?: string[];
 deliverableName?: string;
 usingExpert?: boolean;
 periodStart?: string;
 periodEnd?: string;
 auditPeriodType?: string; // "Full Year" | "Interim (6-month)" | "Stub Period" | "Other"
 annualizeInterim?: boolean; // true by default when auditPeriodType === "Interim (6-month)"
 firstTimeAdoption?: boolean; // first-time adoption of accounting standard
 dataSource?: "csv" | "source";
 yearDataSources?: {
   cy: "csv" | "source";
   py1: "csv" | "source";
   py2: "csv" | "source";
 };
 /** Which connected provider each Source year pulls from (multi-source engagements). */
 yearSourceProviders?: { cy?: "xero" | "quickbooks" | "sage"; py1?: "xero" | "quickbooks" | "sage"; py2?: "xero" | "quickbooks" | "sage" };
 sourceYears?: number; // 1 = CY only, 2 = CY + PY1, 3 = all years connected to source
 sourceRollForward?: boolean; // roll forward: CY from source, prior years stay CSV
 /** Roll forward: where each locked prior year came from (last year's CY → PY1, last year's PY1 → PY2).
  *  py2 is "nodata" when last year was the entity's First Year of Operations (no year before it). */
 priorYearSources?: { py1: YearSourceKind; py2: YearSourceKind | "nodata" };
 sourceProvider?: "xero" | "quickbooks" | "sage"; // which accounting source the engagement is linked to
 teamRoles?: string[]; // roles on the assigned team when it was created (Settings › Roles uses it to block deleting a role in use)
};

export function getEngagementMeta(id: string): EngagementMeta {
 try {
 const raw = localStorage.getItem(META_KEY(id));
 if (raw) return JSON.parse(raw);
 } catch {}
 return { firstYearAudit: false };
}

export function setEngagementMeta(id: string, meta: EngagementMeta): void {
 try {
 localStorage.setItem(META_KEY(id), JSON.stringify(meta));
 } catch {}
}
