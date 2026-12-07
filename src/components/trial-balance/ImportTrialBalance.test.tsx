import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ImportTrialBalance } from "./ImportTrialBalance";

const toastSuccess = vi.fn();
vi.mock("sonner", () => ({ toast: { success: (...a: unknown[]) => toastSuccess(...a), info: vi.fn() } }));

const YEARS = ["Aug 31, 2025", "Aug 31, 2024", "Aug 31, 2023"];

function setup(props: Partial<React.ComponentProps<typeof ImportTrialBalance>> = {}) {
  const onImport = vi.fn();
  const onBack = vi.fn();
  render(
    <TooltipProvider>
      <ImportTrialBalance years={YEARS} onBack={onBack} onImport={onImport} {...props} />
    </TooltipProvider>,
  );
  return { onImport, onBack };
}

const tab = (i: number) => screen.getAllByRole("tab")[i];
const bodyRows = () => screen.getAllByTestId(/^row-/);
const rowByDesc = (desc: string) =>
  bodyRows().find(r => (within(r).getByLabelText("Description") as HTMLInputElement).value === desc)!;
const reviewToggle = () => screen.getByRole("button", { name: /Show rows to review|Show all rows/ });
const setField = (r: HTMLElement, label: string, value: string) =>
  fireEvent.change(within(r).getByLabelText(label), { target: { value } });
const blurRow = (r: HTMLElement) => fireEvent.blur(within(r).getByLabelText("Credit"), { relatedTarget: null });
const confirmDialog = () => fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));

beforeEach(() => toastSuccess.mockClear());
afterEach(cleanup);

describe("ImportTrialBalance", () => {
  it("renders exactly the spec columns", () => {
    setup();
    const headers = screen.getAllByRole("columnheader").map(h => h.textContent?.trim());
    expect(headers).toEqual(["", "Acc No.", "Description", "Debit", "Credit", "Actions"]);
    for (const name of ["Group", "Map No.", "Lead Sheet", "Confidence", "Map through Luka", "Auto Map"]) {
      expect(screen.queryByText(name)).toBeNull();
    }
    expect(screen.queryByText(/unmapped/i)).toBeNull();
  });

  it("shows live row counts and warnings on year tabs, totals and the review note", () => {
    setup();
    expect(tab(0)).toHaveTextContent("Aug 31, 2025 (24)");
    expect(tab(2)).toHaveTextContent("Aug 31, 2023 (24)");
    expect(within(tab(0)).getByTestId("tab-warning")).toBeInTheDocument();
    expect(screen.getByTestId("total-debit")).toHaveTextContent("115,914.25");
    expect(screen.getByTestId("total-credit")).toHaveTextContent("115,914.25");
    expect(screen.getByRole("status")).toHaveTextContent(
      "3 rows need review. Debit and Credit are both 0.00 or both have a value. Review these rows before you import.",
    );
    expect(reviewToggle()).toHaveTextContent("Show rows to review (3)");
  });

  it("highlights only flagged Debit/Credit inputs and updates live", () => {
    setup();
    const terminal = rowByDesc("Terminal Fees");
    expect(within(terminal).getByLabelText("Debit")).toHaveClass("import-tb-amount--flagged");
    expect(within(terminal).getByLabelText("Acc No.")).not.toHaveClass("import-tb-amount--flagged");
    setField(terminal, "Credit", "0");
    expect(within(terminal).getByLabelText("Debit")).not.toHaveClass("import-tb-amount--flagged");
    expect(screen.getByRole("status")).toHaveTextContent("2 rows need review");
    expect(screen.getByTestId("total-credit")).toHaveTextContent("114,764.25");
  });

  it("blocks letters and formats amounts to 2 decimals on blur", () => {
    setup();
    const bank = rowByDesc("BANK TD");
    const debit = within(bank).getByLabelText("Debit") as HTMLInputElement;
    fireEvent.change(debit, { target: { value: "12a" } });
    expect(debit.value).toBe("18,450.25");
    fireEvent.change(debit, { target: { value: "1234.5" } });
    fireEvent.blur(debit);
    expect(debit.value).toBe("1,234.50");
  });

  it("adds a row below the last row, moves + and focuses Acc No.; not flagged until blur", () => {
    setup();
    expect(screen.getAllByRole("button", { name: "Add row" })).toHaveLength(1);
    const last = rowByDesc("UTILITIES");
    fireEvent.click(within(last).getByRole("button", { name: "Add row" }));

    const rows = bodyRows();
    const added = rows[rows.length - 1];
    expect(rows).toHaveLength(25);
    expect(tab(0)).toHaveTextContent("(25)");
    expect(tab(1)).toHaveTextContent("(24)");
    expect(within(last).queryByRole("button", { name: "Add row" })).toBeNull();
    expect(within(added).getByLabelText("Acc No.")).toHaveFocus();

    // Empty row: "+" disabled; not flagged or counted yet.
    expect(within(added).getByRole("button", { name: "Add row" })).toBeDisabled();
    expect(added).not.toHaveAttribute("data-flagged");
    expect(reviewToggle()).toHaveTextContent("(3)");

    // Moving focus out of the row flags it (0.00 / 0.00).
    blurRow(added);
    expect(added).toHaveAttribute("data-flagged", "true");
    expect(reviewToggle()).toHaveTextContent("(4)");

    // Any value enables "+".
    setField(added, "Description", "New account");
    expect(within(added).getByRole("button", { name: "Add row" })).toBeEnabled();
  });

  it("does not flag a new row while focus moves between its own fields", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Add row" }));
    const added = bodyRows()[bodyRows().length - 1];
    fireEvent.blur(within(added).getByLabelText("Acc No."), { relatedTarget: within(added).getByLabelText("Description") });
    expect(added).not.toHaveAttribute("data-flagged");
  });

  it("toggle snapshots flagged rows; fixed rows stay visible and stay on at 0", () => {
    setup();
    fireEvent.click(reviewToggle());
    expect(reviewToggle()).toHaveAttribute("aria-pressed", "true");
    expect(reviewToggle()).toHaveTextContent("Show all rows (24)");
    expect(reviewToggle()).toHaveClass("import-tb-review-toggle--on");
    expect(bodyRows()).toHaveLength(3);

    setField(rowByDesc("Terminal Fees"), "Credit", "0");
    setField(rowByDesc("Cross Check"), "Debit", "10");
    setField(rowByDesc("MISC:CORTISANE (20) LINDEN FLOWERS"), "Debit", "5");
    expect(bodyRows()).toHaveLength(3);
    expect(bodyRows().every(r => !r.hasAttribute("data-flagged"))).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(reviewToggle()).toHaveAttribute("aria-pressed", "true");
    expect(reviewToggle()).toBeEnabled();

    // Rows added while on stay visible.
    fireEvent.click(screen.getByRole("button", { name: "Add row" }));
    blurRow(bodyRows()[3]);
    expect(bodyRows()).toHaveLength(4);

    // Off with nothing flagged except the new row; fix it → disabled, still rendered.
    setField(bodyRows()[3], "Debit", "1");
    fireEvent.click(reviewToggle());
    expect(bodyRows()).toHaveLength(25);
    expect(reviewToggle()).toHaveTextContent("Show rows to review (0)");
    expect(reviewToggle()).toBeDisabled();
  });

  it("clears selection when the toggle or year changes", () => {
    setup();
    fireEvent.click(within(rowByDesc("BANK TD")).getByRole("checkbox"));
    expect(screen.getByRole("button", { name: "Delete (1)" })).toBeInTheDocument();
    fireEvent.click(reviewToggle());
    expect(screen.queryByRole("button", { name: /^Delete \(/ })).toBeNull();
    fireEvent.click(reviewToggle());

    fireEvent.click(within(rowByDesc("BANK TD")).getByRole("checkbox"));
    fireEvent.click(tab(1));
    expect(screen.queryByRole("button", { name: /^Delete \(/ })).toBeNull();
  });

  it("deletes an account from all years after confirmation", () => {
    setup();
    fireEvent.click(within(rowByDesc("BANK TD")).getByRole("button", { name: "Delete row" }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("Delete account?");
    expect(dialog).toHaveTextContent("This removes the account from all years in this import.");
    confirmDialog();
    for (let i = 0; i < 3; i++) expect(tab(i)).toHaveTextContent("(23)");
    expect(bodyRows().some(r => (within(r).getByLabelText("Description") as HTMLInputElement).value === "BANK TD")).toBe(false);
  });

  it("bulk deletes and keeps toolbar order", () => {
    setup();
    fireEvent.click(within(rowByDesc("BANK TD")).getByRole("checkbox"));
    fireEvent.click(within(rowByDesc("Petty Cash")).getByRole("checkbox"));
    const toolbarButtons = screen
      .getAllByRole("button")
      .map(b => b.textContent?.trim())
      .filter(t => t && /Show rows|Delete|Upload/.test(t));
    expect(toolbarButtons).toEqual(["Show rows to review (3)", "Delete (2)", "Delete Draft", "Upload"]);
    fireEvent.click(screen.getByRole("button", { name: "Delete (2)" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Delete 2 accounts?");
    confirmDialog();
    expect(tab(1)).toHaveTextContent("(22)");
  });

  it("disables delete on the last remaining row", () => {
    setup();
    fireEvent.click(screen.getByLabelText("Select all rows"));
    fireEvent.click(screen.getByRole("button", { name: "Delete (24)" }));
    confirmDialog();
    const rows = bodyRows();
    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByRole("button", { name: "Delete row" })).toBeDisabled();
    expect(within(rows[0]).getByRole("button", { name: "Add row" })).toBeDisabled();
  });

  it("Delete Draft restores sample data and resets the toggle", () => {
    setup();
    fireEvent.click(within(rowByDesc("BANK TD")).getByRole("button", { name: "Delete row" }));
    confirmDialog();
    fireEvent.click(reviewToggle());
    fireEvent.click(screen.getByRole("button", { name: "Delete Draft" }));
    expect(tab(0)).toHaveTextContent("(24)");
    expect(reviewToggle()).toHaveAttribute("aria-pressed", "false");
    expect(bodyRows()).toHaveLength(24);
  });

  it("Import TB is never blocked and shows the toast", () => {
    const { onImport } = setup();
    const importBtn = screen.getByRole("button", { name: /Import TB/ });
    expect(importBtn).toBeEnabled();
    fireEvent.click(importBtn);
    expect(toastSuccess).toHaveBeenCalledWith("Trial balance sent for grouping and mapping");
    expect(onImport).toHaveBeenCalled();
  });
});
