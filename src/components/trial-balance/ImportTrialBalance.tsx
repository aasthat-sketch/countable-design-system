import { useEffect, useMemo, useRef, useState } from "react";
import type { FocusEvent } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  CircleAlert,
  FileSpreadsheet,
  Info,
  List,
  ListFilter,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  type ImportRow,
  type YearRows,
  IMPORT_TOAST,
  REVIEW_TOOLTIP_DISABLED,
  REVIEW_TOOLTIP_OFF,
  REVIEW_TOOLTIP_ON,
  buildSampleYears,
  countFlagged,
  createEmptyRow,
  deleteFromAllYears,
  formatAmountOnBlur,
  formatMoney,
  insertRowAfter,
  isFlagged,
  isRowEmpty,
  isValidAmountInput,
  reviewNoteText,
  snapshotFlaggedIds,
  sumTotals,
  updateRow,
  yearTabLabel,
} from "./importTB";

type SortDir = "none" | "asc" | "desc";

export interface ImportTrialBalanceProps {
  /** Year-end labels, current year first, e.g. ["Aug 31, 2025", "Aug 31, 2024", "Aug 31, 2023"]. */
  years: string[];
  onBack: () => void;
  /** Called after Import TB is clicked and the toast is shown. */
  onImport?: () => void;
}

export function ImportTrialBalance({ years, onBack, onImport }: ImportTrialBalanceProps) {
  const [data, setData] = useState<YearRows>(() => buildSampleYears(years));
  const [activeYear, setActiveYear] = useState(years[0]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reviewSnapshot, setReviewSnapshot] = useState<Set<string> | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("none");
  const [descFilter, setDescFilter] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const accNoRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => data[activeYear] ?? [], [data, activeYear]);
  const reviewOn = reviewSnapshot !== null;
  const flaggedCount = countFlagged(rows);
  const totals = sumTotals(rows);

  const visibleRows = useMemo(() => {
    const filter = descFilter.trim().toLowerCase();
    let list = rows.filter(r => {
      // Rows the user is still adding always stay visible.
      if (!r.touched) return true;
      if (reviewSnapshot && !reviewSnapshot.has(r.id)) return false;
      if (filter && !r.description.toLowerCase().includes(filter)) return false;
      return true;
    });
    if (sortDir !== "none") {
      const settled = list.filter(r => r.touched);
      const adding = list.filter(r => !r.touched);
      settled.sort((a, b) => {
        const c = a.accNo.localeCompare(b.accNo, undefined, { numeric: true });
        return sortDir === "asc" ? c : -c;
      });
      list = [...settled, ...adding];
    }
    return list;
  }, [rows, reviewSnapshot, descFilter, sortDir]);

  const lastVisibleId = visibleRows[visibleRows.length - 1]?.id;

  // Focus Acc No. of a freshly added row.
  useEffect(() => {
    if (!focusId) return;
    accNoRefs.current.get(focusId)?.focus();
    setFocusId(null);
  }, [focusId, data]);

  const setRows = (updater: (rows: ImportRow[]) => ImportRow[]) =>
    setData(prev => ({ ...prev, [activeYear]: updater(prev[activeYear] ?? []) }));

  const patchRow = (id: string, patch: Partial<ImportRow>) => setRows(r => updateRow(r, id, patch));

  const changeYear = (year: string) => {
    if (year === activeYear) return;
    setActiveYear(year);
    setSelected(new Set());
    if (reviewSnapshot) {
      const snap = snapshotFlaggedIds(data[year] ?? []);
      setReviewSnapshot(snap.size > 0 ? snap : null);
    }
  };

  const toggleReview = () => {
    setSelected(new Set());
    setReviewSnapshot(prev => (prev ? null : snapshotFlaggedIds(rows)));
  };

  const addRowAfter = (afterId: string) => {
    const row = createEmptyRow();
    setRows(r => insertRowAfter(r, afterId, row));
    if (reviewSnapshot) setReviewSnapshot(new Set([...reviewSnapshot, row.id]));
    setFocusId(row.id);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    setData(prev => {
      const next = deleteFromAllYears(prev, pendingDelete);
      // A year is never left without a row: bulk-deleting everything leaves one empty row to fill in.
      for (const y of Object.keys(next)) if (next[y].length === 0) next[y] = [createEmptyRow()];
      return next;
    });
    setSelected(prev => {
      const next = new Set(prev);
      pendingDelete.forEach(id => next.delete(id));
      return next;
    });
    setPendingDelete(null);
  };

  const onRowBlur = (row: ImportRow) => (e: FocusEvent<HTMLTableRowElement>) => {
    if (row.touched) return;
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return;
    patchRow(row.id, { touched: true });
  };

  const resetDraft = () => {
    setData(buildSampleYears(years));
    setSelected(new Set());
    setReviewSnapshot(null);
    setSortDir("none");
    setDescFilter("");
  };

  const handleImport = () => {
    toast.success(IMPORT_TOAST);
    onImport?.();
  };

  const handleFile = (file: File | null) => {
    if (!file) return;
    setIsUploading(true);
    setTimeout(() => {
      resetDraft();
      setIsUploading(false);
      toast.success(`${file.name} uploaded`);
    }, 1200);
  };

  const allVisibleSelected = visibleRows.length > 0 && visibleRows.every(r => selected.has(r.id));
  const someVisibleSelected = visibleRows.some(r => selected.has(r.id));
  const toggleAll = () =>
    setSelected(allVisibleSelected ? new Set() : new Set(visibleRows.map(r => r.id)));
  const toggleOne = (id: string) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const reviewDisabled = !reviewOn && flaggedCount === 0;
  const reviewTooltip = reviewOn ? REVIEW_TOOLTIP_ON : reviewDisabled ? REVIEW_TOOLTIP_DISABLED : REVIEW_TOOLTIP_OFF;
  const SortIcon = sortDir === "asc" ? ArrowUp : sortDir === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      {/* Level-1 sticky header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-1.5 border-b border-border bg-gradient-to-r from-card via-card to-secondary/20">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            aria-label="Back to trial balance"
            className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-semibold text-foreground">Import Trial Balance</h1>
        </div>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={handleImport}>
          <FileSpreadsheet className="h-4 w-4" /> Import TB
        </Button>
      </div>

      {/* Level-2 sticky sub-toolbar — year tabs + actions */}
      <div className="sticky top-[42px] z-10 bg-card px-4 py-2 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">Year End</p>
            <div className="flex" role="tablist">
              {years.map((y, i) => {
                const yearRows = data[y] ?? [];
                const active = y === activeYear;
                const hasFlags = countFlagged(yearRows) > 0;
                return (
                  <button
                    key={y}
                    role="tab"
                    aria-selected={active}
                    onClick={() => changeYear(y)}
                    className={cn(
                      "px-3 py-1.5 text-sm border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap",
                      i === 0 ? "rounded-l-md" : "-ml-px",
                      i === years.length - 1 && "rounded-r-md",
                      active
                        ? "bg-[#1C63A6] text-white border-primary z-10 relative"
                        : "border-border text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {hasFlags && (
                      <AlertTriangle
                        data-testid="tab-warning"
                        className={cn("h-3.5 w-3.5", active ? "text-white" : "text-[#C62828]")}
                      />
                    )}
                    {yearTabLabel(y, yearRows.length)}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-pressed={reviewOn}
                    disabled={reviewDisabled}
                    onClick={toggleReview}
                    className={cn("h-9 px-3 gap-2 items-center justify-center", reviewOn && "import-tb-review-toggle--on")}
                  >
                    <span className="shrink-0 flex items-center justify-center">
                      {reviewOn ? <List className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />}
                    </span>
                    <span className="whitespace-nowrap text-[12.5px] font-semibold leading-[1.3]">
                      {reviewOn ? `Show all rows (${rows.length})` : `Show rows to review (${flaggedCount})`}
                    </span>
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">{reviewTooltip}</TooltipContent>
            </Tooltip>
            {selected.size > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-destructive"
                onClick={() => setPendingDelete([...selected])}
              >
                <Trash2 className="h-4 w-4" /> Delete ({selected.size})
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={resetDraft}>Delete Draft</Button>
            <Button size="sm" className="gap-1.5" disabled={isUploading} onClick={() => fileRef.current?.click()}>
              {isUploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Upload
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls,.pdf"
              className="hidden"
              data-testid="import-file-input"
              onChange={e => { handleFile(e.target.files?.[0] ?? null); e.target.value = ""; }}
            />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto p-6">
        <p className="text-sm text-muted-foreground mb-2">
          Upload trial balance data from desktop-based accounting software for one or multiple years. Review and edit the accounts below, then click Import TB. Grouping and mapping happen automatically after import.
        </p>
        <p className="text-sm text-link mb-4 flex items-start gap-1.5">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <em>Note: If results are not as expected, ensure your file has accurate headers with Acc No., Description, Debit, and Credit details and import again.</em>
        </p>

        {flaggedCount > 0 && (
          <div className="import-tb-review-note mb-4" role="status">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{reviewNoteText(flaggedCount)}</span>
          </div>
        )}

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted border-b border-border">
                <th className="px-3 py-3 w-10">
                  <Checkbox
                    aria-label="Select all rows"
                    checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
                    onCheckedChange={toggleAll}
                  />
                </th>
                <th className="text-left px-3 py-3 text-xs font-semibold text-foreground whitespace-nowrap w-40">
                  <span className="inline-flex items-center gap-1">
                    Acc No.
                    <button
                      aria-label="Sort by Acc No."
                      onClick={() => setSortDir(d => (d === "none" ? "asc" : d === "asc" ? "desc" : "none"))}
                      className={cn("p-0.5 rounded hover:bg-background/60", sortDir === "none" ? "text-muted-foreground" : "text-[#1C63A6]")}
                    >
                      <SortIcon className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </th>
                <th className="text-left px-3 py-3 text-xs font-semibold text-foreground whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    Description
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          aria-label="Filter Description"
                          className={cn("p-0.5 rounded hover:bg-background/60", descFilter ? "text-[#1C63A6]" : "text-muted-foreground")}
                        >
                          <ListFilter className="h-3.5 w-3.5" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-64 p-2">
                        <Input
                          autoFocus
                          placeholder="Filter description"
                          value={descFilter}
                          onChange={e => { setDescFilter(e.target.value); setSelected(new Set()); }}
                          className="h-8 text-sm"
                        />
                      </PopoverContent>
                    </Popover>
                  </span>
                </th>
                <th className="text-right px-3 py-3 text-xs font-semibold text-foreground whitespace-nowrap w-40">Debit</th>
                <th className="text-right px-3 py-3 text-xs font-semibold text-foreground whitespace-nowrap w-40">Credit</th>
                <th className="text-left px-3 py-3 text-xs font-semibold text-foreground whitespace-nowrap w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(row => {
                const flagged = isFlagged(row);
                const isLast = row.id === lastVisibleId;
                const addDisabled = isRowEmpty(row);
                const deleteDisabled = rows.length <= 1;
                const amountClass = cn("h-8 text-sm text-right", flagged && "import-tb-amount--flagged");
                return (
                  <tr
                    key={row.id}
                    data-testid={`row-${row.id}`}
                    data-flagged={flagged || undefined}
                    className="border-b border-border last:border-b-0"
                    onBlur={onRowBlur(row)}
                  >
                    <td className="px-3 py-1.5">
                      <Checkbox
                        aria-label={`Select ${row.description || row.accNo || "row"}`}
                        checked={selected.has(row.id)}
                        onCheckedChange={() => toggleOne(row.id)}
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <Input
                        aria-label="Acc No."
                        ref={el => { if (el) accNoRefs.current.set(row.id, el); else accNoRefs.current.delete(row.id); }}
                        value={row.accNo}
                        onChange={e => patchRow(row.id, { accNo: e.target.value })}
                        className="h-8 text-sm"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <Input
                        aria-label="Description"
                        value={row.description}
                        onChange={e => patchRow(row.id, { description: e.target.value })}
                        className="h-8 text-sm"
                      />
                    </td>
                    {(["debit", "credit"] as const).map(field => (
                      <td key={field} className="px-3 py-1.5">
                        <Input
                          aria-label={field === "debit" ? "Debit" : "Credit"}
                          inputMode="decimal"
                          value={row[field]}
                          onChange={e => {
                            if (isValidAmountInput(e.target.value)) patchRow(row.id, { [field]: e.target.value });
                          }}
                          onBlur={e => patchRow(row.id, { [field]: formatAmountOnBlur(e.target.value) })}
                          className={amountClass}
                        />
                      </td>
                    ))}
                    <td className="px-3 py-1.5">
                      <div className="flex items-center justify-start gap-1.5">
                        <button
                          type="button"
                          aria-label="Delete row"
                          className="import-tb-action-btn import-tb-action-btn--delete"
                          disabled={deleteDisabled}
                          onClick={() => setPendingDelete([row.id])}
                        >
                          <Trash2 size={15} />
                        </button>
                        {isLast && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="inline-flex">
                                <button
                                  type="button"
                                  aria-label="Add row"
                                  className="import-tb-action-btn"
                                  disabled={addDisabled}
                                  onClick={() => addRowAfter(row.id)}
                                >
                                  <Plus size={15} />
                                </button>
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                              {addDisabled ? "Fill in this row before adding another." : "Add row"}
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-muted border-t border-border">
                <td className="px-3 py-2.5" colSpan={3}>
                  <span className="text-sm font-semibold text-foreground">Total</span>
                </td>
                <td className="px-6 py-2.5 text-right font-semibold text-foreground whitespace-nowrap" data-testid="total-debit">
                  {formatMoney(totals.debit)}
                </td>
                <td className="px-6 py-2.5 text-right font-semibold text-foreground whitespace-nowrap" data-testid="total-credit">
                  {formatMoney(totals.credit)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <AlertDialog open={pendingDelete !== null} onOpenChange={open => { if (!open) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete && pendingDelete.length > 1 ? `Delete ${pendingDelete.length} accounts?` : "Delete account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>This removes the account from all years in this import.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ImportTrialBalance;
