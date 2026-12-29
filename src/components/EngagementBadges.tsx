import { Badge, type BadgeProps } from "@/components/ui/badge";
import { accountingProviders } from "@/lib/accountingProviders";
import { sourceLabel, type ClientSourceIntegration } from "@/lib/clientSource";
import { cn } from "@/lib/utils";

const STATUS_BADGES: Record<string, { variant: BadgeProps["variant"]; className?: string }> = {
 New: { variant: "new" },
 "In Progress": { variant: "inProgress" },
 Completed: { variant: "completed", className: "border-slate-400 bg-slate-100 text-slate-700" },
 Archived: { variant: "archived", className: "border-dashed border-slate-400 bg-white text-slate-500" },
};

/** An engagement's status, as on the platform's Engagements list. */
export const StatusBadge = ({ status }: { status: string }) => {
 const { variant, className } = STATUS_BADGES[status] ?? { variant: "notStarted" };
 return <Badge variant={variant} className={cn("py-0.5 leading-4", className)}>{status}</Badge>;
};

/** Where an engagement's data comes from. Red border = the connection is broken. */
export const DataSourceBadge = ({ provider, broken, className }: { provider: ClientSourceIntegration; broken?: boolean; className?: string }) => (
 <span
 title={broken ? "Connection broken" : undefined}
 className={cn("inline-flex h-8 w-[100px] items-center justify-center gap-1.5 rounded-[10px] border bg-card align-middle", provider === "quickbooks" && "dark:bg-[hsl(var(--m3-inverse-surface))]", broken ? "border-destructive" : "border-border", className)}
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
