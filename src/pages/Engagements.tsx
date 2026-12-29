import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Search, ListFilter, Pencil, Trash2, Download, Plus, Briefcase, Loader, CheckCircle2, Archive, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEngagements } from "@/store/EngagementsContext";
import { getEngagementMeta, type EngagementRecord } from "@/store/engagementsStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Layout } from "@/components/Layout";
import { StyledCard } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { accountingProviders } from "@/lib/accountingProviders";
import { getClientSourceIntegration, getEngagementSourceIntegration, sourceLabel, type ClientSourceIntegration } from "@/lib/clientSource";
import { DEMO_USER_INITIALS } from "@/lib/demoUser";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import { cn } from "@/lib/utils";
import { SHOW_REGION_LABELS, SHOW_MULTI_OFFICE, activeFirmIdOrMain } from "@/lib/featureFlags";

function Highlight({ text, query }: { text: string; query: string }) {
 if (!query.trim()) return <>{text}</>;
 const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
 const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
 return (
 <>
 {parts.map((part, i) =>
 part.toLowerCase() === query.toLowerCase() ? (
 <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 text-yellow-900 dark:text-yellow-100 rounded-sm px-0.5 not-italic">{part}</mark>
 ) : (
 <span key={i}>{part}</span>
 )
 )}
 </>
 );
}

function getActiveFirm() {
  try {
    const profiles = JSON.parse(localStorage.getItem("firmProfiles") || "[]");
    const id = activeFirmIdOrMain(localStorage.getItem("activeFirmId"));
    return profiles.find((f: { id: string; region: string; name: string }) => f.id === id) as { id: string; region: "ca" | "us"; name: string } ?? { id: "firm-ca-1", region: "ca" as const, name: "Maple Grove Accounting PC" };
  } catch {
    return { id: "firm-ca-1", region: "ca" as const, name: "Maple Grove Accounting PC" };
  }
}

// The pre-loaded demo engagement can't be deleted
const DEMO_ENGAGEMENT_ID = "AUD-NPM-Dec312025";

const OWNER_FILTERS = ["All Engagements", "Created by me"];

// In the platform's order
const STATUSES = ["In Progress", "Completed", "New", "Archived"];

const PAGE_SIZES = [10, 25, 50];

const STATUS_BADGES: Record<string, { variant: BadgeProps["variant"]; className?: string }> = {
 New: { variant: "new" },
 "In Progress": { variant: "inProgress" },
 Completed: { variant: "completed", className: "border-slate-400 bg-slate-100 text-slate-700" },
 Archived: { variant: "archived", className: "border-dashed border-slate-400 bg-white text-slate-500" },
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Partial Year" when the engagement was saved with a partial period, or with dates covering less than a year. */
function getPeriodType(id: string): "Full Year" | "Partial Year" {
 const { auditPeriodType, periodStart, periodEnd } = getEngagementMeta(id);
 if (auditPeriodType) return auditPeriodType === "Full Year" ? "Full Year" : "Partial Year";
 const days = periodStart && periodEnd ? (Date.parse(periodEnd) - Date.parse(periodStart)) / DAY_MS : NaN;
 // 52-week fiscal years are full years too
 return days < 360 ? "Partial Year" : "Full Year";
}

/** The source saved on the engagement. The seeded engagements have none saved, so they show their client's connection. */
function getDataSource(engagement: EngagementRecord): { provider: ClientSourceIntegration; broken: boolean } {
 const { id, client } = engagement;
 const meta = getEngagementMeta(id);
 const saved = getEngagementSourceIntegration(id, client);
 const hasSaved = saved !== "unknown" && (saved !== null || !!meta.dataSource || !!meta.yearDataSources);
 const provider = hasSaved ? saved : getClientSourceIntegration(client);
 return { provider, broken: provider === "xero" && getXeroConnectionState(client) === "broken" };
}

const StatusBadge = ({ status }: { status: string }) => {
 const { variant, className } = STATUS_BADGES[status] ?? { variant: "notStarted" };
 return <Badge variant={variant} className={cn("py-0.5 leading-4", className)}>{status}</Badge>;
};

const DataSourceBadge = ({ provider, broken }: { provider: ClientSourceIntegration; broken: boolean }) => (
 <span
 title={broken ? "Connection broken" : undefined}
 className={cn("inline-flex h-8 w-[100px] items-center justify-center gap-1.5 rounded-[10px] border bg-card align-middle", provider === "quickbooks" && "dark:bg-[hsl(var(--m3-inverse-surface))]", broken ? "border-destructive" : "border-border")}
 >
 {provider === "quickbooks" ? (
 <img src={accountingProviders.quickbooks.badgeLogo} alt="QuickBooks" className="h-[18px]" />
 ) : provider ? (
 <>
 <img src={accountingProviders[provider].logo} alt="" className="h-5 w-5 object-contain" />
 <span className="text-xs font-semibold text-foreground">{sourceLabel(provider)}</span>
 </>
 ) : (
 <span className="text-foreground">CSV</span>
 )}
 {broken && <span className="sr-only">(connection broken)</span>}
 </span>
);

const RowAction = ({ label, ariaLabel, onClick, className, children }: { label: string; ariaLabel: string; onClick: () => void; className?: string; children: React.ReactNode }) => (
 <Tooltip>
 <TooltipTrigger asChild>
 <Button variant="ghost" size="icon-sm" aria-label={ariaLabel} className={cn("[&_svg]:size-[18px]", className)} onClick={onClick}>
 {children}
 </Button>
 </TooltipTrigger>
 <TooltipContent>{label}</TooltipContent>
 </Tooltip>
);

/** The Status column's filter: nothing checked shows every status. */
const StatusFilter = ({ selected, onChange }: { selected: string[]; onChange: (statuses: string[]) => void }) => (
 <Popover>
 <PopoverTrigger asChild>
 <button
 type="button"
 aria-label={selected.length ? `Filter by status, ${selected.length} selected` : "Filter by status"}
 className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", selected.length ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-muted-foreground")}
 >
 <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </PopoverTrigger>
 <PopoverContent align="start" className="w-auto min-w-[150px] p-3" aria-label="Filter by status">
 <div className="flex justify-end">
 <Button variant="link" className="h-6 px-1 text-xs disabled:text-muted-foreground" disabled={selected.length === 0} onClick={() => onChange([])}>Clear All</Button>
 </div>
 {STATUSES.map(status => (
 <label key={status} className="flex cursor-pointer items-center gap-2.5 px-1 py-1.5 text-[0.875rem] font-medium text-foreground">
 <Checkbox checked={selected.includes(status)} onCheckedChange={checked => onChange(checked ? [...selected, status] : selected.filter(s => s !== status))} />
 {status}
 </label>
 ))}
 </PopoverContent>
 </Popover>
);

type EngagementRow = EngagementRecord & { periodType: string; dataSource: ReturnType<typeof getDataSource> };

// Table columns in the platform's order. Actions (last) isn't sortable and is rendered separately.
type EngagementColumn = {
 id: string;
 label: string;
 /** Share of the table width */
 width: string;
 sortValue: (row: EngagementRow) => string | number;
};

const COLUMNS: EngagementColumn[] = [
 { id: "engagementId", label: "Engagement ID", width: "11.8%", sortValue: row => row.id },
 { id: "clientName", label: "Client Name", width: "12.3%", sortValue: row => row.client },
 { id: "type", label: "Type", width: "8.9%", sortValue: row => row.type },
 { id: "yearEnd", label: "Period/Year End Date", width: "8.9%", sortValue: row => Date.parse(row.yearEnd) || 0 },
 { id: "periodType", label: "Period Type", width: "8.9%", sortValue: row => row.periodType },
 { id: "dataSource", label: "Data Source", width: "12.6%", sortValue: row => sourceLabel(row.dataSource.provider) },
 { id: "status", label: "Status", width: "10%", sortValue: row => row.status },
 { id: "dateCreated", label: "Date Created", width: "14%", sortValue: row => Date.parse(row.dateCreated) || 0 },
];

const compare = (a: string | number, b: string | number) =>
 typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });

/** First two pages, the last one and those around the current page, with "…" for the gaps. */
function getPageNumbers(current: number, total: number): (number | "…")[] {
 const pages = [...new Set([1, 2, current - 1, current, current + 1, total])].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
 return pages.flatMap((n, i) => {
 const gap = i > 0 ? n - pages[i - 1] : 1;
 // A gap of one page shows that page instead of "…"
 return gap === 1 ? [n] : gap === 2 ? [n - 1, n] : ["…" as const, n];
 });
}

export default function Engagements() {
 const navigate = useNavigate();
 const { engagements, deleteEngagement } = useEngagements();
 useSourceConnectionUpdates();
 const [searchQuery, setSearchQuery] = useState("");
 const [ownerFilter, setOwnerFilter] = useState(OWNER_FILTERS[0]);
 const [statuses, setStatuses] = useState<string[]>([]);
 const [sort, setSort] = useState<{ id: string; descending: boolean } | null>(null);
 const [page, setPage] = useState(1);
 const [pageSize, setPageSize] = useState(25);
 const [activeFirm, setActiveFirm] = useState(getActiveFirm);
 useEffect(() => {
 const handler = () => setActiveFirm(getActiveFirm());
 window.addEventListener("firmSwitched", handler);
 return () => window.removeEventListener("firmSwitched", handler);
 }, []);

 const firmEngagements = engagements.filter(e => (e.client === "Harbor Freight Logistics LLC" ? "us" : "ca") === activeFirm.region);
 const countOf = (...statuses: string[]) => firmEngagements.filter(e => statuses.includes(e.status)).length;
 const stats = [
 { label: "Engagements", value: firmEngagements.length, icon: Briefcase },
 { label: "New/In Progress", value: countOf("New", "In Progress"), icon: Loader },
 { label: "Completed", value: countOf("Completed"), icon: CheckCircle2 },
 { label: "Archived", value: countOf("Archived"), icon: Archive },
 ];

 const query = searchQuery.trim().toLowerCase();
 const rows: EngagementRow[] = firmEngagements
 .filter(e => ownerFilter === OWNER_FILTERS[0] || e.createdBy === DEMO_USER_INITIALS)
 .filter(e => statuses.length === 0 || statuses.includes(e.status))
 .filter(e => e.client?.toLowerCase().includes(query) || e.id?.toLowerCase().includes(query))
 .map(e => ({ ...e, periodType: getPeriodType(e.id), dataSource: getDataSource(e) }));

 const sortColumn = COLUMNS.find(col => col.id === sort?.id);
 if (sort && sortColumn) {
 rows.sort((a, b) => compare(sortColumn.sortValue(a), sortColumn.sortValue(b)) * (sort.descending ? -1 : 1));
 }

 const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
 const currentPage = Math.min(page, totalPages);
 const firstIndex = (currentPage - 1) * pageSize;
 const pageRows = rows.slice(firstIndex, firstIndex + pageSize);

 const toggleSort = (id: string) => {
 setSort(prev => ({ id, descending: prev?.id === id && !prev.descending }));
 setPage(1);
 };

 const handleDelete = (id: string) => {
 if (id === DEMO_ENGAGEMENT_ID) {
 toast.error("Demo engagement cannot be deleted.");
 return;
 }
 deleteEngagement(id);
 toast.success(`Engagement ${id} deleted`);
 };

 // Smaller text below 1536px, so every column fits a laptop screen without scrolling sideways
 const tableText = "text-[0.875rem] 2xl:text-[1rem] font-medium";
 const headClasses = "sticky top-0 z-10 bg-muted border-b border-border h-[50px] text-left font-semibold text-foreground whitespace-nowrap";
 const cellClasses = "border-b border-border/60 h-[49px] pr-3 text-foreground whitespace-nowrap";
 const pageButtonClasses = "h-8 min-w-8 px-2 text-[0.875rem]";
 const outlinePageButtonClasses = "border-border bg-card text-link hover:border-border dark:border-border";

 return (
 <Layout title="Engagements">
 <div className="flex h-full flex-col overflow-hidden bg-background px-6 pb-6 pt-12">
 {/* Stats Cards */}
 <div className="flex flex-shrink-0 items-center gap-3">
 {stats.map(({ label, value, icon: Icon }) => (
 <div key={label} className="flex h-[70px] flex-1 cursor-default items-center gap-3 rounded-xl border border-border bg-card px-5 shadow-sm transition-shadow hover:shadow-md">
 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
 <Icon className="h-[22px] w-[22px] text-primary" strokeWidth={2} />
 </div>
 <div className="flex flex-col">
 <span className="text-xl font-bold leading-none text-primary">{value}</span>
 <span className="mt-1 whitespace-nowrap text-[13px] font-medium leading-tight text-foreground">{label}</span>
 </div>
 </div>
 ))}
 </div>

 {SHOW_MULTI_OFFICE && (
 <p className="mt-4 text-sm text-muted-foreground">
 {SHOW_REGION_LABELS && <>{activeFirm.region === "ca" ? "🇨🇦" : "🇺🇸"} </>}{activeFirm.name}{SHOW_REGION_LABELS && <> · {activeFirm.region === "ca" ? "CA-cell" : "US-cell"}</>}
 </p>
 )}

 {/* Filter, Search, Export and Create Row */}
 <div className="my-7 flex flex-shrink-0 items-center justify-between gap-3 px-1">
 <Select value={ownerFilter} onValueChange={value => { setOwnerFilter(value); setPage(1); }}>
 <SelectTrigger className="w-[220px]" aria-label="Show engagements">
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 {OWNER_FILTERS.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}
 </SelectContent>
 </Select>
 <div className="flex items-center gap-3">
 <div className="relative">
 <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground" />
 <Input placeholder="Search" aria-label="Search engagements" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setPage(1); }} className="h-9 w-[200px] pl-9 text-sm" />
 </div>
 <Button variant="secondary" className="px-2.5 text-[0.875rem]">
 <Download className="h-4 w-4" />
 Export
 </Button>
 <Button className="px-2.5 text-[0.875rem]" onClick={() => navigate("/engagements/create-new-v3")}>
 <Plus className="h-4 w-4" />
 Create Engagement
 </Button>
 </div>
 </div>

 {/* Engagements Table */}
 <StyledCard className="flex min-h-0 flex-1 flex-col overflow-hidden">
 <div className="flex-1 overflow-x-auto overflow-y-scroll">
 {/* Separate borders: collapsed ones don't travel with the sticky header */}
 <table className={cn("w-full border-separate border-spacing-0", tableText)}>
 <thead>
 <tr>
 {COLUMNS.map((col, index) => {
 const active = sort?.id === col.id;
 const SortIcon = !active ? ArrowUpDown : sort.descending ? ArrowDown : ArrowUp;
 return (
 <th key={col.id} style={{ width: col.width }} aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"} className={cn(headClasses, col.id === "yearEnd" ? "pr-1" : "pr-3", index === 0 && "pl-6 2xl:pl-10")}>
 <span className="inline-flex items-center gap-1.5 align-middle">
 <button type="button" onClick={() => toggleSort(col.id)} className="inline-flex items-center gap-1.5 rounded font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
 {col.label}
 {/* Status has its filter in place of the idle sort icon */}
 {(active || col.id !== "status") && <SortIcon className={cn("h-3 w-3 shrink-0", active ? "text-foreground" : "text-muted-foreground")} aria-hidden="true" />}
 </button>
 {col.id === "status" && <StatusFilter selected={statuses} onChange={next => { setStatuses(next); setPage(1); }} />}
 </span>
 </th>
 );
 })}
 <th className={cn(headClasses, "pr-5 text-right")}>Actions</th>
 </tr>
 </thead>
 <tbody>
 {pageRows.length === 0 && (
 <tr>
 <td colSpan={COLUMNS.length + 1} className="px-6 py-16 text-center">
 <Search className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
 <p className="text-sm font-medium text-foreground">No engagements match the current filters</p>
 <p className="mt-1 text-xs text-muted-foreground">Try adjusting your search or filter criteria</p>
 </td>
 </tr>
 )}
 {pageRows.map(row => (
 <tr key={row.id} className="transition-colors hover:bg-muted/50">
 <td className={cn(cellClasses, "pl-6 2xl:pl-10")}>
 <Link to={`/engagements/${row.id}`} className="font-medium text-link hover:underline"><Highlight text={row.id} query={searchQuery} /></Link>
 </td>
 <td className={cn(cellClasses, "max-w-[190px] truncate 2xl:max-w-[250px]")} title={row.client}><Highlight text={row.client} query={searchQuery} /></td>
 <td className={cellClasses}>{row.type}</td>
 <td className={cellClasses}>{row.yearEnd}</td>
 <td className={cellClasses}>{row.periodType}</td>
 <td className={cellClasses}><DataSourceBadge {...row.dataSource} /></td>
 <td className={cellClasses}><StatusBadge status={row.status} /></td>
 <td className={cellClasses}>{row.dateCreated}</td>
 <td className={cn(cellClasses, "pr-4")}>
 <div className="flex items-center justify-end gap-2">
 <RowAction label="Edit engagement" ariaLabel={`Edit ${row.id}`} onClick={() => navigate(`/engagements/${row.id}`)}>
 <Pencil className="text-link" />
 </RowAction>
 <RowAction label="Delete engagement" ariaLabel={`Delete ${row.id}`} className="group/delete hover:bg-destructive/10" onClick={() => handleDelete(row.id)}>
 <Trash2 className="text-destructive/40 transition-colors group-hover/delete:text-destructive group-focus-visible/delete:text-destructive" />
 </RowAction>
 </div>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </StyledCard>

 {/* Pagination */}
 <div className="mt-4 grid flex-shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-1">
 <span className="text-sm text-foreground" role="status">
 {rows.length === 0 ? "No engagements" : `Showing ${firstIndex + 1}–${firstIndex + pageRows.length} of ${rows.length} engagements`}
 </span>
 <nav aria-label="Pagination" className="flex items-center gap-2">
 <Button variant="outline" aria-label="Previous page" className={cn(pageButtonClasses, outlinePageButtonClasses)} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
 <ChevronLeft className="h-4 w-4" />
 </Button>
 {getPageNumbers(currentPage, totalPages).map((n, i) => n === "…" ? (
 <span key={`gap-${i}`} className="w-8 text-center text-sm text-foreground">...</span>
 ) : (
 <Button key={n} variant={n === currentPage ? "default" : "outline"} aria-label={`Page ${n}`} aria-current={n === currentPage ? "page" : undefined} className={cn(pageButtonClasses, n !== currentPage && outlinePageButtonClasses)} onClick={() => setPage(n)}>
 {n}
 </Button>
 ))}
 <Button variant="outline" aria-label="Next page" className={cn(pageButtonClasses, outlinePageButtonClasses)} disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
 <ChevronRight className="h-4 w-4" />
 </Button>
 </nav>
 <div className="flex items-center justify-end gap-1.5">
 <span className="whitespace-nowrap text-sm text-foreground">Items per page:</span>
 <Select value={String(pageSize)} onValueChange={value => { setPageSize(Number(value)); setPage(1); }}>
 <SelectTrigger className="h-8 w-[84px] text-[0.875rem]" aria-label="Items per page">
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 {PAGE_SIZES.map(size => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}
 </SelectContent>
 </Select>
 </div>
 </div>
 </div>
 </Layout>
 );
}
