// Pure helpers for the Import Trial Balance screen (no React).

export interface ImportRow {
  /** Account key — shared by the same account across every year in the import. */
  id: string;
  accNo: string;
  description: string;
  debit: string;
  credit: string;
  /** False for a newly added row until focus has left the row once. */
  touched: boolean;
}

export type YearRows = Record<string, ImportRow[]>;

// ── Amounts ──────────────────────────────────────────────────────────────────

export function parseAmount(value: string): number {
  const n = parseFloat(value.replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function formatMoney(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Debit/Credit inputs accept digits, thousands commas and one decimal point only. */
export function isValidAmountInput(raw: string): boolean {
  return /^[\d,]*(\.\d*)?$/.test(raw);
}

/** Formats an amount to 2 decimals on blur. Blank stays blank. */
export function formatAmountOnBlur(raw: string): string {
  if (raw.trim() === "") return "";
  return formatMoney(parseAmount(raw));
}

// ── Row rules ────────────────────────────────────────────────────────────────

/** Debit and Credit are both 0.00, or both above 0.00. New rows count only once touched. */
export function isFlagged(row: ImportRow): boolean {
  if (!row.touched) return false;
  const d = parseAmount(row.debit);
  const c = parseAmount(row.credit);
  return (d === 0 && c === 0) || (d > 0 && c > 0);
}

export function countFlagged(rows: ImportRow[]): number {
  return rows.reduce((n, r) => n + (isFlagged(r) ? 1 : 0), 0);
}

/** Acc No., Description, Debit and Credit all blank (or 0.00 for amounts). */
export function isRowEmpty(row: ImportRow): boolean {
  return (
    row.accNo.trim() === "" &&
    row.description.trim() === "" &&
    parseAmount(row.debit) === 0 &&
    parseAmount(row.credit) === 0
  );
}

export function sumTotals(rows: ImportRow[]): { debit: number; credit: number } {
  return rows.reduce(
    (t, r) => ({ debit: t.debit + parseAmount(r.debit), credit: t.credit + parseAmount(r.credit) }),
    { debit: 0, credit: 0 },
  );
}

// ── Row edits ────────────────────────────────────────────────────────────────

let newRowSeq = 0;
export function createEmptyRow(): ImportRow {
  newRowSeq += 1;
  return { id: `new-${Date.now()}-${newRowSeq}`, accNo: "", description: "", debit: "", credit: "", touched: false };
}

export function insertRowAfter(rows: ImportRow[], afterId: string, row: ImportRow): ImportRow[] {
  const idx = rows.findIndex(r => r.id === afterId);
  if (idx === -1) return [...rows, row];
  return [...rows.slice(0, idx + 1), row, ...rows.slice(idx + 1)];
}

/** Deleting an account removes it from every year in the import. */
export function deleteFromAllYears(years: YearRows, ids: Iterable<string>): YearRows {
  const drop = new Set(ids);
  const next: YearRows = {};
  for (const [year, rows] of Object.entries(years)) next[year] = rows.filter(r => !drop.has(r.id));
  return next;
}

export function updateRow(rows: ImportRow[], id: string, patch: Partial<ImportRow>): ImportRow[] {
  return rows.map(r => (r.id === id ? { ...r, ...patch } : r));
}

/** Account keys flagged right now — the "Show rows to review" snapshot. */
export function snapshotFlaggedIds(rows: ImportRow[]): Set<string> {
  return new Set(rows.filter(isFlagged).map(r => r.id));
}

// ── Labels ───────────────────────────────────────────────────────────────────

export function yearTabLabel(year: string, count: number): string {
  return `${year} (${count})`;
}

export function reviewNoteText(n: number): string {
  return `${n} ${n === 1 ? "row needs" : "rows need"} review. Debit and Credit are both 0.00 or both have a value. Review these rows before you import.`;
}

export const REVIEW_TOOLTIP_OFF = "Show only rows where Debit and Credit are both 0.00 or both have a value.";
export const REVIEW_TOOLTIP_ON = "Show all rows in this year.";
export const REVIEW_TOOLTIP_DISABLED = "No rows need review.";
export const IMPORT_TOAST = "Trial balance sent for grouping and mapping";

/** "Aug 31, 2025" → ["Aug 31, 2025", "Aug 31, 2024", "Aug 31, 2023"]. */
export function yearEndLabels(yearEnd: string, count = 3): string[] {
  const m = yearEnd.match(/^(.*?)(\d{4})\s*$/);
  if (!m) {
    const y = new Date().getFullYear();
    return Array.from({ length: count }, (_, i) => String(y - i));
  }
  const prefix = m[1];
  const year = parseInt(m[2], 10);
  return Array.from({ length: count }, (_, i) => `${prefix}${year - i}`);
}

// ── Sample data (spec §9): same 24 rows in every year, 3 flagged ─────────────

const SAMPLE: [string, string, number, number][] = [
  ["1000", "BANK TD", 18450.25, 0],
  ["1010", "Petty Cash", 500.0, 0],
  ["1100", "Accounts Receivable (A/R)", 12780.4, 0],
  ["", "MISC:CORTISANE (20) LINDEN FLOWERS", 0, 0],
  ["1200", "Inventory - Tea", 9325.6, 0],
  ["1500", "Furniture and Fixtures", 6200.0, 0],
  ["1510", "Accumulated Depreciation - Furniture", 0, 1240.0],
  ["2000", "Accounts Payable (A/P)", 0, 7415.3],
  ["2100", "GST/HST Payable", 0, 2186.75],
  ["2200", "Loan from Moonlight", 0, 10000.0],
  ["3000", "Opening Balance Equity", 0, 15000.0],
  ["", "Cross Check", 0, 0],
  ["3100", "Retained Earnings", 0, 4862.2],
  ["4000", "Sales", 0, 68940.0],
  ["4100", "Sales of Product Income", 0, 5120.0],
  ["5000", "COGS COFFEE", 21350.0, 0],
  ["6240", "Terminal Fees", 1150.0, 1150.0],
  ["5010", "COGS DAIRY", 4875.5, 0],
  ["6010", "Payroll Expenses:Wages", 26500.0, 0],
  ["6020", "Rent or lease payments", 7490.05, 0],
  ["6030", "ADVERTISING AND PROMOTION", 2450.0, 0],
  ["6210", "Bank charges", 312.45, 0],
  ["6230", "TD Interest Expense", 890.0, 0],
  ["6570", "UTILITIES", 3640.0, 0],
];

export function sampleRows(): ImportRow[] {
  return SAMPLE.map(([accNo, description, debit, credit], i) => ({
    id: `acc-${i + 1}`,
    accNo,
    description,
    debit: formatMoney(debit),
    credit: formatMoney(credit),
    touched: true,
  }));
}

export function buildSampleYears(years: string[]): YearRows {
  return Object.fromEntries(years.map(y => [y, sampleRows()]));
}
