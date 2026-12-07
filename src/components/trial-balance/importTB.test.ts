import { describe, expect, it } from "vitest";
import {
  type ImportRow,
  buildSampleYears,
  countFlagged,
  deleteFromAllYears,
  formatAmountOnBlur,
  insertRowAfter,
  isFlagged,
  isRowEmpty,
  isValidAmountInput,
  reviewNoteText,
  sampleRows,
  snapshotFlaggedIds,
  sumTotals,
  yearEndLabels,
  yearTabLabel,
} from "./importTB";

const row = (debit: string, credit: string, extra: Partial<ImportRow> = {}): ImportRow => ({
  id: "r", accNo: "1000", description: "X", debit, credit, touched: true, ...extra,
});

describe("flag rule", () => {
  it("flags rows where Debit and Credit are both 0.00", () => {
    expect(isFlagged(row("0.00", "0.00"))).toBe(true);
    expect(isFlagged(row("", ""))).toBe(true);
  });
  it("flags rows where Debit and Credit both have a value", () => {
    expect(isFlagged(row("1,150.00", "1,150.00"))).toBe(true);
    expect(isFlagged(row("0.01", "5"))).toBe(true);
  });
  it("does not flag rows with exactly one side above 0.00", () => {
    expect(isFlagged(row("500.00", "0.00"))).toBe(false);
    expect(isFlagged(row("0.00", "7,415.30"))).toBe(false);
    expect(isFlagged(row("", "12"))).toBe(false);
  });
  it("does not flag a new row until it has been touched", () => {
    expect(isFlagged(row("", "", { touched: false }))).toBe(false);
    expect(isFlagged(row("", "", { touched: true }))).toBe(true);
  });
});

describe("sample data", () => {
  it("has 24 rows, 3 flagged, and both totals equal 115,914.25", () => {
    const rows = sampleRows();
    expect(rows).toHaveLength(24);
    expect(countFlagged(rows)).toBe(3);
    const t = sumTotals(rows);
    expect(t.debit).toBeCloseTo(115914.25, 2);
    expect(t.credit).toBeCloseTo(115914.25, 2);
    expect(rows.filter(isFlagged).map(r => r.description)).toEqual([
      "MISC:CORTISANE (20) LINDEN FLOWERS",
      "Cross Check",
      "Terminal Fees",
    ]);
  });
  it("uses the same rows and account keys in every year, as independent copies", () => {
    const years = buildSampleYears(["A", "B", "C"]);
    expect(years.A.map(r => r.id)).toEqual(years.C.map(r => r.id));
    years.A[0].debit = "1.00";
    expect(years.B[0].debit).toBe("18,450.25");
  });
});

describe("amount inputs", () => {
  it("accepts numbers only", () => {
    expect(isValidAmountInput("1234.56")).toBe(true);
    expect(isValidAmountInput("1,234.5")).toBe(true);
    expect(isValidAmountInput("")).toBe(true);
    expect(isValidAmountInput("12a")).toBe(false);
    expect(isValidAmountInput("-5")).toBe(false);
    expect(isValidAmountInput("$5")).toBe(false);
    expect(isValidAmountInput("1.2.3")).toBe(false);
  });
  it("formats to 2 decimals on blur", () => {
    expect(formatAmountOnBlur("1234.5")).toBe("1,234.50");
    expect(formatAmountOnBlur("0")).toBe("0.00");
    expect(formatAmountOnBlur("")).toBe("");
  });
});

describe("row edits", () => {
  it("treats a row as empty only when every field is blank or 0.00", () => {
    expect(isRowEmpty(row("", "", { accNo: "", description: "" }))).toBe(true);
    expect(isRowEmpty(row("0.00", "0.00", { accNo: "", description: "" }))).toBe(true);
    expect(isRowEmpty(row("", "", { accNo: "", description: "x" }))).toBe(false);
    expect(isRowEmpty(row("1", "", { accNo: "", description: "" }))).toBe(false);
  });
  it("inserts a row directly below the given row", () => {
    const rows = sampleRows().slice(0, 3);
    const added = { ...rows[0], id: "new" };
    expect(insertRowAfter(rows, rows[1].id, added).map(r => r.id)).toEqual([rows[0].id, rows[1].id, "new", rows[2].id]);
  });
  it("deletes an account from every year", () => {
    const years = buildSampleYears(["A", "B", "C"]);
    const next = deleteFromAllYears(years, ["acc-1", "acc-2"]);
    for (const y of ["A", "B", "C"]) {
      expect(next[y]).toHaveLength(22);
      expect(next[y].some(r => r.id === "acc-1")).toBe(false);
    }
  });
  it("snapshots the account keys flagged right now", () => {
    expect([...snapshotFlaggedIds(sampleRows())]).toEqual(["acc-4", "acc-12", "acc-17"]);
  });
});

describe("labels", () => {
  it("builds tab labels with live counts", () => {
    expect(yearTabLabel("Aug 31, 2025", 23)).toBe("Aug 31, 2025 (23)");
  });
  it("derives three year-end labels from the engagement year end", () => {
    expect(yearEndLabels("Aug 31, 2025")).toEqual(["Aug 31, 2025", "Aug 31, 2024", "Aug 31, 2023"]);
  });
  it("writes the review note", () => {
    expect(reviewNoteText(3)).toBe(
      "3 rows need review. Debit and Credit are both 0.00 or both have a value. Review these rows before you import.",
    );
  });
});
