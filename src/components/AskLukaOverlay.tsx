import { useState, useCallback, useRef, useEffect, useId, useLayoutEffect, useMemo, Fragment, forwardRef } from "react";
import { setLukaOpen, subscribeLukaConfig } from "@/lib/lukaOpenStore";
import { getPBCRequestByThread } from "@/lib/pbcRequestStore";
import { loadEngagements, getEngagementMeta } from "@/store/engagementsStore";

import LukaActivityPanel, { type ActivityEntry } from "@/components/luka/LukaActivityPanel";
import quickbooksLogo from "@/assets/quickbooks-intuit-logo.png";
import xeroLogo from "@/assets/xero-logo.png";
import xeroIcon from "@/assets/xero-logo.svg";
import { loadClients } from "@/data/clientsData";
import { XeroReauthContent } from "@/components/XeroReauthContent";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { findEngagement } from "@/lib/engagementClient";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import quickbooksIcon from "@/assets/quickbooks-icon.svg";
import { motion, AnimatePresence, useReducedMotion, useIsPresent } from "framer-motion";
import {
 Tooltip,
 TooltipContent,
 TooltipTrigger,
 TooltipProvider,
 LukaTip,
} from "@/components/luka/LukaTooltip";
import WorkspaceView from "@/components/luka/workspace/WorkspaceView";
import { WorkspaceEmptyState } from "@/components/luka/workspace/WorkspaceCycle";
import { WorkspacePanelList, WorkspacePanelTop } from "@/components/luka/workspace/WorkspaceSidebar";
import { LukaDeleteDialog } from "@/components/luka/LukaDeleteDialog";
import { useWorkspaces, type WorkspaceEngagement } from "@/components/luka/workspace/useWorkspaces";
import AddEngagementModal from "@/components/luka/workspace/AddEngagementModal";
import EngagementWorkspaceShell from "@/components/luka/workspace/EngagementWorkspaceShell";
import LukaSettingsOverlay from "@/components/luka/LukaSettingsOverlay";
import LukaSearchDialog, { type LukaSearchItem, type LukaSearchAction } from "@/components/luka/LukaSearchDialog";
import ReconciliationFlow from "@/components/luka/reconciliation/ReconciliationFlow";
import TaxPayableFlow from "@/components/luka/TaxPayableFlow";
import { PBCRequestFlow } from "@/components/luka/PBCRequestFlow";
import { RichTextToolbar } from "@/components/RichTextToolbar";
import {
 X,
 Copy,
 Menu,
 Minus,
 Maximize2,
 Minimize2,
 ExternalLink,
 Zap,
 Plus,
 Mic,
 Send,
 MessageSquare,
 MessagesSquare,
 ArrowUp,
 Briefcase,
 Building2,
 CirclePlus,
 Layers,
 Search,
 ListFilter,
 ChevronDown,
 PlusCircle,
 Pin,
 ChevronsLeft,
 Database,
 Wand2,
 Loader2,
 CircleDashed,
 Check,
 Upload,
 GitBranch,
 Globe,
 MessageCircle,
 Settings,
 CheckCircle2,
 Circle,
 ArrowRight,
 Smartphone,
 FileSpreadsheet,
 Pencil,
 FileText,
 PanelLeftClose,
 PanelLeft,
 Clock,
 HelpCircle,
 Download,
 Square,
 ThumbsUp,
 ThumbsDown,
 Volume2,
 Flag,
 Share,
 Link2,
 Trash2,
 Bookmark,
 BookmarkCheck,
 PanelRight,
 Lock,
 Bold,
 Italic,
 AlignLeft,
 AlignCenter,
 AlignRight,
 Hash,
 PaintBucket,
 Grid2x2,
 SquareDashed,
 Undo2,
 Sparkles,
 Gauge,
 SquareArrowOutUpRight,
 Info,
 Columns2,
 PanelRightClose,
 Expand,
 Shrink,
 FileX,
 RotateCw,
 AlertCircle,
 ChevronLeft,
 Save as SaveIcon,
 ChevronRight,
 Scale,
 FileSearch,
 NotebookPen,
} from "lucide-react";
import "@/components/luka/luka-alive.css";
import {
 setLukaWindow,
 isLukaStandalone,
 LUKA_POPOUT_PATH,
 subscribeLukaRestore,
 LUKA_POPOUT_PARAM,
 LUKA_POPOUT_KEY,
 type LukaStatus,
} from "@/lib/lukaOpenStore";
import EditMenuDropdown from "@/components/luka/workspace/EditMenuDropdown";
import { useLukaFeature } from "@/components/luka/featureFlags";
import { LUKA_EXTRAS, lukaSwitchVariant, lukaUsageVariant } from "@/components/luka/lukaFlags";
import { getLukaPrefs, subscribeLukaPrefs, panelChatPct } from "@/components/luka/lukaPrefs";
import { getLukaDev, subscribeLukaDev } from "@/components/luka/lukaDev";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getLukaUsage, usageLevelOf, fmtCount, plural, LUKA_BILLING_ROUTE } from "@/components/luka/lukaUsage";
import { useNavigate } from "react-router-dom";
import { LukaComposer } from "@/components/luka/composer/LukaComposer";
import { LukaMenu, LukaMenuTrigger, LukaMenuContent, LukaMenuItem, LukaMenuSub, LukaMenuSubTrigger, LukaMenuSubContent, LukaMenuSeparator, LukaMenuLabel, LukaPopoverContent, LukaMenuRowBody, lukaMenuMotion } from "@/components/luka/LukaMenu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/* ── Interfaces (preserved from design system for backward compat) ── */

interface FillSummary {
 filledCount: number;
 totalCount: number;
 skippedItems: Array<{ sectionTitle: string; questionText: string }>;
}

export interface AllTemplateSummary {
 templates: Array<{ name: string; code?: string; filledCount: number; totalCount: number; section?: string }>;
 totalFilled: number;
 totalFields: number;
 engagementLabel?: string;
}

export interface AutoFillProgressItem {
 code: string;
 label: string;
 status: 'pending' | 'running' | 'done';
 filledCount?: number;
 totalCount?: number;
}

interface AskLukaOverlayProps {
 open: boolean;
 onOpenChange: (open: boolean) => void;
 initialQuery?: string;
 autoFillMode?: boolean;
 checklistLabel?: string;
 engagementLabel?: string;
 autoFillSources?: string[];
 onAutoFillConfirmed?: () => void;
 onAutoFillAll?: () => void;
 summaryMode?: boolean;
 fillSummary?: FillSummary;
 allTemplateSummary?: AllTemplateSummary;
 autoFillProgress?: AutoFillProgressItem[];
 nextChecklistLabel?: string;
 onNavigateNext?: () => void;
 onOpenEngagementSheet?: () => void;
 engagementOverviewMode?: boolean;
 onStartSectionBySection?: () => void;
 initialTab?: "threads" | "workspace";
 initialWorkspaceEngagement?: WorkspaceEngagement;
 pap501Mode?: boolean;
 pap501IsRegenerate?: boolean;
 pap501Sources?: string[];
 onPap501Accept?: () => void;
 currentEngagementId?: string;
 currentChecklistKey?: string;
 initialAiMessage?: string;
 initialAiMessagePrompts?: string[];
 onAutoFillFromThread?: () => void;
}

const quickPrompts = [
 "/Variance Analysis",
 "/Account Reconciliation",
 "/Bank Reconciliation",
 "/Capital Asset Amortization",
];

type ThreadStatus = "working" | "ready" | "needs-input";
type SelectedEngagement = { client: string; id: string; yearEnd: string; status: string } | null;
/** The client whose Xero connection has to be reauthorized before Luka goes on. */
interface XeroGate {
 clientName: string;
 /** Set when choosing an engagement brought this up. Leaving without an answer goes back to `previous`. */
 chosen?: { previous: SelectedEngagement };
 /** The engagement selected while this is asked: selecting another takes it away. null = whichever is selected. */
 whileSelected: string | undefined | null;
 onApproved?: () => void;
}
type ThreadItem = { id: string; name: string; eng: string; status?: ThreadStatus; createdAt: Date; lastActivityAt: Date };

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);

// Demo data only: monthly credit usage for the Usage row and thread details.
const MONTHLY_CREDITS = 1000;
const USED_CREDITS = 250;
const CREDITS_RESET = "Jan 1";
const THREAD_CREDITS: Record<string, number> = { r0: 6, r1: 3, p1: 4, tbm: 9 };
const threadCredits = (id: string) => THREAD_CREDITS[id] ?? 1 + ([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 8);
const fmtCredits = (n: number) => `${n.toLocaleString("en-US")} credit${n === 1 ? "" : "s"}`;
const fmtDateTime = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + ", " +
  d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// Demo data only: engagement IDs and live statuses for the thread list.
const initialPinnedThreads: ThreadItem[] = [
 { id: "p1", name: "Capital Asset Amortization", eng: "AUD-NPM-Dec312025", status: "working", createdAt: new Date(2026, 4, 28, 9, 14), lastActivityAt: hoursAgo(2) },
 { id: "p2", name: "Generate Variance Analysis", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 26, 15, 42), lastActivityAt: hoursAgo(26) },
 { id: "p3", name: "Summarise Uploaded Report", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 22, 11, 5), lastActivityAt: hoursAgo(9 * 24) },
];

const initialRecentThreads: ThreadItem[] = [
 { id: "tbm", name: "Trial balance mapping FY2025", eng: "AUD-NPM-Dec312025", status: "needs-input", createdAt: new Date(2026, 11, 8, 9, 40), lastActivityAt: hoursAgo(0.4) },
 { id: "r0", name: "Bank Reconciliation: October 2026", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 10, 2, 10, 15), lastActivityAt: hoursAgo(1) },
 { id: "r1", name: "Run Client Health Check", eng: "AUD-US-Dec312024", status: "working", createdAt: new Date(2026, 4, 30, 8, 21), lastActivityAt: hoursAgo(2) },
 { id: "r2", name: "Aged AR Analysis", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 29, 17, 3), lastActivityAt: hoursAgo(3 * 24) },
 { id: "r3", name: "Generate Trial Balance", eng: "COM-CON-Dec312024", createdAt: new Date(2026, 4, 29, 10, 47), lastActivityAt: hoursAgo(6 * 24) },
 { id: "r4", name: "Amortization schedule FY2024", eng: "COM-CON-Dec312024", createdAt: new Date(2026, 4, 28, 14, 12), lastActivityAt: hoursAgo(12 * 24) },
 { id: "r5", name: "Summarise Q3 management report", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 27, 9, 33), lastActivityAt: hoursAgo(18 * 24) },
 { id: "r6", name: "Bank To Trial Balance", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 26, 16, 58), lastActivityAt: hoursAgo(24 * 24) },
 { id: "r7", name: "Account Reconciliation", eng: "COM-PSP-Dec312023", createdAt: new Date(2026, 4, 25, 13, 24), lastActivityAt: hoursAgo(98) },
 { id: "r8", name: "Notes from the trial balance", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 24, 11, 9), lastActivityAt: hoursAgo(40 * 24) },
 { id: "r9", name: "HST reconciliation Q3", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 23, 9, 0), lastActivityAt: hoursAgo(42 * 24) },
 { id: "r10", name: "Accrued liabilities review", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 22, 12, 17), lastActivityAt: hoursAgo(44 * 24) },
 { id: "r11", name: "Fixed asset additions FY2025", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 21, 15, 34), lastActivityAt: hoursAgo(46 * 24) },
 { id: "r12", name: "Prepaid expenses roll-forward", eng: "COM-CON-Dec312024", createdAt: new Date(2026, 4, 20, 10, 51), lastActivityAt: hoursAgo(48 * 24) },
 { id: "r13", name: "Payroll remittances check", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 19, 13, 8), lastActivityAt: hoursAgo(50 * 24) },
 { id: "r14", name: "Inventory count variances", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 18, 16, 25), lastActivityAt: hoursAgo(52 * 24) },
 { id: "r15", name: "Revenue cut-off testing", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 17, 11, 42), lastActivityAt: hoursAgo(54 * 24) },
 { id: "r16", name: "Deferred revenue schedule", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 16, 14, 59), lastActivityAt: hoursAgo(56 * 24) },
 { id: "r17", name: "Related party transactions", eng: "COM-PSP-Dec312023", createdAt: new Date(2026, 4, 15, 9, 16), lastActivityAt: hoursAgo(58 * 24) },
 { id: "r18", name: "Long-term debt covenants", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 14, 12, 33), lastActivityAt: hoursAgo(60 * 24) },
 { id: "r19", name: "Accounts payable ageing", eng: "COM-CON-Dec312024", createdAt: new Date(2026, 4, 13, 15, 50), lastActivityAt: hoursAgo(62 * 24) },
 { id: "r20", name: "Bank confirmations follow-up", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 12, 10, 7), lastActivityAt: hoursAgo(64 * 24) },
 { id: "r21", name: "Capital lease classification", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 11, 13, 24), lastActivityAt: hoursAgo(66 * 24) },
 { id: "r22", name: "Shareholder loan balances", eng: "COM-PSP-Dec312023", createdAt: new Date(2026, 4, 10, 16, 41), lastActivityAt: hoursAgo(68 * 24) },
 { id: "r23", name: "Income tax provision FY2025", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 9, 11, 58), lastActivityAt: hoursAgo(70 * 24) },
 { id: "r24", name: "Materiality calculation", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 8, 14, 15), lastActivityAt: hoursAgo(72 * 24) },
 { id: "r25", name: "Subsequent events review", eng: "AUD-SL-Mar312024", createdAt: new Date(2026, 4, 7, 9, 32), lastActivityAt: hoursAgo(74 * 24) },
 { id: "r26", name: "Going concern assessment", eng: "COM-CON-Dec312024", createdAt: new Date(2026, 4, 6, 12, 49), lastActivityAt: hoursAgo(76 * 24) },
 { id: "r27", name: "Journal entry testing", eng: "AUD-NPM-Dec312025", createdAt: new Date(2026, 4, 5, 15, 6), lastActivityAt: hoursAgo(78 * 24) },
 { id: "r28", name: "Allowance for doubtful accounts", eng: "AUD-US-Dec312024", createdAt: new Date(2026, 4, 4, 10, 23), lastActivityAt: hoursAgo(80 * 24) },
];

const formatRelative = (d: Date) => {
 const mins = Math.round((Date.now() - d.getTime()) / 60_000);
 if (mins < 1) return "just now";
 if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
 const hrs = Math.round(mins / 60);
 if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
 const days = Math.round(hrs / 24);
 if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
 return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

/* ── Demo conversation (UI only, no real APIs) ── */
// versions are newest first: versions[0] is the latest
// source "luka": generated by Luka, editable in the preview; otherwise a read-only source document
type DemoFile = { name: string; versions: string[]; pages: number; type: string; uploaded: string; engagement: string; source?: "luka" };
type DemoReply = { intro: string; cols: string[]; rows: string[][]; source: string; file?: DemoFile };

type DemoMsg =
 | { role: "user"; text: string; refs?: string[]; at?: number }
 | { role: "luka"; reply: DemoReply; workedFor: number }
 | { role: "stopped"; after: number; ran?: number }
 | { role: "tbmap" };

const demoReplyFor = (prompt: string, eng: string): DemoReply => {
 const p = prompt.toLowerCase();
 const src = (what: string) => `Source: ${what}${eng ? ` · ${eng}` : ""}`;
 if (/reconcil|bank/.test(p))
 return {
 intro: "Bank reconciles to the GL with one timing difference left to clear.",
 cols: ["Item", "Bank", "GL", "Difference"],
 rows: [["Closing balance", "$482,310", "$478,960", "$3,350"], ["Outstanding cheques", "($3,350)", "-", "($3,350)"], ["Adjusted balance", "$478,960", "$478,960", "$0"]],
 source: src("Bank statement Dec 2025, GL 1010"),
 };
 if (/review|draft fs|financial statement/.test(p))
 return {
 intro: "I reviewed the draft and found 3 items worth a look before sign-off.",
 cols: ["Area", "Finding", "Severity"],
 rows: [["Revenue", "Up 18% vs prior year, no note", "Medium"], ["Accruals", "Payroll accrual missing for Dec 31", "High"], ["Notes", "Related-party note references 2023", "Low"]],
 source: src("Draft financial statements v3"),
 };
 if (/\btb\b|trial balance|notes/.test(p))
 return {
 intro: "Here are draft notes built from the trial balance. Review the amounts before use.",
 cols: ["Note", "Account group", "Amount"],
 rows: [["4 · Capital assets", "1500–1599", "$1,284,500"], ["5 · Long-term debt", "2600–2699", "$640,000"], ["6 · Share capital", "3000–3099", "$100"]],
 source: src("Trial balance Dec 31, 2025"),
 };
 if (/amorti|capital asset/.test(p))
 return {
 intro: "Amortization for the year is calculated by asset class.",
 cols: ["Class", "Cost", "Rate", "Amortization"],
 rows: [["Equipment", "$842,000", "20% DB", "$96,400"], ["Vehicles", "$210,500", "30% DB", "$38,100"], ["Computers", "$62,000", "3 yr SL", "$20,670"]],
 source: src("Fixed asset register"),
 };
 if (/aged|receivable/.test(p))
 return {
 intro: "Receivables are mostly current. Three customers have balances over 90 days.",
 cols: ["Customer", "Current", "61–90 days", "Over 90 days"],
 rows: [["Coastal Freight Partners", "$84,200", "$6,100", "$12,450"], ["Delta Cold Storage", "$41,900", "-", "$8,730"], ["Pinecrest Marine Supply", "$22,600", "$3,400", "$5,120"]],
 source: src("AR aging Dec 31, 2024"),
 };
 return {
 intro: "Here's a quick summary of what I found.",
 cols: ["Metric", "Current", "Prior", "Change"],
 rows: [["Revenue", "$14.2M", "$13.1M", "+8.4%"], ["Gross margin", "38.6%", "37.9%", "+0.7 pts"], ["Net income", "$1.12M", "$0.98M", "+14.3%"]],
 source: src("Trial balance, prior-year comparatives"),
 };
};

const SEED_CONVOS: Record<string, DemoMsg[]> = {
 r0: [
 { role: "user", text: "Reconcile the bank account for October 2026" },
 {
 role: "luka",
 workedFor: 4,
 reply: {
 intro: "October is reconciled. Bank and GL agree after one outstanding cheque.",
 cols: ["Item", "Bank", "GL", "Difference"],
 rows: [["Closing balance", "$521,985", "$503,735", "$18,250"], ["Cheque #1043 outstanding", "($18,250)", "-", "($18,250)"], ["Adjusted balance", "$503,735", "$503,735", "$0"]],
 source: "Source: Bank statement Oct 2026, GL 1010 · AUD-NPM-Dec312025",
 file: { name: "Bank statement – October 2026.pdf", versions: ["Version 3", "Version 2", "Version 1"], pages: 3, type: "PDF", uploaded: "Nov 3", engagement: "Northline Precision Manufacturing Inc. · AUD-NPM-Dec312025" },
 },
 },
 { role: "user", text: "Draft the reconciliation workpaper" },
 {
 role: "luka",
 workedFor: 6,
 reply: {
 intro: `Here's the workpaper, built from the statement and GL 1010.${LUKA_EXTRAS ? " You can edit it in the preview." : ""}`, // LUKA_EXTRAS: editing copy
 cols: ["Sheet", "Rows", "Difference"],
 rows: [["Bank reconciliation", "4 items", "$0"]],
 source: "Source: Bank statement Oct 2026, GL 1010 · AUD-NPM-Dec312025",
 file: { name: "Bank reconciliation workpaper Oct 2026.xlsx", versions: ["Version 3", "Version 2", "Version 1"], pages: 1, type: "Excel", uploaded: "Nov 4", engagement: "Northline Precision Manufacturing Inc. · AUD-NPM-Dec312025", source: "luka" },
 },
 },
 ],
};

/* ── Trial balance mapping thread (demo data only) ── */
const TB_THREAD_ID = "tbm";
const TB_TOTAL = 145;
const TB_STEPS = ["Reading TB", "Matching accounts", "Checking totals"];
type TbRow = { acct: string; name: string; bal: string; to: string; conf: string };
const TB_ROWS: TbRow[] = [
 { acct: "1010", name: "Cash, operating", bal: "$503,735", to: "Cash and cash equivalents", conf: "99%" },
 { acct: "1200", name: "Accounts receivable", bal: "$1,284,300", to: "Trade and other receivables", conf: "99%" },
 { acct: "1300", name: "Inventory, raw materials", bal: "$642,180", to: "Inventories", conf: "98%" },
 { acct: "1450", name: "Deposits", bal: "$12,500", to: "", conf: "61%" },
 { acct: "1610", name: "Equipment", bal: "$842,000", to: "Property, plant and equipment", conf: "99%" },
 { acct: "2010", name: "Accounts payable", bal: "($718,420)", to: "Trade and other payables", conf: "99%" },
 { acct: "2410", name: "Shareholder loan", bal: "($85,000)", to: "", conf: "58%" },
 { acct: "4010", name: "Sales, manufactured goods", bal: "($14,210,000)", to: "Revenue", conf: "99%" },
 { acct: "5010", name: "Materials used", bal: "$6,930,400", to: "Cost of sales", conf: "97%" },
 { acct: "6120", name: "Consulting fees", bal: "$48,600", to: "", conf: "54%" },
];
const TB_QUESTIONS: { acct: string; name: string; options: [string, string] }[] = [
 { acct: "6120", name: "Consulting fees", options: ["Professional fees", "Cost of sales"] },
 { acct: "1450", name: "Deposits", options: ["Prepaid expenses", "Other assets"] },
 { acct: "2410", name: "Shareholder loan", options: ["Due to related parties", "Long-term debt"] },
];
const TB_FILE: DemoFile = { name: "TB mapping FY2025.xlsx", versions: ["Version 1"], pages: 1, type: "Excel", uploaded: "Dec 8", engagement: "Northline Precision Manufacturing Inc. · AUD-NPM-Dec312025", source: "luka" };

// Demo data only: search. Artifacts belong to a thread (opening one opens the thread, then the file);
// workspaces are engagement workspaces (opening one switches Luka to Workspaces with that engagement).
const searchFile = (name: string, versions: number, eng: string, uploaded: string, source?: "luka"): DemoFile => ({
 name, versions: Array.from({ length: versions }, (_, i) => `Version ${versions - i}`), pages: name.endsWith(".pdf") ? 4 : 1,
 type: name.endsWith(".pdf") ? "PDF" : "Excel", uploaded, engagement: eng, source,
});
const SEARCH_ARTIFACTS: { thread: string; eng: string; file: DemoFile }[] = [
 { thread: "tbm", eng: "AUD-NPM-Dec312025", file: TB_FILE },
 { thread: "r0", eng: "AUD-NPM-Dec312025", file: searchFile("Bank reconciliation workpaper Oct 2026.xlsx", 3, "AUD-NPM-Dec312025", "Nov 4", "luka") },
 { thread: "r0", eng: "AUD-NPM-Dec312025", file: searchFile("Bank statement – October 2026.pdf", 3, "AUD-NPM-Dec312025", "Nov 3") },
 { thread: "r2", eng: "AUD-US-Dec312024", file: searchFile("Aged AR analysis Q3 2024.xlsx", 2, "AUD-US-Dec312024", "Oct 18", "luka") },
 { thread: "p2", eng: "AUD-US-Dec312024", file: searchFile("Variance analysis FY2024.xlsx", 1, "AUD-US-Dec312024", "Oct 12", "luka") },
 { thread: "r9", eng: "AUD-NPM-Dec312025", file: searchFile("HST reconciliation Q3 2026.xlsx", 2, "AUD-NPM-Dec312025", "Oct 30", "luka") },
 { thread: "r11", eng: "AUD-NPM-Dec312025", file: searchFile("Fixed asset additions FY2025.xlsx", 1, "AUD-NPM-Dec312025", "Oct 26", "luka") },
 { thread: "r5", eng: "AUD-SL-Mar312024", file: searchFile("Q3 management report.pdf", 1, "AUD-SL-Mar312024", "Sep 14") },
 { thread: "r6", eng: "AUD-SL-Mar312024", file: searchFile("Bank to trial balance Mar 2024.xlsx", 3, "AUD-SL-Mar312024", "Sep 2", "luka") },
];
const SEARCH_WORKSPACES: { id: string; title: string; eng: string; hours: number }[] = [
 { id: "ws-npm", title: "Year-end audit FY2025", eng: "AUD-NPM-Dec312025", hours: 3 },
 { id: "ws-hfl-aud", title: "Audit fieldwork FY2024", eng: "AUD-US-Dec312024", hours: 30 },
 { id: "ws-hfl-rev", title: "Review engagement FY2024", eng: "REV-HFL-Dec312024", hours: 5 * 24 },
 { id: "ws-sl", title: "Audit close Mar 2024", eng: "AUD-SL-Mar312024", hours: 8 * 24 },
];
const SEARCH_ACTIONS: LukaSearchAction[] = [
 { id: "new-thread", title: "New thread", icon: "thread" },
 { id: "new-workspace", title: "New workspace", icon: "workspace" },
];
type RailSec = "pinned" | "recents";
const SEC_CLOSED_KEY = "luka-rail-sections-closed";
type RailFilter = { range: 7 | 30 | null; client: string | null; sort: "updated" | "created" | "name"; dir: "desc" | "asc" };
const RAIL_F0: RailFilter = { range: null, client: null, sort: "updated", dir: "desc" };
const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const EXPAND_KEY = IS_MAC ? "⇧⌘\\" : "Shift+Ctrl+\\";
const SEARCH_KEY = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";
SEED_CONVOS[TB_THREAD_ID] = [
 { role: "user", text: "Map the trial balance to the financial statements" },
 { role: "tbmap" },
];

// Searchable text of a demo message (chat search matches names and content)
const demoMsgText = (m: DemoMsg): string =>
 m.role === "user" ? m.text
 : m.role === "luka" ? [m.reply.intro, ...m.reply.cols, ...m.reply.rows.flat(), m.reply.source, m.reply.file?.name ?? ""].join(" ")
 : m.role === "tbmap" ? ["Trial balance mapping", TB_FILE.name, ...TB_QUESTIONS.map((q) => q.name)].join(" ")
 : "";

const seedConvo = (t: ThreadItem): DemoMsg[] => SEED_CONVOS[t.id] ?? [
 { role: "user", text: t.name },
 { role: "luka", reply: demoReplyFor(t.name, t.eng), workedFor: 3 + (t.id.charCodeAt(t.id.length - 1) % 6) },
];

// Demo signed-in user for the welcome greeting (UI demo data only)
const DEMO_USER_FIRST_NAME = "Aastha";

const WELCOME_CHIPS = [
 { label: "Reconcile", icon: Scale, text: "Reconcile the bank account to the general ledger for December" },
 { label: "Review draft", icon: FileSearch, text: "Review the draft financial statements and flag anything unusual" },
 { label: "TB draft notes", icon: NotebookPen, text: "Draft notes to the financial statements from the trial balance" },
 { label: "Upload file", icon: Upload, text: "Summarise the file I'm uploading: " },
];

/* ─── File preview body: the statement, paged, with loading / empty / error states (demo) ─── */
// Amounts in dollars; negatives render in parentheses. Opening and closing are balance rows.
type StatementRow = { date: string; desc: string; amount: number; kind?: "balance" };
const STATEMENT_ROWS: StatementRow[] = [
 { date: "Oct 1, 2026", desc: "Opening balance", amount: 478960, kind: "balance" },
 { date: "Oct 1, 2026", desc: "Deposit - customer receipts", amount: 42300 },
 { date: "Oct 2, 2026", desc: "ACH - Halton Steel Supply", amount: -12480 },
 { date: "Oct 3, 2026", desc: "Wire in - Brightline Distributors", amount: 38750 },
 { date: "Oct 5, 2026", desc: "Utilities - Hydro One", amount: -3214.55 },
 { date: "Oct 6, 2026", desc: "Deposit - customer receipts", amount: 126400 },
 { date: "Oct 7, 2026", desc: "Lease - Riverside Properties", amount: -18500 },
 { date: "Oct 8, 2026", desc: "Card settlement - Moneris", amount: 9842.1 },
 { date: "Oct 9, 2026", desc: "Cheque #1043 - Halton Steel Supply", amount: -18250 },
 { date: "Oct 10, 2026", desc: "Insurance - Northbridge", amount: -4120 },
 { date: "Oct 13, 2026", desc: "Deposit - customer receipts", amount: 51200 },
 { date: "Oct 14, 2026", desc: "Freight - Purolator", amount: -2385.4 },
 { date: "Oct 15, 2026", desc: "Payroll - Oct 1–15", amount: -64980 },
 { date: "Oct 16, 2026", desc: "Payroll remittance - CRA", amount: -19494 },
 { date: "Oct 17, 2026", desc: "Wire in - Kestrel Automation", amount: 27600 },
 { date: "Oct 20, 2026", desc: "ACH - Dalton Tooling", amount: -22740 },
 { date: "Oct 21, 2026", desc: "Card settlement - Moneris", amount: 11306.75 },
 { date: "Oct 22, 2026", desc: "Software - Microsoft 365", amount: -1268.4 },
 { date: "Oct 23, 2026", desc: "Cheque #1044 - Precision Coatings", amount: -8915 },
 { date: "Oct 24, 2026", desc: "Deposit - customer receipts", amount: 33480 },
 { date: "Oct 27, 2026", desc: "Loan payment - BDC", amount: -15600 },
 { date: "Oct 28, 2026", desc: "Wire in - Brightline Distributors", amount: 24950 },
 { date: "Oct 29, 2026", desc: "ACH - Halton Steel Supply", amount: -16830 },
 { date: "Oct 30, 2026", desc: "Corporate tax instalment - CRA", amount: -48853.87 },
 { date: "Oct 30, 2026", desc: "Interest earned", amount: 212.37 },
 { date: "Oct 31, 2026", desc: "Payroll - Oct 16–31", amount: -65240 },
 { date: "Oct 31, 2026", desc: "Bank fees", amount: -145 },
 { date: "Oct 31, 2026", desc: "Closing balance", amount: 521985, kind: "balance" },
];
const STATEMENT_PAGE_SIZE = 10;
const fmtAmount = (n: number) => {
 // Whole amounts drop the ".00"; cents show only when there are cents
 const whole = Number.isInteger(n);
 const s = "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
 return n < 0 ? `(${s})` : s;
};

// Demo states by version: newest loads, Version 2 has no rows, Version 1 fails once (Retry loads it)
const StatementBody = ({ file, version }: { file: DemoFile; version: number }) => {
 const [page, setPage] = useState(0);
 const [status, setStatus] = useState<"loading" | "ready" | "empty" | "error">("loading");
 const failedOnce = useRef(false);
 const load = useCallback(() => {
 setStatus("loading");
 const t = window.setTimeout(() => {
 if (version === 1) setStatus("empty");
 else if (version === 2 && !failedOnce.current) { failedOnce.current = true; setStatus("error"); }
 else setStatus("ready");
 }, 700);
 return t;
 }, [version]);
 useEffect(() => {
 setPage(0);
 const t = load();
 return () => window.clearTimeout(t);
 }, [load]);

 const pages = Math.max(1, Math.ceil(STATEMENT_ROWS.length / STATEMENT_PAGE_SIZE));
 const rows = STATEMENT_ROWS.slice(page * STATEMENT_PAGE_SIZE, (page + 1) * STATEMENT_PAGE_SIZE);
 const bodyRef = useRef<HTMLDivElement>(null);
 const goPage = (p: number) => { setPage(p); bodyRef.current?.scrollTo({ top: 0 }); };

 return (
 <div className="la-file-body" ref={bodyRef} aria-busy={status === "loading" || undefined}>
 <div className="la-file-page">
 <div className="la-file-page-head">
 <div>
 <div className="la-file-page-title">Bank statement: October 2026</div>
 <div className="la-file-page-sub">Northline Precision Manufacturing Inc. · Operating account ••••4821</div>
 </div>
 </div>

 {status === "loading" && (
 <div className="la-skel" role="status" aria-label="Loading file">
 <div className="la-skel-row is-head"><span /><span /><span /></div>
 {Array.from({ length: 8 }).map((_, i) => (
 <div className="la-skel-row" key={i}><span /><span style={{ width: `${48 + ((i * 17) % 30)}%` }} /><span /></div>
 ))}
 </div>
 )}

 {status === "empty" && (
 <div className="la-file-state">
 <span className="la-file-state-ic" aria-hidden="true"><FileX size={20} strokeWidth={1.5} /></span>
 <p className="la-file-state-title">No transactions in this version</p>
 <p className="la-file-state-sub">{file.versions[version]} has no rows to show. Try the latest version.</p>
 </div>
 )}

 {status === "error" && (
 <div className="la-file-state is-error" role="alert">
 <span className="la-file-state-ic" aria-hidden="true"><AlertCircle size={20} strokeWidth={1.5} /></span>
 <p className="la-file-state-title">Couldn't load this file</p>
 <p className="la-file-state-sub">Something went wrong opening {file.versions[version]}.</p>
 <button type="button" className="la-btn-sec" onClick={() => load()}>
 <RotateCw size={16} strokeWidth={1.5} /> Try again
 </button>
 </div>
 )}

 {status === "ready" && (
 <Table className="la-stmt">
 <TableHeader>
 <TableRow>
 <TableHead>Date</TableHead>
 <TableHead>Description</TableHead>
 <TableHead className="text-right">Amount</TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {rows.map((r, i) => (
 <TableRow key={`${page}-${i}`} className={r.kind === "balance" ? "is-balance" : undefined}>
 <TableCell className="whitespace-nowrap">{r.date}</TableCell>
 <TableCell>{r.desc}</TableCell>
 <TableCell className={cn("la-amt", r.amount < 0 && "is-neg")}>{fmtAmount(r.amount)}</TableCell>
 </TableRow>
 ))}
 </TableBody>
 </Table>
 )}
 </div>

 {status === "ready" && (
 <nav className="la-file-pager" aria-label="Pages">
 <button type="button" className="la-icon-btn" aria-label="Previous page" disabled={page === 0} onClick={() => goPage(page - 1)}>
 <ChevronLeft size={16} strokeWidth={1.5} />
 </button>
 <span aria-live="polite">Page {page + 1} of {pages}</span>
 <button type="button" className="la-icon-btn" aria-label="Next page" disabled={page >= pages - 1} onClick={() => goPage(page + 1)}>
 <ChevronRight size={16} strokeWidth={1.5} />
 </button>
 </nav>
 )}
 </div>
 );
};

/* ─── Workpaper grid (demo): Luka-generated spreadsheet, editable in the preview ─── */
type WpFmt = "general" | "number" | "currency" | "percent";
type WpAlign = "left" | "center" | "right";
type WpCell = { v: string | number | null; b?: boolean; i?: boolean; align?: WpAlign; fmt?: WpFmt; fill?: string; border?: boolean };
type WpGrid = WpCell[][];
type WpSel = { r0: number; c0: number; r1: number; c1: number };
const WP_COLS = ["A", "B", "C", "D", "E"];
const WP_COL_W = [232, 104, 128, 128, 128];
const wpRef = (r: number, c: number) => `${WP_COLS[c]}${r + 1}`;
const wpNorm = (s: WpSel): WpSel => ({ r0: Math.min(s.r0, s.r1), c0: Math.min(s.c0, s.c1), r1: Math.max(s.r0, s.r1), c1: Math.max(s.c0, s.c1) });
const wpRangeLabel = (s: WpSel) => {
 const n = wpNorm(s);
 return n.r0 === n.r1 && n.c0 === n.c1 ? wpRef(n.r0, n.c0) : `${wpRef(n.r0, n.c0)}:${wpRef(n.r1, n.c1)}`;
};
const wpDisplay = (c: WpCell) => {
 if (typeof c.v !== "number") return c.v ?? "";
 const n = c.v;
 switch (c.fmt) {
 case "currency": return fmtAmount(n);
 case "number": { const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return n < 0 ? `(${s})` : s; }
 case "percent": return `${(n * 100).toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
 default: return String(n);
 }
};
// Typed text → number when it reads as one ("$1,200", "(350)", "-4.5", "12%"), else text
const wpParse = (raw: string): string | number | null => {
 const t = raw.trim();
 if (!t) return null;
 let s = t, neg = false;
 if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
 if (s.startsWith("-")) { neg = !neg; s = s.slice(1); }
 s = s.replace(/^\$/, "").replace(/,/g, "");
 const pct = s.endsWith("%");
 if (pct) s = s.slice(0, -1);
 if (!/^\d+(\.\d+)?$/.test(s)) return t;
 const n = parseFloat(s) / (pct ? 100 : 1);
 return neg ? -n : n;
};
const wpRow = (cells: (string | number | null)[], extra: Partial<WpCell> = {}): WpCell[] =>
 WP_COLS.map((_, i) => ({ v: cells[i] ?? null, ...(typeof cells[i] === "number" ? { fmt: "currency" as WpFmt } : {}), ...extra }));
const WP_BASE: WpGrid = [
 wpRow(["Northline Precision Manufacturing Inc."], { b: true }),
 wpRow(["Bank reconciliation, October 31, 2026 · GL 1010"]),
 wpRow([]),
 wpRow(["Item", "Ref", "Bank", "GL", "Difference"], { b: true, fill: "#f1f1f4", border: true }).map((c, i) => (i >= 2 ? { ...c, align: "right" as WpAlign } : c)),
 wpRow(["Closing balance", "BS-1", 521985, 503735, 18250], { border: true }),
 wpRow(["Cheque #1043 outstanding", "CHQ-1043", -18250, null, -18250], { border: true }),
 wpRow(["Deposits in transit", "DIT", 0, 0, 0], { border: true }),
 wpRow(["Adjusted balance", null, 503735, 503735, 0], { b: true, border: true }),
 wpRow([]),
 wpRow(["Prepared by Luka, Nov 4", null, null, null, "Reviewed by:"], { i: true }),
 wpRow([]),
 wpRow([]),
];

// TB mapping sheet: the sample accounts, with your answers filled in, and the totals check
const TB_COL_W = [88, 200, 150, 220, 104];
const tbNum = (s: string) => wpParse(s) as number;
const tbGrid = (answers: Record<string, string>): WpGrid => [
 wpRow(["Northline Precision Manufacturing Inc."], { b: true }),
 wpRow(["Trial balance mapping, FY2025 · Dec 31, 2025"]),
 wpRow([]),
 wpRow(["Account", "Name", "Balance", "Mapped to", "Confidence"], { b: true, fill: "#f1f1f4", border: true }).map((c, i) => (i === 2 || i === 4 ? { ...c, align: "right" as WpAlign } : c)),
 ...TB_ROWS.map((r) => wpRow([r.acct, r.name, tbNum(r.bal), r.to || answers[r.acct] || "", answers[r.acct] ? "Confirmed" : r.conf], { border: true }).map((c, i) => (i === 4 ? { ...c, align: "right" as WpAlign } : c))),
 wpRow([]),
 wpRow([null, "Total debits", 15013420], { b: true }),
 wpRow([null, "Total credits", -15013420], { b: true }),
 wpRow([null, "Difference", 0], { b: true }),
 wpRow([]),
 wpRow([`Showing ${TB_ROWS.length} of ${TB_TOTAL} accounts. Prepared by Luka, Dec 8`], { i: true }),
];

type WorkpaperGridProps = {
 grid: WpGrid;
 sel: WpSel | null;
 setSel: (s: WpSel | null) => void;
 onCommit: (r: number, c: number, raw: string) => void;
 onClear: () => void;
 colW?: number[];
};
const WorkpaperGrid = ({ grid, sel, setSel, onCommit, onClear, colW = WP_COL_W }: WorkpaperGridProps) => {
 const rows = grid.length, cols = WP_COLS.length;
 const wrapRef = useRef<HTMLDivElement>(null);
 const [editing, setEditingState] = useState<{ r: number; c: number } | null>(null);
 const editingRef = useRef<{ r: number; c: number } | null>(null);
 const setEditing = (e: { r: number; c: number } | null) => { editingRef.current = e; setEditingState(e); };
 const [draft, setDraft] = useState("");
 const drag = useRef<{ r: number; c: number; moved: boolean; wasSingle: boolean } | null>(null);
 const n = sel ? wpNorm(sel) : null;
 const inSel = (r: number, c: number) => !!n && r >= n.r0 && r <= n.r1 && c >= n.c0 && c <= n.c1;
 const clampR = (r: number) => Math.max(0, Math.min(rows - 1, r));
 const clampC = (c: number) => Math.max(0, Math.min(cols - 1, c));

 useEffect(() => {
 const up = () => { drag.current = null; };
 window.addEventListener("pointerup", up);
 return () => window.removeEventListener("pointerup", up);
 }, []);

 const selectOnEdit = useRef(true);
 const startEdit = (r: number, c: number, initial?: string) => {
 const v = grid[r][c].v;
 selectOnEdit.current = initial === undefined;
 setDraft(initial ?? (v == null ? "" : String(v)));
 setSel({ r0: r, c0: c, r1: r, c1: c });
 setEditing({ r, c });
 };
 const commit = (move?: [number, number]) => {
 const e = editingRef.current;
 if (!e) return;
 setEditing(null);
 onCommit(e.r, e.c, draft);
 if (move) { const r = clampR(e.r + move[0]), c = clampC(e.c + move[1]); setSel({ r0: r, c0: c, r1: r, c1: c }); }
 wrapRef.current?.focus({ preventScroll: true });
 };
 const cancel = () => { setEditing(null); wrapRef.current?.focus({ preventScroll: true }); };

 const onGridKey = (e: React.KeyboardEvent) => {
 if (editingRef.current) return;
 if (e.key === "Escape" && sel) { e.preventDefault(); setSel(null); return; }
 if (!sel) return;
 const ar = sel.r1, ac = sel.c1;
 const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
 if (moves[e.key]) {
 e.preventDefault();
 const r = clampR(ar + moves[e.key][0]), c = clampC(ac + moves[e.key][1]);
 setSel(e.shiftKey ? { ...sel, r1: r, c1: c } : { r0: r, c0: c, r1: r, c1: c });
 } else if (e.key === "Enter" || e.key === "F2") {
 e.preventDefault(); startEdit(sel.r0, sel.c0);
 } else if (e.key === "Backspace" || e.key === "Delete") {
 e.preventDefault(); onClear();
 } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
 e.preventDefault(); startEdit(sel.r0, sel.c0, e.key);
 }
 };

 return (
 <div
 ref={wrapRef}
 className="la-wp-grid"
 tabIndex={0}
 role="grid"
 aria-label="Workpaper cells"
 aria-rowcount={rows}
 aria-colcount={cols}
 onKeyDown={onGridKey}
 >
 {/* An explicit width keeps the fixed layout; a wide pane spreads the extra across columns */}
 <table style={{ width: `max(100%, ${40 + colW.reduce((a, w) => a + w, 0)}px)` }}>
 <colgroup><col style={{ width: 40 }} />{colW.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
 <thead>
 <tr>
 <th className="la-wp-corner" aria-hidden="true" />
 {WP_COLS.map((l, c) => <th key={l} className={cn(n && c >= n.c0 && c <= n.c1 && "is-hl")} scope="col">{l}</th>)}
 </tr>
 </thead>
 <tbody>
 {grid.map((row, r) => (
 <tr key={r}>
 <th scope="row" className={cn(n && r >= n.r0 && r <= n.r1 && "is-hl")}>{r + 1}</th>
 {row.map((cell, c) => {
 const isEdit = editing?.r === r && editing?.c === c;
 const active = !!sel && sel.r0 === r && sel.c0 === c;
 // Like a spreadsheet: left-aligned text runs on into an empty cell to its right
 const next = row[c + 1];
 const spill = !isEdit && typeof cell.v === "string" && cell.v !== "" && (cell.align ?? "left") === "left" && !!next && (next.v == null || next.v === "");
 return (
 <td
 key={c}
 role="gridcell"
 aria-selected={inSel(r, c)}
 aria-label={`${wpRef(r, c)}${cell.v != null ? `, ${wpDisplay(cell)}` : ""}`}
 className={cn(inSel(r, c) && "is-sel", active && "is-active", cell.border && "has-border", isEdit && "is-edit", spill && "is-spill")}
 style={{
 fontWeight: cell.b ? 600 : undefined,
 fontStyle: cell.i ? "italic" : undefined,
 textAlign: cell.align ?? (typeof cell.v === "number" ? "right" : "left"),
 background: cell.fill,
 }}
 onPointerDown={(e) => {
 if (e.button !== 0 || isEdit) return;
 e.preventDefault();
 if (editingRef.current) commit();
 const wasSingle = !!n && n.r0 === n.r1 && n.c0 === n.c1 && n.r0 === r && n.c0 === c;
 if (e.shiftKey && sel) setSel({ ...sel, r1: r, c1: c });
 else setSel({ r0: r, c0: c, r1: r, c1: c });
 drag.current = e.shiftKey ? null : { r, c, moved: false, wasSingle };
 wrapRef.current?.focus({ preventScroll: true });
 }}
 onPointerEnter={(e) => {
 const d = drag.current;
 if (!d || !(e.buttons & 1)) return;
 if (d.r !== r || d.c !== c) d.moved = true;
 setSel({ r0: d.r, c0: d.c, r1: r, c1: c });
 }}
 onPointerUp={() => {
 const d = drag.current;
 drag.current = null;
 // A plain click (no drag) on a cell opens it for editing
 if (d && !d.moved && d.r === r && d.c === c) startEdit(r, c);
 }}
 >
 {isEdit ? (
 <input
 className="la-wp-input"
 autoFocus
 // Opened by click or Enter: select the text so typing replaces it. Opened by typing: caret after that key.
 onFocus={(e) => { if (selectOnEdit.current) e.currentTarget.select(); }}
 value={draft}
 aria-label={`Edit ${wpRef(r, c)}`}
 style={{ textAlign: cell.align ?? (typeof cell.v === "number" ? "right" : "left") }}
 onChange={(e) => setDraft(e.target.value)}
 onBlur={() => commit()}
 onKeyDown={(e) => {
 e.stopPropagation();
 if (e.key === "Enter") { e.preventDefault(); commit([1, 0]); }
 else if (e.key === "Tab") { e.preventDefault(); commit([0, e.shiftKey ? -1 : 1]); }
 else if (e.key === "Escape") { e.preventDefault(); cancel(); }
 }}
 />
 ) : (
 <span className="la-wp-v">{wpDisplay(cell)}</span>
 )}
 </td>
 );
 })}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 );
};

interface ThreadRowProps {
 thread: ThreadItem;
 icon: React.ReactNode;
 isPinned: boolean;
 isActive?: boolean;
 onOpen?: () => void;
 onPinToggle: () => void;
 onRename: (name: string) => void;
 /** Opens the delete dialog; the row gets focus back when it closes */
 onDelete: (row: HTMLElement | null) => void;
}

const STATUS_LABEL: Record<ThreadStatus, string> = { working: "Working", ready: "Ready", "needs-input": "Needs input" };

/* Accounting connection for an engagement: engagement meta, then saved connectors, then demo data */
const DEMO_CONNECTION: Record<string, "xero" | "quickbooks"> = { "AUD-NPM-Dec312025": "xero", "AUD-SL-Mar312024": "quickbooks" };
const engagementConnection = (id: string): "xero" | "quickbooks" | null => {
 try {
 const p = getEngagementMeta(id)?.sourceProvider;
 if (p === "xero" || p === "quickbooks") return p;
 const raw = localStorage.getItem(`connectors-${id}`);
 const apps = (raw ? JSON.parse(raw) : []).join(" ").toLowerCase();
 if (apps.includes("xero")) return "xero";
 if (apps.includes("quickbooks") || apps.includes("qbo")) return "quickbooks";
 } catch { /* demo storage only */ }
 return DEMO_CONNECTION[id] ?? null;
};
// Inside an engagement page (/engagements/:id) Luka picks that engagement
const routeEngagementId = () => {
 if (typeof window === "undefined") return null;
 const m = window.location.pathname.match(/\/engagements\/([^/]+)/);
 return m ? decodeURIComponent(m[1]) : null;
};

/* Hover actions under each message: Copy, and Edit (drops the text back in the composer) */
/* ── Run status (frame): "Working 2s ›" / "Worked for 3m 12s ›" / "Stopped after 48s ›" ──
   Grayscale, no box: only the orb carries colour. The line opens a plain step list indented under it. */
const runStepsFor = (prompt: string): string[] => {
 const p = prompt.toLowerCase();
 if (/reconcil|bank/.test(p)) return ["Read the bank statement for Dec 2025", "Pulled GL balance for 1010 Chequing", "Matching transactions to the GL", "Flag reconciling items", "Draft the reconciliation"];
 if (/review|draft fs|financial statement/.test(p)) return ["Opened the draft financial statements", "Compared balances to the trial balance", "Checking notes and disclosures", "Rate each finding", "Summarise the review"];
 if (/\btb\b|trial balance|notes/.test(p)) return ["Read the trial balance for Dec 31, 2025", "Grouped accounts by note", "Totalling each note", "Check totals tie to the TB", "Draft the notes"];
 if (/amorti|capital asset/.test(p)) return ["Read the capital asset listing", "Pulled the amortization policy", "Calculating amortization by class", "Compare to the GL", "Draft the schedule"];
 return ["Read your request", "Gathered the engagement context", "Working through the details", "Check the result", "Draft the answer"];
};
const formatRunTime = (sec: number) => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);
/* Tells the overlay while the new-thread start (orb + greeting) is on screen; false as soon as it starts leaving */
// A remount (e.g. StrictMode, or a parent remounting) mustn't flip it false → true within one commit, which loops:
// the "gone" is checked a frame later, and only if no marker is mounted by then.
let startMarkers = 0;
const StartMarker = ({ onChange }: { onChange: (on: boolean) => void }) => {
  const present = useIsPresent();
  // Not a layout effect: a state update while the page is still committing can chain into an update loop (seen in the
  // popped-out window in dev)
  useEffect(() => { onChange(present); }, [present, onChange]);
  useLayoutEffect(() => {
    startMarkers++;
    return () => { startMarkers--; requestAnimationFrame(() => { if (startMarkers === 0) onChange(false); }); };
  }, [onChange]);
  return null;
};

const RunStatus = ({ state, seconds, steps, done }: { state: "working" | "done" | "stopped"; seconds: number; steps: string[]; done: number }) => {
 const [open, setOpen] = useState(false);
 const listId = useRef(`la-steps-${Math.random().toString(36).slice(2, 8)}`).current;
 const label = state === "working" ? "Working" : state === "done" ? "Worked for" : "Stopped after";
 return (
 <div className={cn("la-status la-msg", `is-${state}`, open && "is-open")} role={state === "working" ? "status" : undefined}>
 <button type="button" className="la-status-line" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((o) => !o)}>
 <span className="la-status-orb" aria-hidden="true" />
 <span className="la-status-label">{label}</span>
 <span className="la-status-time">{formatRunTime(seconds)}</span>
 <ChevronRight className="la-status-chev" size={16} strokeWidth={1.5} aria-hidden="true" />
 </button>
 {open && (
 <ol id={listId} className="la-status-steps" aria-label="Steps">
 {steps.map((step, i) => {
 const st = i < done ? "done" : state === "working" && i === done ? "active" : state === "stopped" ? "skipped" : "next";
 return (
 <li key={step} className={cn("la-status-step", `is-${st}`)}>
 <span className="la-status-ic" key={st} aria-hidden="true">
 {st === "done" ? <Check size={16} strokeWidth={1.5} /> : st === "active" ? <Loader2 size={16} strokeWidth={1.5} className="la-spin" /> : st === "next" ? <CircleDashed size={16} strokeWidth={1.5} /> : null}
 </span>
 <span className="la-status-txt">{step}</span>
 <span className="sr-only">{st === "done" ? ", done" : st === "active" ? ", in progress" : st === "skipped" ? ", not run" : ", next"}</span>
 </li>
 );
 })}
 </ol>
 )}
 </div>
 );
};

/* ── Message actions ──────────────────────────────────────────────────────────
   Luka's replies: Copy · Read aloud · Share · Feedback · Report, left-aligned, 4px apart (Read aloud follows Settings › General).
   Your prompts: time · Copy · Save prompt · Edit, shown on hover or focus, right-aligned (space reserved). */
const useCopy = (text: string) => {
 const [copied, setCopied] = useState(false);
 useEffect(() => {
 if (!copied) return;
 const t = window.setTimeout(() => setCopied(false), 1500);
 return () => window.clearTimeout(t);
 }, [copied]);
 const copy = () => { navigator.clipboard?.writeText(text).then(() => setCopied(true), () => toast.error("Couldn't copy")); };
 return [copied, copy] as const;
};
const ActBtn = forwardRef<HTMLButtonElement, { label: string; tip?: string; on?: boolean; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>>(
 ({ label, tip, on, children, className, ...rest }, ref) => (
 <Tooltip>
 <TooltipTrigger asChild>
 <button ref={ref} type="button" className={cn("la-msg-act", on && "is-on", className)} aria-label={label} {...rest}>{children}</button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={4} className="la-tooltip"><p>{tip ?? label}</p></TooltipContent>
 </Tooltip>
 ));
ActBtn.displayName = "ActBtn";
/* One thumbs icon (up and down together), drawn from the icon set's own thumbs at 60% */
const ThumbsBoth = () => (
 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className="lucide" aria-hidden="true">
 <g transform="translate(-0.5 0) scale(0.6)" strokeWidth={2.5}><path d="M7 10v12" /><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></g>
 <g transform="translate(10 10.2) scale(0.6)" strokeWidth={2.5}><path d="M17 14V2" /><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" /></g>
 </svg>
);
// Read aloud: one message at a time (browser speech)
let lukaSpeakingStop: (() => void) | null = null;
const LukaMsgActions = ({ text }: { text: string }) => {
 const [copied, copy] = useCopy(text);
 const [fb, setFb] = useState<null | "good" | "bad">(null);
 const [fbOpen, setFbOpen] = useState(false);
 const [fbNote, setFbNote] = useState("");
 const [speaking, setSpeaking] = useState(false);
 const [bugOpen, setBugOpen] = useState(false);
 const [bugText, setBugText] = useState("");
 const [bugSent, setBugSent] = useState(false);
 // Share follows the dev Share switch (off hides it here and in the top bar)
 const [shareOn, setShareOn] = useState(() => getLukaDev().share !== "off");
 useEffect(() => subscribeLukaDev((s) => setShareOn(s.share !== "off")), []);
 // Settings › General › Show Read aloud (off hides the button; the row closes up)
 const [readAloudPref, setReadAloudPref] = useState(() => getLukaPrefs().readAloud);
 useEffect(() => subscribeLukaPrefs((p) => setReadAloudPref(p.readAloud)), []);
 const readAloudOn = useLukaFeature("readAloud") && readAloudPref; // hidden for now: see featureFlags.ts
 const rowRef = useRef<HTMLDivElement>(null);
 const fbBtn = useRef<HTMLButtonElement>(null);
 useEffect(() => () => { if (speaking) window.speechSynthesis?.cancel(); }, [speaking]);
 // Turned off mid-read: stop reading
 useEffect(() => { if (!readAloudOn && speaking) { window.speechSynthesis?.cancel(); setSpeaking(false); } }, [readAloudOn, speaking]);
 const speak = () => {
 const synth = window.speechSynthesis;
 if (!synth) { toast.error("Read aloud isn't available in this browser"); return; }
 if (speaking) { synth.cancel(); setSpeaking(false); return; }
 lukaSpeakingStop?.();
 synth.cancel();
 const u = new SpeechSynthesisUtterance(text);
 const done = () => { setSpeaking(false); if (lukaSpeakingStop === stop) lukaSpeakingStop = null; };
 const stop = () => setSpeaking(false);
 u.onend = done; u.onerror = done;
 lukaSpeakingStop = stop;
 setSpeaking(true);
 synth.speak(u);
 };
 useEffect(() => {
 if (!bugSent) return;
 const t = window.setTimeout(() => { setBugOpen(false); }, 2000);
 return () => window.clearTimeout(t);
 }, [bugSent]);
 return (
 <div ref={rowRef} className="la-msg-acts is-luka" role="group" aria-label="Response actions">
 <div className="la-msg-grp" role="group" aria-label="Use">
 <ActBtn label={copied ? "Copied" : "Copy"} tip={copied ? "Copied" : "Copy"} onClick={copy}>
 {copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
 </ActBtn>
 {readAloudOn && (
 <ActBtn label={speaking ? "Stop reading" : "Read aloud"} tip={speaking ? "Stop" : "Read aloud"} on={speaking} onClick={speak} aria-pressed={speaking}>
 {speaking ? <Square size={16} strokeWidth={1.5} /> : <Volume2 size={16} strokeWidth={1.5} />}
 </ActBtn>
 )}
 {shareOn && (
 <SharePopover
 label="Share response"
 title="Share this response"
 align="start"
 link={() => responseLink(rowRef.current)}
 trigger={<ActBtn label="Share response"><Share size={16} strokeWidth={1.5} /></ActBtn>}
 />
 )}
 </div>
 <div className="la-msg-grp" role="group" aria-label="Feedback">
 <PopoverPrimitive.Root open={fbOpen} onOpenChange={(o) => { setFbOpen(o); if (!o) setFbNote(""); }}>
 <PopoverPrimitive.Anchor asChild>
 <span className="inline-flex">
 <LukaMenu modal={false}>
 <LukaMenuTrigger asChild>
 <ActBtn ref={fbBtn} label={fb ? `Feedback: ${fb === "good" ? "good response" : "bad response"}` : "Feedback"} tip="Feedback" on={!!fb}>
 {fb === "good" ? <ThumbsUp size={16} strokeWidth={1.5} /> : fb === "bad" ? <ThumbsDown size={16} strokeWidth={1.5} /> : <ThumbsBoth />}
 </ActBtn>
 </LukaMenuTrigger>
 <LukaMenuContent align="start">
 <LukaMenuItem icon={<ThumbsUp />} title="Good response" checked={fb === "good"} onSelect={() => setFb((v) => (v === "good" ? null : "good"))} />
 <LukaMenuItem icon={<ThumbsDown />} title="Bad response" checked={fb === "bad"} onSelect={() => { if (fb === "bad") { setFb(null); return; } setFb("bad"); window.setTimeout(() => setFbOpen(true), 0); }} />
 </LukaMenuContent>
 </LukaMenu>
 </span>
 </PopoverPrimitive.Anchor>
 <LukaPopoverContent side="bottom" align="start" className="la-act-pop" aria-label="What was wrong? (optional)"
 onCloseAutoFocus={(e) => { e.preventDefault(); fbBtn.current?.focus(); }}>
 <form className="la-act-pop-row" onSubmit={(e) => { e.preventDefault(); setFbOpen(false); setFbNote(""); }}>
 <input autoFocus className="la-act-pop-input" value={fbNote} onChange={(e) => setFbNote(e.target.value)} placeholder="What was wrong? (optional)" aria-label="What was wrong? (optional)" />
 <button type="submit" className="la-act-pop-send la-pop-btn is-primary">Send</button>
 </form>
 </LukaPopoverContent>
 </PopoverPrimitive.Root>
 <PopoverPrimitive.Root open={bugOpen} onOpenChange={(o) => { setBugOpen(o); if (!o) { setBugText(""); setBugSent(false); } }}>
 <PopoverPrimitive.Trigger asChild>
 <ActBtn label="Report a problem" on={bugOpen}><Flag size={16} strokeWidth={1.5} /></ActBtn>
 </PopoverPrimitive.Trigger>
 <LukaPopoverContent side="bottom" align="start" className="la-act-pop" aria-label="Report a problem">
 {bugSent ? (
 <p className="la-act-pop-done" role="status">Thanks, we'll look into it.</p>
 ) : (
 <form onSubmit={(e) => { e.preventDefault(); if (bugText.trim()) setBugSent(true); }}>
 <label className="la-act-pop-label" htmlFor="la-bug-text">What went wrong?</label>
 <div className="la-act-pop-row">
 <input id="la-bug-text" autoFocus className="la-act-pop-input" value={bugText} onChange={(e) => setBugText(e.target.value)} placeholder="Describe the problem" />
 <button type="submit" className="la-act-pop-send la-pop-btn is-primary" disabled={!bugText.trim()}>Send</button>
 </div>
 </form>
 )}
 </LukaPopoverContent>
 </PopoverPrimitive.Root>
 </div>
 </div>
 );
};
/* Share thread (mock): add people from the firm, everyone can view, copy the link */
const FIRM_PEOPLE = [
 { name: "Priya Shah", email: "priya.shah@firm.example" },
 { name: "Marcus Lee", email: "marcus.lee@firm.example" },
 { name: "Elena Ruiz", email: "elena.ruiz@firm.example" },
 { name: "Tom Becker", email: "tom.becker@firm.example" },
 { name: "Grace Okafor", email: "grace.okafor@firm.example" },
];
/* Attach menu: a connector's own logo inside the neutral tile (local assets, else the Simple Icons source the
   platform's Connectors modal uses); the globe stands in if a logo can't load */
const CONNECTOR_LOGOS: Record<string, string> = {
 quickbooks: quickbooksIcon,
 xero: xeroIcon,
 "google-drive": "https://cdn.simpleicons.org/googledrive",
 slack: "https://cdn.simpleicons.org/slack",
 plaid: "https://cdn.simpleicons.org/plaid",
 hubspot: "https://cdn.simpleicons.org/hubspot",
};
const ConnectorLogo = ({ id }: { id: string }) => {
 const [state, setState] = useState<"loading" | "ok" | "failed">("loading");
 const src = CONNECTOR_LOGOS[id];
 if (!src || state === "failed") return <Globe />;
 // The globe holds the tile until the logo has loaded, so a slow source never leaves it empty
 return (
 <>
 {state === "loading" && <Globe />}
 <img className="la-brand-logo" src={src} alt="" hidden={state !== "ok"} onLoad={() => setState("ok")} onError={() => setState("failed")} />
 </>
 );
};
/* Share popover (mock): add people from the firm, everyone can view, copy the link. Used for the thread (top bar) and a single response. */
const SharePopover = ({ label, title, align = "end", link, tip, trigger, onCloseAutoFocus }: { label: string; title?: string; align?: "start" | "end"; link: () => string; tip?: string; trigger: React.ReactElement; onCloseAutoFocus?: (e: Event) => void }) => {
 const [open, setOpen] = useState(false);
 const [q, setQ] = useState("");
 const [people, setPeople] = useState<string[]>(["Priya Shah", "Marcus Lee"]);
 const matches = q.trim() ? FIRM_PEOPLE.filter((p) => !people.includes(p.name) && `${p.name} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase())) : [];
 const add = (name: string) => { setPeople((l) => [...l, name]); setQ(""); };
 const copyLink = () => {
 navigator.clipboard?.writeText(link()).then(() => toast.success("Link copied"), () => toast.error("Couldn't copy the link"));
 };
 const initials = (n: string) => n.split(" ").map((w) => w[0]).join("").slice(0, 2);
 return (
 <PopoverPrimitive.Root open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(""); }}>
 {tip ? (
 <Tooltip>
 <TooltipTrigger asChild>
 <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{tip}</p></TooltipContent>
 </Tooltip>
 ) : <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>}
 <LukaPopoverContent side="bottom" align={align} className="la-share-pop" aria-label={title ?? label} onCloseAutoFocus={onCloseAutoFocus}>
 {title && <p className="la-share-title">{title}</p>}
 <div className="la-menu-search">
 <Search size={14} strokeWidth={1.5} aria-hidden="true" />
 <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add people from your firm" aria-label="Add people from your firm"
 onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) { e.preventDefault(); add(matches[0].name); } }} />
 </div>
 {matches.length > 0 && (
 <ul className="la-share-list is-results" aria-label="People in your firm">
 {matches.map((p) => (
 <li key={p.name}>
 <button type="button" className="la-menu-row is-two la-share-row is-add" onClick={() => add(p.name)}>
 <LukaMenuRowBody lead={<span className="la-share-av" aria-hidden="true">{initials(p.name)}</span>} title={p.name} sub={p.email} />
 </button>
 </li>
 ))}
 </ul>
 )}
 <p className="la-menu-label">People with access</p>
 <ul className="la-share-list" aria-label="People with access">
 <li className="la-menu-row la-share-row">
 <LukaMenuRowBody lead={<span className="la-share-av" aria-hidden="true">{DEMO_USER_FIRST_NAME[0]}</span>} title={`${DEMO_USER_FIRST_NAME} (you)`} hint="Owner" />
 </li>
 {people.map((n) => (
 <li key={n} className="la-menu-row la-share-row">
 <LukaMenuRowBody lead={<span className="la-share-av" aria-hidden="true">{initials(n)}</span>} title={n} hint="Can view" />
 </li>
 ))}
 </ul>
 <div className="la-share-foot">
 <button type="button" className="la-share-copy la-pop-btn is-primary" onClick={copyLink}><Link2 size={16} strokeWidth={1.5} aria-hidden="true" />Copy link</button>
 </div>
 </LukaPopoverContent>
 </PopoverPrimitive.Root>
 );
};
const threadLink = (threadName: string) => `${window.location.origin}${window.location.pathname}#thread=${encodeURIComponent(threadName)}`;
const ShareThread = ({ threadName }: { threadName: string }) => (
 <SharePopover
 label="Share thread"
 link={() => threadLink(threadName)}
 tip="Share thread"
 trigger={<button type="button" className="la-icon-btn" aria-label="Share thread"><Share size={18} strokeWidth={1.5} /></button>}
 />
);
/* A response link: the thread plus the response's place in it (nth Luka reply). Opening it scrolls to the response and highlights it. */
const responseLink = (el: HTMLElement | null) => {
 const all = [...document.querySelectorAll(".luka-alive .la-msg-acts.is-luka")];
 const n = el ? all.indexOf(el) : -1;
 const name = document.querySelector(".luka-alive")?.getAttribute("data-thread-name") ?? "";
 return `${threadLink(name)}&msg=${Math.max(n, 0) + 1}`;
};
const fmtMsgTime = (t: number) => {
 const d = new Date(t);
 return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
};
const UserMsgActions = ({ text, at, saved, onSave, onEdit, pinned }: { text: string; at?: number; saved: boolean; onSave: () => void; onEdit: () => void; pinned?: boolean }) => {
 const [copied, copy] = useCopy(text);
 const [hold, setHold] = useState(false);
 useEffect(() => {
 if (!hold) return;
 const t = window.setTimeout(() => setHold(false), 2200);
 return () => window.clearTimeout(t);
 }, [hold]);
 return (
 <div className={cn("la-msg-acts is-end is-user", (pinned || hold || copied) && "is-pinned")} role="group" aria-label="Prompt actions">
 {at && <time className="la-msg-time" dateTime={new Date(at).toISOString()}>{fmtMsgTime(at)}</time>}
 <ActBtn label={copied ? "Copied" : "Copy"} tip={copied ? "Copied" : "Copy"} onClick={copy}>
 {copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
 </ActBtn>
 {/* The composer's save-prompt icon (Bookmark, 1.5 stroke) at the row's 16px; saved: BookmarkCheck, "Saved", disabled, as in the composer */}
 <ActBtn label={saved ? "Saved" : "Save prompt"} tip={saved ? "Saved" : "Save prompt"} disabled={saved} onClick={() => { if (saved) return; setHold(true); onSave(); }}>
 {saved ? <BookmarkCheck size={16} strokeWidth={1.5} /> : <Bookmark size={16} strokeWidth={1.5} />}
 </ActBtn>
 <ActBtn label="Edit" onClick={onEdit}><Pencil size={16} strokeWidth={1.5} /></ActBtn>
 </div>
 );
};
/* Your prompt and its action row: one hover zone (bubble, the gap and the row). Leaving the zone hides the row
   after 300ms; coming back within that time keeps it. */
const PromptZone = ({ editing, children }: { editing?: boolean; children: React.ReactNode }) => {
 const [hot, setHot] = useState(false);
 const timer = useRef<number | undefined>(undefined);
 useEffect(() => () => window.clearTimeout(timer.current), []);
 return (
 <div
 className={cn("la-msg-zone", hot && "is-hot", editing && "is-editing")}
 onPointerEnter={() => { window.clearTimeout(timer.current); setHot(true); }}
 onPointerLeave={() => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setHot(false), 300); }}
 >
 {children}
 </div>
 );
};
/* Inline prompt editor: Cancel and Send (Send replaces the prompt and regenerates the reply) */
const PromptEditor = ({ initial, onCancel, onSend, busy }: { initial: string; onCancel: () => void; onSend: (t: string) => void; busy?: boolean }) => {
 const [v, setV] = useState(initial);
 const ref = useRef<HTMLTextAreaElement>(null);
 useLayoutEffect(() => {
 const el = ref.current; if (!el) return;
 el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
 }, [v]);
 useEffect(() => { const el = ref.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, []);
 const send = () => { const t = v.trim(); if (t && !busy) onSend(t); };
 return (
 <div className="la-msg-edit">
 <textarea ref={ref} value={v} rows={1} aria-label="Edit your prompt" onChange={(e) => setV(e.target.value)}
 onKeyDown={(e) => {
 if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onCancel(); }
 else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
 }} />
 <div className="la-msg-edit-acts">
 <button type="button" className="la-msg-edit-btn" onClick={onCancel}>Cancel</button>
 <button type="button" className="la-msg-edit-btn is-pri" onClick={send} disabled={!v.trim() || busy}>Send</button>
 </div>
 </div>
 );
};
// Earlier builds: one row for every message (Copy, Edit into the message box)
const MsgActions = ({ text, onEdit, align = "start" }: { text: string; onEdit: (t: string) => void; align?: "start" | "end" }) => {
 const [copied, copy] = useCopy(text);
 return (
 <div className={cn("la-msg-acts", align === "end" && "is-end")}>
 <ActBtn label={copied ? "Copied" : "Copy"} onClick={copy}>{copied ? <Check size={14} strokeWidth={2} /> : <Copy size={14} strokeWidth={1.5} />}</ActBtn>
 <ActBtn label="Edit" onClick={() => onEdit(text)}><Pencil size={14} strokeWidth={1.5} /></ActBtn>
 </div>
 );
};
const tableText = (cols: string[], rows: (string | number)[][]) => [cols, ...rows].map((r) => r.join("\t")).join("\n");

const ThreadRow = ({ thread, icon, isPinned, isActive, onOpen, onPinToggle, onRename, onDelete }: ThreadRowProps) => {
 const [editing, setEditing] = useState(false);

 const [draft, setDraft] = useState(thread.name);
 const cancelled = useRef(false);
 const startEdit = () => {
 cancelled.current = false;
 setDraft(thread.name);
 setEditing(true);
 };
 const finishEdit = () => {
 setEditing(false);
 const name = draft.trim();
 if (!cancelled.current && name && name !== thread.name) onRename(name);
 };
 const st = thread.status;
 // When a thread finishes: shimmer fades out (300ms) and its dot scales in
 const prevStatus = useRef(st);
 const [fading, setFading] = useState(false);
 const [landed, setLanded] = useState(false);
 useEffect(() => {
 const was = prevStatus.current;
 prevStatus.current = st;
 if (was === "working" && st !== "working") {
 setFading(true);
 setLanded(true);
 const t = window.setTimeout(() => setFading(false), 300);
 return () => window.clearTimeout(t);
 }
 }, [st]);
 const stClass =
 (st === "working" ? " st-p" : st === "ready" ? " st-r" : st === "needs-input" ? " st-q" : "") + (fading ? " st-fade" : "");
 return (
 <div
 className={`luka-thread-item group${stClass}${isActive ? " is-active" : ""}${editing ? " is-editing" : ""}`}
 role="button"
 tabIndex={0}
 aria-current={isActive ? "true" : undefined}
 aria-label={st ? `${thread.name} (${STATUS_LABEL[st]})` : undefined}
 onClick={editing ? undefined : onOpen}
 onKeyDown={(e) => {
 if (e.target !== e.currentTarget) return;
 if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen?.(); }
 }}
 >
 <span className="la-ri" aria-hidden="true">
 {icon}
 {(st === "ready" || st === "needs-input") && <span key="d" className={`la-ri-dot${landed ? " is-in" : ""}`} />}
 </span>
 {editing ? (
 <input
 className="la-rename"
 value={draft}
 autoFocus
 aria-label="Thread name"
 onChange={(e) => setDraft(e.target.value)}
 onClick={(e) => e.stopPropagation()}
 onFocus={(e) => { const i = e.currentTarget; i.setSelectionRange(0, i.value.length, "backward"); i.scrollLeft = 0; }}
 onKeyDown={(e) => {
 e.stopPropagation();
 if (e.key === "Enter") { e.preventDefault(); finishEdit(); }
 else if (e.key === "Escape") { e.preventDefault(); cancelled.current = true; setEditing(false); }
 }}
 onBlur={finishEdit}
 />
 ) : (
 // Double-click the name to rename it inline
 <span className="truncate flex-1 text-left" onDoubleClick={(e) => { e.stopPropagation(); startEdit(); }}>{thread.name}</span>
 )}
 {!editing && (
 <span className="la-acts">
 <LukaTip label={isPinned ? "Unpin" : "Pin"}>
 <button
 type="button"
 className="la-act"
 aria-label={isPinned ? "Unpin" : "Pin"}
 onClick={(e) => { e.stopPropagation(); onPinToggle(); }}
 >
 <Pin size={16} strokeWidth={1.5} />
 </button>
 </LukaTip>
 <LukaTip label="Delete">
 <button
 type="button"
 className="la-act is-delete"
 aria-label="Delete"
 onClick={(e) => { e.stopPropagation(); onDelete(e.currentTarget.closest<HTMLElement>(".luka-thread-item")); }}
 >
 <Trash2 size={16} strokeWidth={1.5} />
 </button>
 </LukaTip>
 </span>
 )}
 </div>
 );
};


/* ── AutoFill constants ── */
function LukaIcon({ size = 20 }: { size?: number }) {
 return <Zap className="text-white" size={size} fill="white" strokeWidth={0} />;
}

const ENGAGEMENT_SECTIONS = [
 { code: 'CO', label: 'Client Onboarding', forms: 3, estimatedPct: 75 },
 { code: 'PL', label: 'Planning', forms: 8, estimatedPct: 80 },
 { code: 'RA', label: 'Risk Assessment', forms: 20, estimatedPct: 65 },
 { code: 'RP', label: 'Response to Risk', forms: 11, estimatedPct: 70 },
 { code: 'SO', label: 'Completion & Signoffs', forms: 20, estimatedPct: 60 },
];

const SECTION_BADGE_COLORS: Record<string, string> = {
 CO: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
 PL: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
 RA: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
 RP: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
 SO: 'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300',
};

const RELATED_TEMPLATES = [
 "Management Representation Letter",
 "Risk Assessment Summary",
 "Audit Planning Memo",
];

/* ── Form slash-command registry — add entries here to extend /NNN pattern ── */
interface FormCommand {
 code: string;
 label: string;
 formKey: string;
 section: string;
}
const FORM_COMMANDS: FormCommand[] = [
 { code: "501", label: "Observation & Inquiry", formKey: "aud-ra-obs", section: "RA" },
 { code: "505", label: "Management Inquiries", formKey: "aud-505", section: "RA" },
 { code: "507", label: "Governance Minutes", formKey: "aud-507", section: "RA" },
 { code: "510", label: "Entity Understanding", formKey: "aud-510", section: "RA" },
 { code: "511", label: "IT Environment", formKey: "aud-511", section: "RA" },
 { code: "514", label: "Prior Period Errors", formKey: "aud-514", section: "RA" },
];

type PromptItem =
 | { kind: "generic"; label: string }
 | { kind: "saved"; label: string }
 | { kind: "form"; code: string; label: string; formKey: string; section: string };

/* ── FormCommandFlow — connected vs disconnected mode ── */
interface FormCommandFlowProps {
 formCommand: FormCommand;
 phase: "idle" | "analyzing" | "done" | "scraping" | "preview";
 connectedSources: string[];
 uploadedFile: string | null;
 engagement: { client: string; id: string } | null;
 onUpload: (fileName: string) => void;
 onPopulate: () => void;
 onBack: () => void;
}

function FormCommandFlow({ formCommand, phase, connectedSources, uploadedFile, engagement, onUpload, onPopulate, onBack }: FormCommandFlowProps) {
 const isConnected = connectedSources.length > 0;
 const sourceName = connectedSources[0] ?? "data source";
 return (
 <div className="flex flex-col items-center px-6 pt-8 pb-6 min-h-[60vh] overflow-y-auto">
 <div className="mb-3 flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4]">
 <Zap className="text-white" size={22} fill="white" strokeWidth={0} />
 </div>
 <div className="flex items-center gap-2 mb-1.5">
 <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono ${SECTION_BADGE_COLORS[formCommand.section] ?? "bg-muted text-muted-foreground"}`}>
 {formCommand.section}
 </span>
 <span className="text-xs font-mono text-muted-foreground">/{formCommand.code}</span>
 </div>
 <h2 className="text-lg font-semibold text-foreground mb-0.5 text-center">{formCommand.label}</h2>
 {engagement && (
 <p className="text-xs text-muted-foreground text-center mb-5">{engagement.client} · {engagement.id}</p>
 )}

 {isConnected ? (
 phase === "analyzing" ? (
 <div className="flex flex-col items-center gap-3 mt-2 w-full max-w-[280px]">
 <p className="text-sm text-muted-foreground text-center">
 Pulling from <span className="font-medium">{sourceName}</span>…
 </p>
 <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
 <motion.div
 className="h-full rounded-full bg-gradient-to-r from-[#8649F1] to-[#2355A4]"
 initial={{ width: "0%" }}
 animate={{ width: "100%" }}
 transition={{ duration: 2.5, ease: "linear" }}
 />
 </div>
 <div className="flex items-center gap-2 text-xs text-muted-foreground">
 <Loader2 className="h-3.5 w-3.5 animate-spin" />
 Analyzing form fields…
 </div>
 </div>
 ) : (
 <div className="w-full max-w-[300px]">
 <div className="rounded-[10px] border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/30 p-4 mb-4">
 <div className="flex items-center gap-2 mb-2.5">
 <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0" />
 <span className="text-sm font-semibold text-green-700 dark:text-green-400">Ready to populate</span>
 </div>
 <div className="space-y-1.5 text-sm">
 {[["Procedure comments", "8 fields"], ["Done-by fields", "4 fields"], ["WP references", "3 fields"]].map(([k, v]) => (
 <div key={k} className="flex justify-between text-foreground/70">
 <span>{k}</span><span className="font-mono text-xs font-semibold">{v}</span>
 </div>
 ))}
 </div>
 <p className="text-[10px] text-muted-foreground mt-2.5 pt-2 border-t border-green-200 dark:border-green-800">Source: {sourceName}</p>
 </div>
 <button onClick={onPopulate} className="w-full h-10 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md mb-2.5 flex items-center justify-center gap-2">
 <Check className="h-4 w-4" /> Populate {formCommand.label}
 </button>
 <button onClick={onBack} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-1">← Back to chat</button>
 </div>
 )
 ) : phase === "idle" ? (
 <div className="w-full max-w-[300px]">
 <p className="text-sm text-muted-foreground text-center mb-4 leading-relaxed">
 No data source connected. Upload the minutes or governance document and Luka will extract and populate the form.
 </p>
 <label className="block w-full rounded-[12px] border-2 border-dashed border-border hover:border-primary/40 transition-colors cursor-pointer p-6 text-center mb-3">
 <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
 <p className="text-sm font-medium text-foreground mb-1">Drop file here</p>
 <p className="text-xs text-muted-foreground">PDF, Word, or Excel</p>
 <input type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f.name); }} />
 </label>
 <button onClick={onBack} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-1">← Back to chat</button>
 </div>
 ) : phase === "scraping" ? (
 <div className="flex flex-col items-center gap-3 mt-2 w-full max-w-[280px]">
 {uploadedFile && (
 <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-md px-3 py-1.5">
 <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" /><span className="truncate max-w-[200px]">{uploadedFile}</span>
 </div>
 )}
 <div className="flex items-center gap-2 text-sm text-muted-foreground">
 <Loader2 className="h-4 w-4 animate-spin" /> Scraping document…
 </div>
 </div>
 ) : (
 <div className="w-full max-w-[300px]">
 {uploadedFile && (
 <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-md px-3 py-1.5 mb-3 w-fit mx-auto">
 <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" /><span className="truncate max-w-[200px]">{uploadedFile}</span>
 </div>
 )}
 <div className="rounded-[10px] border border-primary/20 bg-primary/5 p-4 mb-4">
 <div className="flex items-center gap-2 mb-2.5">
 <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
 <span className="text-sm font-semibold text-foreground">Extraction complete</span>
 </div>
 <div className="space-y-1.5 text-sm">
 {[["Agenda items found", "7 items"], ["Part A comments", "5 fields"], ["Part B comments", "2 fields"]].map(([k, v]) => (
 <div key={k} className="flex justify-between text-foreground/70">
 <span>{k}</span><span className="font-mono text-xs font-semibold">{v}</span>
 </div>
 ))}
 </div>
 </div>
 <button onClick={onPopulate} className="w-full h-10 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md mb-2.5 flex items-center justify-center gap-2">
 <Check className="h-4 w-4" /> Populate {formCommand.label}
 </button>
 <button onClick={onBack} className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-1">← Back to chat</button>
 </div>
 )}
 </div>
 );
}

// ── PBC Document Viewer helpers ─────────────────────────────────────────────

const PBC_HEAD = "hsl(215 75% 22%)";
const PBC_BODY = "hsl(222 35% 16%)";
const PBC_SUBTLE = "hsl(222 15% 55%)";
const PBC_FONT = "'DM Sans', system-ui, sans-serif";

function renderPBCInline(text: string): React.ReactNode[] {
 return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
 part.startsWith("**") && part.endsWith("**")
 ? <strong key={i}>{part.slice(2, -2)}</strong>
 : part
 );
}

function PBCDocContent({ content }: { content: string }) {
 const lines = content.split("\n");
 const elements: React.ReactNode[] = [];
 const tableBuffer: string[] = [];
 let k = 0;

 const flushTable = () => {
 if (!tableBuffer.length) return;
 const rows = tableBuffer.splice(0);
 const dataRows = rows.filter(r => /[a-zA-Z0-9#*☐]/.test(r));
 const parsedRows = dataRows.map(r =>
 r.split("|").filter((_, j, a) => j > 0 && j < a.length - 1).map(c => c.trim())
 );
 if (!parsedRows.length) return;
 elements.push(
 <div key={k++} style={{ overflowX: "auto", marginBottom: 16 }}>
 <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: PBC_FONT }}>
 <thead>
 <tr>
 {parsedRows[0].map((cell, j) => (
 <th key={j} style={{ padding: "8px 12px", textAlign: "left", fontSize: 12, fontWeight: 700, color: PBC_HEAD, borderBottom: "2px solid hsl(220 20% 90%)", background: "hsl(220 30% 97%)" }}>
 {renderPBCInline(cell)}
 </th>
 ))}
 </tr>
 </thead>
 <tbody>
 {parsedRows.slice(1).map((row, j) => (
 <tr key={j} style={{ borderBottom: "1px solid hsl(220 20% 94%)" }}>
 {row.map((cell, m) => (
 <td key={m} style={{ padding: "8px 12px", fontSize: 13, color: PBC_BODY, verticalAlign: "top", lineHeight: 1.6 }}>
 {renderPBCInline(cell)}
 </td>
 ))}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 );
 };

 for (const line of lines) {
 if (line.startsWith("|")) { tableBuffer.push(line); continue; }
 if (tableBuffer.length) flushTable();

 if (/^---+$/.test(line)) {
 elements.push(<hr key={k++} style={{ border: "none", borderTop: "1px solid hsl(220 20% 90%)", margin: "16px 0" }} />);
 } else if (line.startsWith("# ")) {
 elements.push(<h1 key={k++} style={{ fontSize: 20, fontWeight: 700, color: PBC_HEAD, fontFamily: PBC_FONT, margin: "0 0 8px 0", lineHeight: 1.3 }}>{renderPBCInline(line.slice(2))}</h1>);
 } else if (line.startsWith("## ")) {
 elements.push(<h2 key={k++} style={{ fontSize: 15, fontWeight: 700, color: PBC_HEAD, fontFamily: PBC_FONT, margin: "24px 0 8px 0", paddingBottom: 6, borderBottom: "2px solid hsl(215 75% 22% / 0.15)" }}>{renderPBCInline(line.slice(3))}</h2>);
 } else if (line.startsWith("### ")) {
 elements.push(<h3 key={k++} style={{ fontSize: 12, fontWeight: 700, color: PBC_HEAD, fontFamily: PBC_FONT, margin: "16px 0 6px 0", textTransform: "uppercase" as const, letterSpacing: "0.05em" }}>{renderPBCInline(line.slice(4))}</h3>);
 } else if (/^[-*] /.test(line)) {
 elements.push(
 <div key={k++} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 4 }}>
 <span style={{ color: PBC_SUBTLE, flexShrink: 0, marginTop: 2 }}>•</span>
 <span style={{ fontSize: 13, color: PBC_BODY, fontFamily: PBC_FONT, lineHeight: 1.7 }}>{renderPBCInline(line.slice(2))}</span>
 </div>
 );
 } else if (line.trim() === "") {
 elements.push(<div key={k++} style={{ height: 8 }} />);
 } else {
 elements.push(<p key={k++} style={{ fontSize: 13, color: PBC_BODY, fontFamily: PBC_FONT, lineHeight: 1.7, margin: "0 0 6px 0" }}>{renderPBCInline(line)}</p>);
 }
 }
 if (tableBuffer.length) flushTable();

 return <>{elements}</>;
}

function PBCEditableContent({
 html,
 editRef,
 onDirty,
}: {
 html: string;
 editRef: React.RefObject<HTMLDivElement>;
 onDirty: () => void;
}) {
 const [toolbarPos, setToolbarPos] = useState<{ x: number; y: number } | null>(null);
 const toolbarRef = useRef<HTMLDivElement>(null);
 const savedRangeRef = useRef<Range | null>(null);

 useEffect(() => {
 if (editRef.current) editRef.current.innerHTML = html;
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 const updateToolbar = () => {
 const sel = window.getSelection();
 if (!sel || sel.isCollapsed || !sel.rangeCount) {
 setToolbarPos(null);
 return;
 }
 // Only show if selection is inside the editor
 const range = sel.getRangeAt(0);
 if (!editRef.current?.contains(range.commonAncestorContainer)) {
 setToolbarPos(null);
 return;
 }
 savedRangeRef.current = range.cloneRange();
 const rect = range.getBoundingClientRect();
 setToolbarPos({
 x: rect.left + rect.width / 2,
 y: rect.top - 8,
 });
 };

 useEffect(() => {
 document.addEventListener('selectionchange', updateToolbar);
 return () => document.removeEventListener('selectionchange', updateToolbar);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 const handleFormatAction = (action: string, formatValue?: string) => {
 if (!editRef.current) return;
 // Restore selection before applying format (toolbar click deselects)
 if (savedRangeRef.current) {
 const sel = window.getSelection();
 sel?.removeAllRanges();
 sel?.addRange(savedRangeRef.current);
 }
 editRef.current.focus();
 switch (action) {
 case 'bold': document.execCommand('bold', false); break;
 case 'italic': document.execCommand('italic', false); break;
 case 'underline': document.execCommand('underline', false); break;
 case 'superscript': document.execCommand('superscript', false); break;
 case 'bulletList': document.execCommand('insertUnorderedList', false); break;
 case 'numberedList': document.execCommand('insertOrderedList', false); break;
 case 'alignLeft': document.execCommand('justifyLeft', false); break;
 case 'alignCenter': document.execCommand('justifyCenter', false); break;
 case 'alignRight': document.execCommand('justifyRight', false); break;
 case 'textStyle': document.execCommand('formatBlock', false, formatValue); break;
 case 'textColor': document.execCommand('foreColor', false, formatValue); break;
 case 'undo': document.execCommand('undo', false); break;
 case 'redo': document.execCommand('redo', false); break;
 }
 onDirty();
 };

 return (
 <div style={{ position: "relative" }}>
 {toolbarPos && (
 <div
 style={{
 position: "fixed",
 left: toolbarPos.x,
 top: toolbarPos.y,
 transform: "translate(-50%, -100%)",
 zIndex: 9999,
 pointerEvents: "auto",
 }}
 onMouseDown={e => e.preventDefault()}
 >
 <RichTextToolbar
 inline
 toolbarRef={toolbarRef}
 onFormatAction={handleFormatAction}
 />
 </div>
 )}
 <div
 ref={editRef}
 contentEditable
 suppressContentEditableWarning
 onInput={onDirty}
 style={{ outline: "none", cursor: "text", minHeight: 600 }}
 />
 </div>
 );
}

const RAIL_PIN_KEY = "luka-rail-pinned";
// The pin is remembered for the session; before that, Settings › Left panel decides
const readRailPinned = () => { try { const v = sessionStorage.getItem(RAIL_PIN_KEY); return v === null ? getLukaPrefs().rail === "open" : v === "1"; } catch { return false; } };
const writeRailPinned = (on: boolean) => { try { sessionStorage.setItem(RAIL_PIN_KEY, on ? "1" : "0"); } catch { /* ignore */ } };
// Pinned rail width (frame): drag its right edge. Default 280, max 400; released under 200 it collapses and unpins
const RAIL_W_KEY = "luka-rail-w";
const RAIL_W_DEFAULT = 280;
const RAIL_W_MAX = 400;
const RAIL_W_MIN = 200;
const readRailW = () => { try { const v = Number(sessionStorage.getItem(RAIL_W_KEY)); return v >= RAIL_W_MIN && v <= RAIL_W_MAX ? v : RAIL_W_DEFAULT; } catch { return RAIL_W_DEFAULT; } };
const writeRailW = (w: number) => { try { sessionStorage.setItem(RAIL_W_KEY, String(Math.round(w))); } catch { /* ignore */ } };

export function AskLukaOverlay({
 open,
 onOpenChange,
 initialQuery,
 autoFillMode,
 checklistLabel,
 engagementLabel,
 autoFillSources,
 onAutoFillConfirmed,
 onAutoFillAll,
 summaryMode,
 fillSummary,
 allTemplateSummary,
 autoFillProgress,
 nextChecklistLabel,
 onNavigateNext,
 onOpenEngagementSheet,
 engagementOverviewMode,
 onStartSectionBySection,
 initialTab,
 initialWorkspaceEngagement,
 pap501Mode,
 pap501IsRegenerate,
 pap501Sources,
 onPap501Accept,
 currentEngagementId,
 // eslint-disable-next-line @typescript-eslint/no-unused-vars
 currentChecklistKey,
 initialAiMessage,
 initialAiMessagePrompts,
 onAutoFillFromThread,
}: AskLukaOverlayProps) {
 const [activeTab, setActiveTab] = useState<"threads" | "workspace">("threads");
 const [inputValue, setInputValue] = useState("");
 const [threadSearch, setThreadSearch] = useState("");
 const [aiConversation, setAiConversation] = useState<{ role: "luka" | "user"; text: string; chips?: string[] }[]>([]);
 const [aiConversationTyping, setAiConversationTyping] = useState(false);
 // Demo conversations per thread id, and which threads are "working" (start time)
 const [convos, setConvos] = useState<Record<string, DemoMsg[]>>({});
 // Saved prompts (demo: localStorage); they show in the message box's "/" suggestions under "Saved"
 const [savedPrompts, setSavedPrompts] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("luka-saved-prompts") || "[]"); } catch { return []; } });
 const toggleSavedPrompt = (text: string) => {
 const t = text.trim();
 setSavedPrompts((list) => {
 const has = list.includes(t);
 const next = has ? list.filter((x) => x !== t) : [t, ...list];
 try { localStorage.setItem("luka-saved-prompts", JSON.stringify(next)); } catch { /* ignore */ }
 if (!has) toast("Prompt saved", { duration: 2000 });
 return next;
 });
 };
 // The prompt being edited inline: thread chats ("t:<thread>:<index>") or the scripted chat ("a:<index>")
 const [editingPrompt, setEditingPrompt] = useState<string | null>(null);
 // TB mapping demo: steps play once on first open; answers keyed by account
 const [tbStep, setTbStep] = useState(0);
 const [tbAnswers, setTbAnswers] = useState<Record<string, string>>({});
 const [tbOther, setTbOther] = useState<{ acct: string; text: string } | null>(null);
 const [demoRuns, setDemoRuns] = useState<Record<string, number>>({});
 const demoTimers = useRef<Record<string, number>>({});
 const [demoNow, setDemoNow] = useState(() => Date.now());
 // File preview pane (demo): opens beside the chat inside the Luka window
 const [filePreview, setFilePreview] = useState<(DemoFile & { version: number }) | null>(null);
 const prePreviewFullscreen = useRef<boolean | null>(null);
 // Document panel state: chat only → split (chat | document) → focus (document fills Luka's content area);
 // "tab" is collapsed to a slim tab on Luka's right edge
 const [previewView, setPreviewView] = useState<"chat" | "split" | "focus" | "tab">("chat");
 // The file card that opened the panel gets focus back when it closes; the rail folds while a document is open
 const previewOpener = useRef<HTMLElement | null>(null);
 const preDocRailCollapsed = useRef<boolean | null>(null);
 const filePaneRef = useRef<HTMLElement | null>(null);
 const [savedFiles, setSavedFiles] = useState<Record<string, true>>({});
 // Default split: Settings › Right panel › Default width (frame)
 const defaultSplitPct = () => (LUKA_EXTRAS ? 40 : panelChatPct(getLukaPrefs().panelWidth));
 const [splitChatPct, setSplitChatPct] = useState(defaultSplitPct);
 const [splitDragging, setSplitDragging] = useState(false);
 const [splitLimit, setSplitLimit] = useState(false);
 const previewCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const aiConvBottomRef = useRef<HTMLDivElement>(null);
 const [isFullscreen, setIsFullscreen] = useState(false);
 // Left panel: collapsed to the icon rail unless the user pinned it open (remembered for the session)
 const [threadsSidebarCollapsed, setThreadsSidebarCollapsed] = useState(() => !readRailPinned());
 const [railW, setRailW] = useState(() => (LUKA_EXTRAS ? 292 : readRailW()));
 const [railDragging, setRailDragging] = useState(false);
 const [railLimit, setRailLimit] = useState(false);
 const [showAllRecents, setShowAllRecents] = useState(false);
 const [recentsFit, setRecentsFit] = useState(8);
 // Dev-only mode switch (A: icon-only segmented toggle, B: one selector with a menu)
 const [modeSwitch, setModeSwitch] = useState(() => getLukaDev().mode);
 useEffect(() => subscribeLukaDev((d) => setModeSwitch(d.mode)), []);
 const [shareOn, setShareOn] = useState(() => getLukaDev().share !== "off");
 useEffect(() => subscribeLukaDev((d) => setShareOn(d.share !== "off")), []);
 // Workspaces' left panel: its search text and scroll position outlive collapsing and switching to Threads
 const [workspaceSearch, setWorkspaceSearch] = useState("");
 const workspaceScroll = useRef(0);
 const [workspaceDelTarget, setWorkspaceDelTarget] = useState<WorkspaceEngagement | null>(null);
 // Workspaces: the listed ones and the open one (null = none open yet)
 const workspaces = useWorkspaces();
 const { add: listWorkspace } = workspaces;
 const [workspaceEngagement, setWorkspaceEngagement] = useState<WorkspaceEngagement | null>(null);
 const openWorkspace = useCallback((workspace: WorkspaceEngagement) => {
 setWorkspaceEngagement(workspace);
 listWorkspace(workspace);
 }, [listWorkspace]);
 const [pinnedThreads, setPinnedThreads] = useState<ThreadItem[]>(initialPinnedThreads);
 const [recentThreads, setRecentThreads] = useState<ThreadItem[]>(initialRecentThreads);
 const demoFinishStarted = useRef(false);
 useEffect(() => {
 if (!open || demoFinishStarted.current) return;
 demoFinishStarted.current = true;
 const finish = (id: string) => {
 const apply = (list: ThreadItem[]) =>
 list.map((t) => (t.id === id && t.status === "working" ? { ...t, status: "ready" as const, lastActivityAt: new Date() } : t));
 setPinnedThreads(apply);
 setRecentThreads(apply);
 };
 const a = window.setTimeout(() => finish("p1"), 3000);
 return () => { window.clearTimeout(a); demoFinishStarted.current = false; };
 }, [open]);
 // The thread open in the main area: a rail row (by id) or, when none, the live flow/chat
 const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
 const [liveThreadName, setLiveThreadName] = useState<string | null>(null);
 const [liveActivityAt, setLiveActivityAt] = useState<Date>(() => new Date());
 const [settingsOpen, setSettingsOpen] = useState(false);
 // Frame: Settings maximizes Luka and opens over Luka only; closing puts Luka back to its earlier size
 const [settingsHost, setSettingsHost] = useState<HTMLDivElement | null>(null);
 // Scroll areas show a thin scrollbar on hover and while scrolling (class set briefly on the element that scrolled)
 const lukaRootRef = useRef<HTMLDivElement | null>(null);
 useEffect(() => {
 const timers = new WeakMap<Element, number>();
 const onScroll = (e: Event) => {
 const el = e.target;
 if (!(el instanceof HTMLElement) || !el.closest(".la-scroll-scope")) return;
 el.classList.add("la-scrolling");
 window.clearTimeout(timers.get(el));
 timers.set(el, window.setTimeout(() => el.classList.remove("la-scrolling"), 800));
 };
 // Hover: Chrome doesn't repaint a scrollbar on :hover, so mark the scroll areas under the pointer
 let hovered: HTMLElement[] = [];
 const onOver = (e: Event) => {
 const next: HTMLElement[] = [];
 for (let el = e.target instanceof HTMLElement ? e.target : null; el && el.closest(".la-scroll-scope"); el = el.parentElement) {
 if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) next.push(el);
 }
 hovered.forEach((el) => { if (!next.includes(el)) el.classList.remove("la-sb-hover"); });
 next.forEach((el) => el.classList.add("la-sb-hover"));
 hovered = next;
 };
 document.addEventListener("scroll", onScroll, true);
 document.addEventListener("pointerover", onOver, true);
 return () => {
 document.removeEventListener("scroll", onScroll, true);
 document.removeEventListener("pointerover", onOver, true);
 hovered.forEach((el) => el.classList.remove("la-sb-hover"));
 };
 }, []);
 const [analysisPhase, setAnalysisPhase] = useState<"idle" | "analyzing" | "ready">("idle");
 const [pap501Phase, setPap501Phase] = useState<"source-select" | "upload" | "analyzing" | "artifact">("source-select");
 const [pap501SourceType, setPap501SourceType] = useState<'connected' | 'upload' | null>(null);
 const [pap501Files, setPap501Files] = useState<{ year1: File | null; year2: File | null; year3: File | null }>({ year1: null, year2: null, year3: null });
 const pap501AnalyzingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

 useEffect(() => {
 if (open && initialQuery) setInputValue(initialQuery);
 }, [open, initialQuery]);

 useEffect(() => {
 if (open && initialAiMessage) {
 setAiConversation([{ role: "luka", text: initialAiMessage, chips: initialAiMessagePrompts ?? quickPrompts }]);
 setAiConversationTyping(false);
 }
 }, [open, initialAiMessage]);

 useEffect(() => {
 if (aiConvBottomRef.current) {
 aiConvBottomRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
 }
 }, [aiConversation, aiConversationTyping, convos, demoRuns, activeThreadId]);

 useEffect(() => {
 if (open && autoFillMode) {
 setAnalysisPhase("analyzing");
 const t = window.setTimeout(() => setAnalysisPhase("ready"), 2200);
 return () => window.clearTimeout(t);
 } else {
 setAnalysisPhase("idle");
 }
 }, [open, autoFillMode]);

 useEffect(() => {
 if (pap501AnalyzingTimerRef.current) clearTimeout(pap501AnalyzingTimerRef.current);
 if (open && pap501Mode) {
 if (pap501IsRegenerate) {
 setPap501Phase("analyzing");
 pap501AnalyzingTimerRef.current = window.setTimeout(() => setPap501Phase("artifact"), 2500);
 } else {
 setPap501Phase("source-select");
 setPap501SourceType(null);
 setPap501Files({ year1: null, year2: null, year3: null });
 }
 } else {
 setPap501Phase("source-select");
 setPap501SourceType(null);
 setPap501Files({ year1: null, year2: null, year3: null });
 }
 return () => { if (pap501AnalyzingTimerRef.current) clearTimeout(pap501AnalyzingTimerRef.current); };
 }, [open, pap501Mode, pap501IsRegenerate]);

 // Inside an engagement the picker is set automatically (and follows the page), unless turned off in Settings
 useEffect(() => {
 if (!open || !getLukaPrefs().autoFilter) return;
 const id = currentEngagementId || routeEngagementId();
 if (!id) return;
 const eng = findEngagement(id, loadEngagements());
 if (eng) setSelectedEngagement({ client: eng.client, id, yearEnd: eng.yearEnd, status: eng.status === "New" ? "New" : "Active" });
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [open, currentEngagementId, typeof window !== "undefined" ? window.location.pathname : ""]);
 // Auto-select the current engagement when opening
 useEffect(() => {
 if (!open || selectedEngagement) return;
 if (!getLukaPrefs().autoFilter && !autoFillMode && !pap501Mode) return;
 // Prefer direct ID match from currentEngagementId prop
 if (currentEngagementId) {
 const byId = ENGAGEMENTS.find(e => e.id === currentEngagementId);
 if (byId) { setSelectedEngagement(byId); return; }
 }
 // Fall back to label matching in autoFill/pap501 modes
 if ((autoFillMode || pap501Mode) && engagementLabel) {
 const match = ENGAGEMENTS.find(e =>
 e.id.toLowerCase().includes(engagementLabel.toLowerCase()) ||
 engagementLabel.toLowerCase().includes(e.id.toLowerCase()) ||
 e.client.toLowerCase().includes(engagementLabel.toLowerCase())
 );
 if (match) {
 setSelectedEngagement(match);
 } else {
 const parts = engagementLabel.split(" · ");
 setSelectedEngagement({ client: parts[0] ?? engagementLabel, id: parts[1] ?? engagementLabel, yearEnd: "", status: "Active" });
 }
 }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [open, currentEngagementId, autoFillMode, pap501Mode, engagementLabel]);

 useEffect(() => {
 const openHandler = () => setSettingsOpen(true);
 window.addEventListener("open-luka-settings", openHandler);
 return () => window.removeEventListener("open-luka-settings", openHandler);
 }, []);

 useEffect(() => {
 setLukaOpen(open);
 }, [open]);

 // Every open starts collapsed unless pinned; flows below may still collapse it
 useEffect(() => { if (open) setThreadsSidebarCollapsed(!readRailPinned()); }, [open]);

 useEffect(() => {
 if (!open) return;
 if (initialTab === "workspace") {
 setActiveTab("workspace");
 setIsFullscreen(true);
 setThreadsSidebarCollapsed(true);
 if (initialWorkspaceEngagement) {
 // Opening Luka also selects the page's engagement, which mustn't take the card away
 visitWorkspace(initialWorkspaceEngagement, null);
 }
 } else {
 setActiveTab("threads");
 // Every open starts at the default size: Side (50%) unless Settings → Default size says Full.
 // Full width otherwise comes only from Luka's own Expand control.
 if (!isLukaStandalone()) setIsFullscreen(getLukaPrefs().size === "full");
 }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [open, initialTab]);

 const unpinThread = (idx: number) => {
 setPinnedThreads((prev) => {
 const next = [...prev];
 const [item] = next.splice(idx, 1);
 if (item) setRecentThreads((r) => [item,...r]);
 return next;
 });
 };
 const pinThread = (idx: number) => {
 setRecentThreads((prev) => {
 const next = [...prev];
 const [item] = next.splice(idx, 1);
 if (item) setPinnedThreads((p) => [...p, item]);
 return next;
 });
 };
 const [isMinimized, setIsMinimized] = useState(false);
const [workspaceLoading, setWorkspaceLoading] = useState(false);
 const [showAddEngagementModal, setShowAddEngagementModal] = useState(false);
 const [showPromptWindow, setShowPromptWindow] = useState(false);
 const [selectedPromptIndex, setSelectedPromptIndex] = useState(0);
 const [activeFlow, setActiveFlow] = useState<string | null>(null);
 const hasLoadedWorkspace = useRef(false);
 const threadsFullscreenRef = useRef(false);
 const inputRef = useRef<HTMLTextAreaElement>(null);
 // Edit on a message: put its text back in the composer, caret at the end
 const editIntoComposer = (text: string) => {
 setInputValue(text);
 setShowPromptWindow(false);
 requestAnimationFrame(() => {
 const el = inputRef.current;
 if (!el) return;
 el.focus();
 el.setSelectionRange(text.length, text.length);
 });
 };
 const [activityEntries, setActivityEntries] = useState<ActivityEntry[]>([]);
 const [activityMinimized, setActivityMinimized] = useState(false);
 const [isActivityProcessing, setIsActivityProcessing] = useState(false);
 const activityIdCounter = useRef(0);
 const [isEnhancing, setIsEnhancing] = useState(false);
 const [originalPrompt, setOriginalPrompt] = useState<string | null>(null);
 const [enhancedPrompt, setEnhancedPrompt] = useState<string | null>(null);
 const [enhanceCount, setEnhanceCount] = useState(0);
 const [selectedModel, setSelectedModel] = useState(LUKA_EXTRAS ? "GPT-5.4 Pro" : "Auto");
 const [showModelDropdown, setShowModelDropdown] = useState(false);
 const [hoveredModelIndex, setHoveredModelIndex] = useState(-1);
 const modelDropdownRef = useRef<HTMLDivElement>(null);
 const [showPlusTray, setShowPlusTray] = useState(false);
 const plusTrayRef = useRef<HTMLDivElement>(null);
 const [showEngagementTray, setShowEngagementTray] = useState(false);
 const [engagementSearch, setEngagementSearch] = useState("");
 const [selectedEngagement, setSelectedEngagement] = useState<{ client: string; id: string; yearEnd: string; status: string } | null>(null);
 // Luka needs the client's live data, so an engagement whose Xero connection is outdated can't be chosen, prompted or opened as a workspace
 // The card asking for it is only on screen: it is never saved in a thread
 const [xeroGate, setXeroGate] = useState<XeroGate | null>(null);
 useSourceConnectionUpdates();
 const xeroCardRef = useRef<HTMLDivElement>(null);
 const xeroTitleId = useId();
 /** Asks to reauthorize when the engagement needs it, and returns true: the caller stops there. */
 const stopForXero = (eng: { id: string; client: string } | null, then: Partial<XeroGate> = {}) => {
 if (!eng?.id || getXeroConnectionState(eng.client) !== "outdated") return false;
 setXeroGate({ whileSelected: settledEngagement?.id, ...then, clientName: eng.client });
 return true;
 };
 const focusSoon = (el: () => HTMLElement | null) => window.setTimeout(() => el()?.focus(), 0);
 /** Takes the card away unanswered, along with the engagement choice that brought it up. */
 const leaveXeroGate = () => {
 if (!xeroGate) return;
 if (xeroGate.chosen) setSelectedEngagement(xeroGate.chosen.previous);
 setXeroGate(null);
 };
 const leaveXeroGateRef = useRef(leaveXeroGate);
 leaveXeroGateRef.current = leaveXeroGate;
 useEffect(() => { if (!open) leaveXeroGateRef.current(); }, [open]);
 useEffect(() => {
 setXeroGate((g) => (g && g.whileSelected !== null && g.whileSelected !== selectedEngagement?.id ? null : g));
 }, [selectedEngagement?.id]);
 useEffect(() => {
 if (!xeroGate) return;
 xeroCardRef.current?.focus({ preventScroll: true });
 xeroCardRef.current?.scrollIntoView({ block: "nearest" });
 }, [xeroGate]);
 // What leaving the card goes back to: never an engagement that is itself waiting for an answer
 const settledEngagement = xeroGate?.chosen ? xeroGate.chosen.previous : selectedEngagement;
 /** Returns true when the card came up instead. `previous`: what leaving the card goes back to, when the choice took more than one step. */
 const chooseEngagement = (eng: NonNullable<typeof selectedEngagement>, previous: typeof selectedEngagement = settledEngagement) => {
 setSelectedEngagement(eng);
 const stopped = stopForXero(eng, {
 chosen: { previous },
 whileSelected: eng.id,
 onApproved: () => focusSoon(() => inputRef.current),
 });
 if (!stopped) setXeroGate(null);
 return stopped;
 };
 /** Opens a listed workspace in Workspaces. The one already open isn't asked about again. */
 const visitWorkspace = (workspace: WorkspaceEngagement, whileSelected: XeroGate["whileSelected"] = settledEngagement?.id) => {
 const enter = () => { setXeroGate(null); switchTab("workspace"); openWorkspace(workspace); };
 leaveXeroGate();
 if (workspace.code === workspaceEngagement?.code || !stopForXero({ id: workspace.code, client: workspace.name }, { onApproved: enter, whileSelected })) enter();
 };
 const xeroCard = xeroGate && (
 <div
 ref={xeroCardRef}
 role="region"
 aria-labelledby={xeroTitleId}
 tabIndex={-1}
 className="mx-auto w-full max-w-[480px] shrink-0 scroll-mb-5 rounded-[10px] border bg-background px-8 pb-8 pt-10 outline-none"
 >
 <XeroReauthContent
 clientName={xeroGate.clientName}
 onReauthorized={() => {
 toast.success("Xero connection reauthorized");
 setXeroGate(null);
 xeroGate.onApproved?.();
 }}
 titleId={xeroTitleId}
 />
 </div>
 );
 // The selection before a client with several engagements was picked; the engagement is picked next
 const beforeClientPick = useRef<typeof selectedEngagement | undefined>(undefined);
 // Frame breadcrumb: which segment's menu is open (client or engagement). An empty id means "Client only"
 const [engMenu, setEngMenu] = useState<"client" | "engagement">("client");
 const crumbClientRef = useRef<HTMLButtonElement>(null);
 const crumbEngRef = useRef<HTMLButtonElement>(null);
 const engagementTrayRef = useRef<HTMLDivElement>(null);
 // Narrow Luka (< 720px): the client shows as initials; a click expands it, pointer-leave folds it back
 const [crumbExpanded, setCrumbExpanded] = useState(false);
 const crumbFoldTimer = useRef<number | null>(null);
 const [activeFormCommand, setActiveFormCommand] = useState<FormCommand | null>(null);
 const [formCommandPhase, setFormCommandPhase] = useState<"idle" | "analyzing" | "done" | "scraping" | "preview">("idle");
 const [uploadedFile, setUploadedFile] = useState<string | null>(null);

 // PBC Request flow state
 const [pbcThreadId, setPBCThreadId] = useState<string | null>(null);
 const [pbcDocContent, setPBCDocContent] = useState<string>("");
 const [pbcViewingDoc, setPBCViewingDoc] = useState<{ templateLabel: string } | null>(null);
 const [pbcEditing, setPBCEditing] = useState(false);
 const [pbcDocHtml, setPBCDocHtml] = useState<string | null>(null);
 const [pbcInitialPhase, setPBCInitialPhase] = useState<string | undefined>(undefined);
 const [pbcInitialWpNumbers, setPBCInitialWpNumbers] = useState<string[] | undefined>(undefined);
 const [pbcInitialTemplateId, setPBCInitialTemplateId] = useState<string | undefined>(undefined);
 const [pbcEditDirty, setPBCEditDirty] = useState(false);
 const pbcPreviewRef = useRef<HTMLDivElement>(null);
 const pbcEditRef = useRef<HTMLDivElement>(null);
 const ENGAGEMENTS = useMemo(() =>
 loadEngagements().map(e => ({
 client: e.client,
 id: e.id,
 yearEnd: e.yearEnd,
 status: e.status === "New" ? "New" : "Active",
 })),
 [open]);
 // Clients for the top-bar picker: every engagement's client, then platform clients with no engagement yet
 const lukaClients = useMemo(() => {
 const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9. ]/g, "").replace(/\b(inc|llc|ltd|corp)\.?/g, "").replace(/\s+/g, " ").trim();
 const same = (a: string, b: string) => { const x = norm(a), y = norm(b); return x === y || x.startsWith(y + " ") || y.startsWith(x + " "); };
 const names: string[] = [];
 ENGAGEMENTS.forEach((e) => { if (!names.includes(e.client)) names.push(e.client); });
 loadClients().forEach((c) => { if (c.status !== "Archived" && !names.some((n) => same(n, c.entityName))) names.push(c.entityName); });
 return names;
 }, [ENGAGEMENTS]);
 const engsOfClient = (client: string) => ENGAGEMENTS.filter((e) => e.client === client);
 // Demo source status: the engagement's connection, else the client's; with engagements but no connection → CSV only
 const lukaSourceStatus = (client: string, engId: string, live: "xero" | "quickbooks" | null): "xero" | "quickbooks" | "csv" | "none" => {
 const conn = live ?? (engId ? engagementConnection(engId) : null);
 if (conn) return conn;
 const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9. ]/g, "").replace(/\b(inc|llc|ltd|corp)\.?/g, "").replace(/\s+/g, " ").trim();
 const rec = loadClients().find((c) => { const x = norm(c.entityName), y = norm(client); return x === y || x.startsWith(y + " ") || y.startsWith(x + " "); });
 if (rec?.integration === "xero" || rec?.integration === "quickbooks") return rec.integration;
 return engsOfClient(client).length ? "csv" : "none";
 };
 useEffect(() => {
 if (!showEngagementTray) return;
 const handler = (e: MouseEvent) => {
 if (engagementTrayRef.current && !engagementTrayRef.current.contains(e.target as Node)) {
 setShowEngagementTray(false);
 }
 };
 document.addEventListener("mousedown", handler);
 return () => document.removeEventListener("mousedown", handler);
 }, [showEngagementTray]);

 // React to openLukaWithConfig() calls via push subscription (works even when overlay is already open)
 useEffect(() => {
 return subscribeLukaConfig((config) => {
 if (!config) return;
 if (config.tab) setActiveTab(config.tab);
 if (config.flow !== "pbc-request") {
 setActiveFlow(null);
 setPBCViewingDoc(null);
 setPBCEditing(false);
 setPBCEditDirty(false);
 setIsFullscreen(false);
 setThreadsSidebarCollapsed(true);
 }
 if (config.flow === "pbc-request") {
 if (config.engagementId) {
 const eng = ENGAGEMENTS.find(e => e.id === config.engagementId);
 if (eng) setSelectedEngagement(eng);
 }
 if (config.threadId && config.engagementId) {
 // Restore existing thread
 const stored = getPBCRequestByThread(config.engagementId, config.threadId);
 setPBCThreadId(config.threadId);
 setPBCInitialPhase(stored?.status === "responded" ? "responding" : undefined);
 setPBCInitialWpNumbers(stored?.wpNumbers);
 setPBCInitialTemplateId(stored?.templateId);
 setPBCDocContent(stored?.documentContent ?? "");
 } else {
 const newThreadId = `pbc-${Date.now()}`;
 const threadName = `PBC Request: ${new Date().toLocaleDateString()}`;
 setRecentThreads(prev => [{ id: newThreadId, name: threadName, eng: config.engagementId ?? selectedEngagement?.id ?? "", status: "working", createdAt: new Date(), lastActivityAt: new Date() },...prev]);
 setPBCThreadId(newThreadId);
 setPBCInitialPhase(undefined);
 setPBCInitialWpNumbers(undefined);
 setPBCInitialTemplateId(undefined);
 setPBCDocContent("");
 }
 setPBCViewingDoc(null);
 setPBCEditing(false);
 setActiveFlow("pbc-request");
 setIsFullscreen(false);
 setThreadsSidebarCollapsed(true);
 }
 });
 }, []);


 const showConnectors = useLukaFeature("connectors"); // hidden for now: see featureFlags.ts
 // Connector definitions - stateful
 const [connectors, setConnectors] = useState([
 { id: "quickbooks", name: "QuickBooks", connected: false, color: "#2CA01C", abbr: "QB" },
 { id: "xero", name: "Xero", connected: false, color: "#13B5EA", abbr: "XE" },
 { id: "google-drive", name: "Google Drive", connected: false, color: "#4285F4", abbr: "GD" },
 { id: "slack", name: "Slack", connected: false, color: "#4A154B", abbr: "SL" },
 { id: "plaid", name: "Plaid", connected: false, color: "#111111", abbr: "PL" },
 { id: "hubspot", name: "HubSpot", connected: false, color: "#FF7A59", abbr: "HS" },
 { id: "stripe", name: "Stripe", connected: false, color: "#635BFF", abbr: "ST" },
 { id: "excel", name: "Microsoft Excel", connected: false, color: "#217346", abbr: "XL" },
 { id: "outlook", name: "Microsoft Outlook", connected: false, color: "#0078D4", abbr: "OL" },
 ]);

 const connectedConnectors = connectors.filter(c => c.connected);
 const availableConnectors = connectors.filter(c => !c.connected);

 const handleConnectConnector = useCallback((id: string) => {
 setConnectors(prev => prev.map(c => c.id === id ? {...c, connected: true } : c));
 }, []);

 // Close plus tray on outside click
 useEffect(() => {
 const handler = (e: MouseEvent) => {
 if (plusTrayRef.current && !plusTrayRef.current.contains(e.target as Node)) {
 setShowPlusTray(false);
 }
 };
 document.addEventListener("mousedown", handler);
 return () => document.removeEventListener("mousedown", handler);
 }, []);


 const openaiIcon = (
 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
 <path d="M22.28 9.37a5.98 5.98 0 0 0-.52-4.93 6.07 6.07 0 0 0-6.55-2.91A5.98 5.98 0 0 0 10.69 0a6.07 6.07 0 0 0-5.8 4.27 5.98 5.98 0 0 0-4 2.9 6.07 6.07 0 0 0.74 7.12 5.98 5.98 0 0 0.52 4.93 6.07 6.07 0 0 0 6.55 2.91A5.98 5.98 0 0 0 13.31 24a6.07 6.07 0 0 0 5.8-4.27 5.98 5.98 0 0 0 4-2.9 6.07 6.07 0 0 0-.74-7.12ZM13.31 22.43a4.48 4.48 0 0 1-2.88-1.05l.14-.08 4.79-2.76a.78.78 0 0 0.39-.67v-6.74l2.02 1.17a.07.07 0 0 1.04.05v5.58a4.5 4.5 0 0 1-4.5 4.5ZM3.51 18.29a4.47 4.47 0 0 1-.54-3.01l.14.09 4.79 2.76a.78.78 0 0 0.78 0l5.85-3.38v2.33a.07.07 0 0 1-.03.06l-4.84 2.8a4.5 4.5 0 0 1-6.15-1.65ZM2.27 7.87a4.48 4.48 0 0 1 2.34-1.97V11.6a.78.78 0 0 0.39.67l5.85 3.38-2.02 1.17a.07.07 0 0 1-.07 0L3.92 14a4.5 4.5 0 0 1-1.65-6.15Zm17.15 4 L13.57 8.5l2.02-1.17a.07.07 0 0 1.07 0l4.84 2.8a4.5 4.5 0 0 1-.7 8.12V12.56a.78.78 0 0 0-.39-.67Zm2.01-3.02-.14-.09-4.79-2.76a.78.78 0 0 0-.78 0L9.87 9.38V7.05a.07.07 0 0 1.03-.06l4.84-2.8a4.5 4.5 0 0 1 6.69 4.66ZM8.72 12.63l-2.02-1.17a.07.07 0 0 1-.04-.05V5.83a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.79 2.76a.78.78 0 0 0-.39.67v6.74Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z" fill="currentColor"/>
 </svg>
 );

 const googleIcon = (
 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
 <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" fill="#4285F4"/>
 <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" fill="#34A853"/>
 <path d="M5.84 14.09A6.56 6.56 0 0 1 5.5 12c0-.72.12-1.43.34-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84Z" fill="#FBBC05"/>
 <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" fill="#EA4335"/>
 </svg>
 );

 const anthropicIcon = (
 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
 <path d="M13.83 2H16.8l6.2 20h-2.97l-1.51-5.08h-7.25L9.76 22H6.8l7.04-20Zm1.37 3.63L12.45 14.2h5.5l-2.75-8.57ZM8.6 2H5.6L0 22h2.97L8.6 2Z" fill="#D4A27F"/>
 </svg>
 );

 const modelGroups = [
 {
 ecosystem: "ChatGPT Ecosystem",
 icon: openaiIcon,
 models: [
 { name: "GPT-5.4 Pro", desc: "Analyze deeply", badge: "Thinking" },
 { name: "GPT-5.4 Standard", desc: "Write / summarize", badge: "Fast" },
 { name: "o3 Reasoning", desc: "Complex calculations", badge: "Reasoning" },
 { name: "GPT-4.1 Mini", desc: "Everyday tasks", badge: "Cheap + fast tasks" },
 ],
 },
 {
 ecosystem: "Google · Gemini",
 icon: googleIcon,
 models: [
 { name: "Gemini 3.1 Pro", desc: "Large documents", badge: "Large documents" },
 { name: "Gemini 3.1 Flash", desc: "Fast analysis", badge: "Fast" },
 { name: "Gemini Deep Think", desc: "Advanced reasoning", badge: "Reasoning" },
 ],
 },
 {
 ecosystem: "Anthropic · Claude",
 icon: anthropicIcon,
 models: [
 { name: "Claude Opus 4.6", desc: "Deep analysis", badge: "Large documents" },
 { name: "Claude Sonnet 4.6", desc: "Cheap + fast", badge: "Fast" },
 { name: "Claude Haiku", desc: "Cheap + fast", badge: "Cheap + fast tasks" },
 ],
 },
 ];

 /* Frame build (LUKA_EXTRAS off): modes only, no vendor or model names */
 const modeGroups = [
 {
 ecosystem: "",
 icon: null as React.ReactNode,
 models: [
 { name: "Auto", desc: "Picks the depth for each task", badge: "" },
 { name: "Fast", desc: "Quick answers", badge: "" },
 { name: "Deep thinking", desc: "Careful, step-by-step analysis", badge: "" },
 ],
 },
 ];
 const pickerGroups = LUKA_EXTRAS ? modelGroups : modeGroups;
 const allModels = modelGroups.flatMap(g => g.models);

 // Close model dropdown on outside click
 const handleModelDropdownOutsideClick = useCallback((e: MouseEvent) => {
 if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target as Node)) {
 setShowModelDropdown(false);
 }
 }, []);

 useEffect(() => {
 document.addEventListener("mousedown", handleModelDropdownOutsideClick);
 return () => document.removeEventListener("mousedown", handleModelDropdownOutsideClick);
 }, [handleModelDropdownOutsideClick]);

 const GENERIC_PROMPTS = [
 "Variance Analysis",
 "General Ledger Analysis",
 "Account Reconciliation",
 "Bank Reconciliation",
 "Aged AR Analysis",
 "Loan Amortization",
 "Tax Payable",
 ];

 // Slash-filter: text typed after the last '/'
 const slashFilter = inputValue.includes("/")
 ? inputValue.slice(inputValue.lastIndexOf("/") + 1).toLowerCase()
 : "";

 // Combined prompt list: form commands + generic prompts, filtered and ordered
 const allPromptItems: PromptItem[] = (() => {
 const formItems = FORM_COMMANDS
.filter(fc => !slashFilter || fc.code.startsWith(slashFilter) || fc.label.toLowerCase().includes(slashFilter))
.map(fc => ({ kind: "form" as const, code: fc.code, label: fc.label, formKey: fc.formKey, section: fc.section }));
 const genericItems = GENERIC_PROMPTS
.filter(p => !slashFilter || p.toLowerCase().includes(slashFilter))
.map(label => ({ kind: "generic" as const, label }));
 // Saved prompts (from a prompt's Save) come first, under "Saved"
 const savedItems = savedPrompts
.filter(p => !slashFilter || p.toLowerCase().includes(slashFilter))
.map(label => ({ kind: "saved" as const, label }));
 // When filter looks like a form code (starts with digit), show form commands first
 return /^\d/.test(slashFilter)
 ? [...formItems,...savedItems,...genericItems]
 : [...savedItems,...genericItems,...formItems];
 })();

 const autoResizeTextarea = useCallback(() => {
 const el = inputRef.current;
 if (!el) return;
 el.style.height = 'auto';
 // Grows with the text up to 6 lines, then scrolls (height includes the top and bottom padding)
 const cs = getComputedStyle(el);
 const lineHeight = parseInt(cs.lineHeight) || 22;
 const maxHeight = lineHeight * 6 + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
 el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
 el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
 }, []);

 const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => handleInputValue(e.target.value);
 const handleInputValue = (val: string) => {
 setInputValue(val);
 if (val.includes("/")) {
 setShowPromptWindow(true);
 setSelectedPromptIndex(0);
 } else {
 setShowPromptWindow(false);
 }
 requestAnimationFrame(autoResizeTextarea);
 };

 useEffect(() => {
 autoResizeTextarea();
 }, [inputValue, autoResizeTextarea]);
 // Re-measure when the composer's width changes (e.g. the chat column animating back
 // from 0 in Focus), so a height measured while squeezed doesn't stick
 useEffect(() => {
 const el = inputRef.current;
 if (!el || typeof ResizeObserver === "undefined") return;
 let w = el.clientWidth;
 const ro = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; autoResizeTextarea(); } });
 ro.observe(el);
 return () => ro.disconnect();
 }, [autoResizeTextarea, activeTab, activeThreadId]);

 const handleActivityUpdate = useCallback((text: string, status: "done" | "processing" | "pending", highlight?: boolean) => {
 const now = new Date();
 const timestamp = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
 
 setActivityEntries(prev => {
 // If status is "done", find and update existing entry with same text
 if (status === "done") {
 const existingIdx = prev.findIndex(e => e.text === text && e.status === "processing");
 if (existingIdx !== -1) {
 const updated = [...prev];
 updated[existingIdx] = {...updated[existingIdx], status: "done", timestamp };
 return updated;
 }
 }
 // If status is "processing", check if already exists as processing
 if (status === "processing") {
 const exists = prev.find(e => e.text === text && e.status === "processing");
 if (exists) return prev;
 }
 activityIdCounter.current += 1;
 return [...prev, { id: `act-${activityIdCounter.current}`, text, timestamp, status, highlight }];
 });
 
 setIsActivityProcessing(status === "processing");
 }, []);

 const handleInitialAiChip = (prompt: string) => {
 if (stopSendForXero()) return;
 const label = prompt.replace(/^\//, "");
 setAiConversation(prev => [...prev, { role: "user", text: label }]);
 setAiConversationTyping(true);
 const workpaperTitle = initialAiMessage?.match(/"([^"]+)"/)?.[1] ?? "this workpaper";
 const l = label.toLowerCase();
 let response = "";
 let followUpChips: string[] = [];
 if (l.includes("explain")) {
 response = `The ${workpaperTitle} workpaper documents your engagement's acceptance and continuance assessment.\n\nKey requirements:\n• Confirm the applicable reporting framework (ASPE or IFRS)\n• Document management's acknowledgement of their responsibilities\n• Record any scope limitations or changes from prior year\n• Confirm auditor independence and ethical requirements\n\nWould you like me to walk through each field step by step?`;
 followUpChips = ["/Walk me through each field", "/What framework applies?", "/Show me an example"];
 } else if (l.includes("auto-fill") || l.includes("fill")) {
 response = `Starting auto-fill for ${workpaperTitle}. Analyzing your Xero connection and prior responses now...\n\nFields requiring judgment will be flagged for your review - everything else will be pre-populated.`;
 followUpChips = [];
 window.setTimeout(() => { onAutoFillFromThread?.(); }, 1500);
 } else if (l.includes("review")) {
 response = `I've scanned your current responses in ${workpaperTitle}:\n\n• Engagement risk assessment: answered\n• Independence evaluation: incomplete (2 fields missing)\n• Prior period comparison: not started\n\n2 sections need attention before this can be signed off. Want me to jump to the first incomplete field?`;
 followUpChips = ["/Jump to first issue", "/Show all incomplete fields", "/Dismiss warnings"];
 } else if (l.includes("risk")) {
 response = `Key risks identified for this section:\n\n• Revenue recognition: first-year audit with no prior comparatives; requires additional procedures\n• Related parties: shareholder agreements reference intercompany transactions not yet documented\n• Going concern: stable operations, no immediate indicators; standard procedures apply\n\nThese are reflected in workpaper 530 (Pervasive Risks). Want to open it?`;
 followUpChips = ["/Open workpaper 530", "/How do I address these?", "/Add to risk register"];
 } else if (l.includes("walk me through")) {
 response = `Sure! Let's go field by field.\n\n1. Reporting Framework: select ASPE or IFRS based on the entity type. For private companies this is almost always ASPE.\n\n2. Management Responsibilities: confirm management has acknowledged their role in preparing the financial statements.\n\n3. Independence: document your independence declaration and any threats identified.\n\nReady to move to the next group of fields?`;
 followUpChips = ["/Next group of fields", "/Flag a concern", "/Mark section complete"];
 } else if (l.includes("yes, start") || l.includes("start auto")) {
 response = `Starting now. I'll fill in all eligible fields and flag anything that needs your review.`;
 followUpChips = [];
 window.setTimeout(() => { onAutoFillFromThread?.(); }, 1500);
 } else if (l.includes("jump to first")) {
 response = `The first incomplete section is Independence Evaluation - question 3.2:\n\n"Describe any threats to independence identified and the safeguards applied."\n\nThis field is required before sign-off. Would you like me to suggest standard language based on the engagement profile?`;
 followUpChips = ["/Suggest standard language", "/Mark as N/A", "/Assign to team member"];
 } else if (l.includes("open workpaper 530")) {
 response = `Opening Pervasive Risks (530)...\n\nThis workpaper already has 3 identified risks from your risk assessment. You can link the risks flagged here directly to procedures in the Risk Response section.\n\nWant me to link them automatically?`;
 followUpChips = ["/Yes, link automatically", "/Show me the risks", "/Add a new risk"];
 } else {
 response = `I'm looking into that for the ${workpaperTitle} workpaper. What else would you like to know?`;
 followUpChips = ["/Explain requirements", "/Auto-fill this section", "/What are the risks?"];
 }
 window.setTimeout(() => {
 setAiConversationTyping(false);
 setAiConversation(prev => [...prev, { role: "luka", text: response, chips: followUpChips }]);
 }, 1400);
 };

 const handlePromptSelect = (item: PromptItem) => {
 if (item.kind === "saved") {
 setShowPromptWindow(false);
 setInputValue(item.label);
 requestAnimationFrame(() => inputRef.current?.focus());
 return;
 }
 // These start right away; the others only fill the message box
 if ((item.kind === "form" || item.label === "Account Reconciliation" || item.label === "Tax Payable") && stopSendForXero()) return;
 if (item.kind === "form") {
 setShowPromptWindow(false);
 setInputValue("");
 setActiveFlow("form-command");
 setActiveFormCommand({ code: item.code, label: item.label, formKey: item.formKey, section: item.section });
 setIsFullscreen(true);
 setThreadsSidebarCollapsed(true);
 setActivityEntries([]);
 const connected = connectors.filter(c => c.connected);
 setFormCommandPhase(connected.length > 0 ? "analyzing" : "idle");
 if (connected.length > 0) {
 window.setTimeout(() => setFormCommandPhase("done"), 2500);
 }
 return;
 }
 if (item.label === "Account Reconciliation") {
 setShowPromptWindow(false);
 setInputValue("");
 setActiveFlow("account-reconciliation");
 setIsFullscreen(true);
 setThreadsSidebarCollapsed(true);
 setActivityEntries([]);
 setActivityMinimized(true);
 return;
 }
 if (item.label === "Tax Payable") {
 setShowPromptWindow(false);
 setInputValue("");
 setActiveFlow("tax-payable");
 setIsFullscreen(true);
 setThreadsSidebarCollapsed(true);
 setActivityEntries([]);
 setActivityMinimized(false);
 return;
 }
 setInputValue(inputValue.replace(/\/$/, "") + "/" + item.label + " ");
 setShowPromptWindow(false);
 inputRef.current?.focus();
 };

 const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
 if (!showPromptWindow) {
 // Settings › Message box: Enter sends, or Cmd/Ctrl+Enter sends (then Enter adds a line)
 const modSend = !LUKA_EXTRAS && getLukaPrefs().sendKey === "mod-enter";
 if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (!modSend || e.metaKey || e.ctrlKey)) {
 e.preventDefault();
 sendDemo();
 }
 return;
 }
 if (e.key === "ArrowDown") {
 e.preventDefault();
 setSelectedPromptIndex((prev) => Math.min(prev + 1, allPromptItems.length - 1));
 } else if (e.key === "ArrowUp") {
 e.preventDefault();
 setSelectedPromptIndex((prev) => Math.max(prev - 1, 0));
 } else if (e.key === "Enter") {
 e.preventDefault();
 const item = allPromptItems[selectedPromptIndex];
 if (item) handlePromptSelect(item);
 } else if (e.key === "Escape") {
 e.preventDefault();
 setShowPromptWindow(false);
 }
 };
 const handleEnhancePrompt = useCallback(async () => {
 if (!inputValue.trim() || isEnhancing) return;
 const source = inputValue.trim();
 setOriginalPrompt(source);
 setIsEnhancing(true);
 await new Promise((r) => setTimeout(r, 1200));
 const enhanced = `Analyze and provide a detailed breakdown of ${source}, including key insights, trends, and actionable recommendations based on the current financial data.`;
 setEnhancedPrompt(enhanced);
 setEnhanceCount(prev => prev + 1);
 setIsEnhancing(false);
 }, [inputValue, isEnhancing]);

 const handleReplaceWithEnhanced = useCallback(() => {
 if (!enhancedPrompt) return;
 setInputValue(enhancedPrompt);
 setEnhancedPrompt(null);
 setOriginalPrompt(null);
 setEnhanceCount(0);
 inputRef.current?.focus();
 }, [enhancedPrompt]);

 const handleDismissEnhanced = useCallback(() => {
 setEnhancedPrompt(null);
 setOriginalPrompt(null);
 setEnhanceCount(0);
 }, []);

 /* Pop out: the same page in a new tab, Luka expanded, with this panel's state.
 If the browser blocks the tab, expand in place instead. */
 const pruneOldPopouts = () => {
 try {
 for (const k of Object.keys(localStorage)) {
 if (!k.startsWith(LUKA_POPOUT_KEY)) continue;
 const ts = Number(JSON.parse(localStorage.getItem(k) || "{}").ts) || 0;
 if (Date.now() - ts > 60_000) localStorage.removeItem(k);
 }
 } catch { /* ignore */ }
 };

 const handleOpenNewWindow = useCallback(() => {
 pruneOldPopouts();
 const expandInPlace = () => { setIsMinimized(false); setIsFullscreen(true); };
 const id = Math.random().toString(36).slice(2, 10);
 const snapshot = {
 ts: Date.now(),
 activeTab,
 aiConversation,
 inputValue,
 threadSearch,
 threadsSidebarCollapsed,
 pinnedThreads,
 recentThreads,
 selectedEngagement,
 activeThreadId,
 activeFlow: activeFlow === "account-reconciliation" || activeFlow === "tax-payable" ? activeFlow : null,
 filePreview: previewView !== "chat" ? filePreview : null,
 previewView,
 };
 try {
 localStorage.setItem(LUKA_POPOUT_KEY + id, JSON.stringify(snapshot));
 } catch {
 expandInPlace();
 return;
 }
 // The Luka-only page (no platform top bar or left menu), under the app's base path
 const url = new URL(`${import.meta.env.BASE_URL.replace(/\/?$/, "/")}${LUKA_POPOUT_PATH}`, window.location.origin);
 url.searchParams.set(LUKA_POPOUT_PARAM, id);
 // A separate browser window (not a tab), sized to most of the screen
 const pw = Math.min(1440, Math.round(window.screen.availWidth * 0.85));
 const ph = Math.round(window.screen.availHeight * 0.9);
 const px = Math.round((window.screen.availWidth - pw) / 2);
 const py = Math.round((window.screen.availHeight - ph) / 2);
 const tab = window.open(url.toString(), "_blank", `popup=yes,width=${pw},height=${ph},left=${px},top=${py}`);
 if (!tab) {
 // Blocked (or opened by the host in this same tab): expand here. The snapshot is
 // kept briefly so a same-tab load can still restore it; stale ones are pruned.
 expandInPlace();
 return;
 }
 try { tab.opener = null; } catch { /* ignore */ }
 onOpenChange(false);
 }, [activeTab, aiConversation, inputValue, threadSearch, threadsSidebarCollapsed, pinnedThreads, recentThreads, selectedEngagement, activeThreadId, activeFlow, onOpenChange, filePreview, previewView]);

 // In a popped-out tab: restore the snapshot once, then drop it from storage and the URL
 useEffect(() => {
 if (!open) return;
 const url = new URL(window.location.href);
 const id = url.searchParams.get(LUKA_POPOUT_PARAM);
 if (!id) return;
 pruneOldPopouts();
 url.searchParams.delete(LUKA_POPOUT_PARAM);
 window.history.replaceState(window.history.state, "", url.toString());
 let raw: string | null = null;
 try {
 raw = localStorage.getItem(LUKA_POPOUT_KEY + id);
 localStorage.removeItem(LUKA_POPOUT_KEY + id);
 } catch { /* ignore */ }
 setIsFullscreen(true);
 if (!raw) return;
 try {
 const snap = JSON.parse(raw);
 const revive = (list: { id?: string; name: string; eng?: string; status?: ThreadStatus; createdAt: string; lastActivityAt?: string }[]) =>
 list.map((t, i) => ({ ...t, id: t.id ?? `t${i}`, eng: t.eng ?? "", createdAt: new Date(t.createdAt), lastActivityAt: new Date(t.lastActivityAt ?? t.createdAt) }));
 if (snap.activeTab) setActiveTab(snap.activeTab);
 if (Array.isArray(snap.aiConversation)) setAiConversation(snap.aiConversation);
 if (typeof snap.inputValue === "string") setInputValue(snap.inputValue);
 if (typeof snap.threadSearch === "string") setThreadSearch(snap.threadSearch);
 setThreadsSidebarCollapsed(!!snap.threadsSidebarCollapsed);
 if (Array.isArray(snap.pinnedThreads)) setPinnedThreads(revive(snap.pinnedThreads));
 if (Array.isArray(snap.recentThreads)) setRecentThreads(revive(snap.recentThreads));
 if (snap.selectedEngagement) setSelectedEngagement(snap.selectedEngagement);
 if (snap.activeThreadId) setActiveThreadId(snap.activeThreadId);
 if (snap.activeFlow) setActiveFlow(snap.activeFlow);
 // The document panel reopens in the same state (open, collapsed or expanded)
 if (snap.filePreview && ["split", "focus", "tab"].includes(snap.previewView)) {
 setFilePreview(snap.filePreview);
 setPreviewView(snap.previewView);
 if (snap.previewView !== "tab") setThreadsSidebarCollapsed(true);
 }
 } catch { /* ignore a bad snapshot */ }
 }, [open]);

 /* ─── Window geometry: default 55% of the screen; expanded fills the area below the
    platform top bar and right of its left menu (measured live, so it never covers them) ─── */
 const standalone = useMemo(() => isLukaStandalone(), []);
 // Settings › Usage › Manage billing (super admin): close Luka and go to the platform's Luka billing page.
 // Popped out, the billing page opens in the main Countable window and this one closes.
 const navigate = useNavigate();
 const handleManageBilling = () => {
 setSettingsOpen(false);
 if (standalone && window.opener && !window.opener.closed) {
 window.opener.location.assign(`${import.meta.env.BASE_URL.replace(/\/$/, "")}${LUKA_BILLING_ROUTE}`);
 window.opener.focus();
 window.close();
 return;
 }
 onOpenChange(false);
 navigate(LUKA_BILLING_ROUTE);
 };
 // Frame: docked flush to the right edge, under the platform top bar (no margins around it)
 const LUKA_GAP = standalone || !LUKA_EXTRAS ? 0 : 16;
 const [chrome, setChrome] = useState(() => ({ top: 54, left: 56, vw: typeof window !== "undefined" ? window.innerWidth : 1440 }));
 useEffect(() => {
 if (!open) return;
 const measure = () => {
 const content = document.querySelector(".layout-content");
 const header = document.querySelector(".header-wrapper");
 const cr = content?.getBoundingClientRect();
 const hr = header?.getBoundingClientRect();
 setChrome({ top: hr ? Math.round(hr.bottom) : 0, left: cr ? Math.round(cr.left) : 0, vw: window.innerWidth });
 };
 measure();
 window.addEventListener("resize", measure);
 const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
 const content = document.querySelector(".layout-content");
 if (ro && content) ro.observe(content);
 return () => { window.removeEventListener("resize", measure); ro?.disconnect(); };
 }, [open]);
 // Default: 55% of the screen, but never under 720px (thread list ~292px + the chat column's 420px floor),
 // and never wider than the space right of the platform left menu
 const LUKA_MIN_W = 720;
 const lukaAvail = chrome.vw - chrome.left - LUKA_GAP * 2;
 // Frame: 50% of the platform width (floor 640px so the thread list and chat both fit on small screens)
 const LUKA_DOCK_MIN_W = 640;
 const lukaWidth = standalone ? chrome.vw : isFullscreen ? lukaAvail
 : !LUKA_EXTRAS ? Math.min(lukaAvail, Math.max(LUKA_DOCK_MIN_W, Math.round(chrome.vw * 0.5)))
 : Math.min(lukaAvail, Math.max(LUKA_MIN_W, Math.round(chrome.vw * 0.55)));
 const crumbNarrow = lukaWidth < 720;

 /* ─── Reopen in the last state and thread (kept across closes, pages and reloads) ─── */
 const LUKA_LAST_KEY = "luka-last-v1";
 const isPopoutWindow = useRef(typeof window !== "undefined" && new URL(window.location.href).searchParams.has(LUKA_POPOUT_PARAM));
 const lastRestored = useRef(false);
 useEffect(() => {
 if (lastRestored.current) return;
 lastRestored.current = true;
 if (isPopoutWindow.current) return;
 try {
 const last = JSON.parse(localStorage.getItem(LUKA_LAST_KEY) || "null");
 if (!last) {
 // Nothing remembered yet: open in the Settings defaults
 const prefs = getLukaPrefs();
 setActiveTab(prefs.mode);
 setIsFullscreen(prefs.size === "full");
 return;
 }
 // Size and mode are not restored: a remembered "expanded" reopened Luka full screen. Only the thread comes back.
 if (typeof last.threadId === "string" && [...pinnedThreads, ...recentThreads].some((t) => t.id === last.threadId)) setActiveThreadId(last.threadId);
 } catch { /* demo storage only */ }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 useEffect(() => {
 if (!lastRestored.current || isPopoutWindow.current) return;
 try { localStorage.setItem(LUKA_LAST_KEY, JSON.stringify({ threadId: activeThreadId })); } catch { /* ignore */ }
 }, [activeThreadId]);

 // Changing default size or mode in Settings takes effect the next time Luka opens
 const prefsPending = useRef(false);
 useEffect(() => subscribeLukaPrefs(() => { prefsPending.current = true; }), []);
 useEffect(() => {
 if (!open || !prefsPending.current || standalone) return;
 prefsPending.current = false;
 const prefs = getLukaPrefs();
 threadsFullscreenRef.current = prefs.size === "full";
 setActiveTab(prefs.mode);
 setIsFullscreen(prefs.mode === "workspace" || prefs.size === "full");
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [open]);

 const handleFullscreen = useCallback(() => {
 setIsFullscreen((prev) => !prev);
 }, []);

 const handleMinimize = useCallback(() => {
 setIsMinimized((prev) => !prev);
 }, []);
 /* Frame: Expand/Restore. Click toggles as before; hovering 300ms (or ↓ with focus) opens a small menu:
 Expand/Restore ⇧⌘\, then Open in new window. It stays open while the pointer is on the icon or the menu
 and closes 200ms after it leaves both. ⇧⌘\ / Shift+Ctrl+\ toggles Expand/Restore anywhere in Luka. */
 const [expandMenuOpen, setExpandMenuOpen] = useState(false);
 const expandHoverOpened = useRef(false);
 const expandTimer = useRef<number | null>(null);
 // After a click the icon can move under the pointer (Luka resizes): no hover-open until the pointer leaves it
 const expandHoverMuted = useRef(false);
 const clearExpandTimer = () => { if (expandTimer.current) { window.clearTimeout(expandTimer.current); expandTimer.current = null; } };
 const expandHoverIn = () => {
 clearExpandTimer();
 if (expandMenuOpen || expandHoverMuted.current) return;
 expandTimer.current = window.setTimeout(() => {
 expandHoverOpened.current = true;
 // Opened by hover: hand focus back to where it was (typing in the composer isn't interrupted)
 const prev = document.activeElement as HTMLElement | null;
 setExpandMenuOpen(true);
 window.requestAnimationFrame(() => window.requestAnimationFrame(() => { if (prev && prev !== document.body && prev.isConnected) prev.focus({ preventScroll: true }); }));
 }, 300);
 };
 const expandHoverOut = () => {
 clearExpandTimer();
 expandTimer.current = window.setTimeout(() => setExpandMenuOpen(false), expandMenuOpen ? 200 : 0);
 };
 useEffect(() => () => clearExpandTimer(), []);
 // Dismissed tile stays hidden until the header Luka button restores the panel
 const [tileDismissed, setTileDismissed] = useState(false);

 const isWorkspace = activeTab === "workspace";
 const isPostAutomation = false;

 /* ─── Active thread name + status (minimized tile, header badge) ─── */
 const lastLukaMsg = aiConversation.length ? aiConversation[aiConversation.length - 1] : undefined;
 const demoWorking = !!(activeThreadId && demoRuns[activeThreadId]);
 const demoReady = !!(activeThreadId && !demoWorking && convos[activeThreadId]?.length);
 const lukaStatus: LukaStatus =
 demoWorking || aiConversationTyping || analysisPhase === "analyzing" || (pap501Mode && pap501Phase === "analyzing")
 ? "working"
 : (pap501Mode && (pap501Phase === "source-select" || pap501Phase === "upload")) ||
 (lastLukaMsg?.role === "luka" && !!lastLukaMsg.chips?.length)
 ? "needs-input"
 : demoReady || analysisPhase === "ready" || (pap501Mode && pap501Phase === "artifact") || lastLukaMsg?.role === "luka" ||
 summaryMode || !!allTemplateSummary || engagementOverviewMode || !!activeFlow
 ? "ready"
 : "idle";
 const flowNames: Record<string, string> = {
 "account-reconciliation": "Account Reconciliation",
 "tax-payable": "Tax Payable",
 "pbc-request": "PBC Request",
 };
 const activeThreadName =
 (activeFlow === "form-command" && activeFormCommand?.label) ||
 (activeFlow && flowNames[activeFlow]) ||
 (pap501Mode && "PAP 501 worksheet") ||
 ((autoFillMode || summaryMode) && (checklistLabel || "Checklist auto-fill")) ||
 (allTemplateSummary && "Template summary") ||
 (engagementOverviewMode && (engagementLabel || "Engagement overview")) ||
 aiConversation.find((m) => m.role === "user")?.text ||
 (aiConversation.length ? "Luka chat" : "New thread");

 /* ─── Open thread (header row under the toolbar) ─── */
 const [editingThreadTitle, setEditingThreadTitle] = useState(false);
 const [threadTitleDraft, setThreadTitleDraft] = useState("");
 const railThread = activeThreadId
 ? pinnedThreads.find((t) => t.id === activeThreadId) ?? recentThreads.find((t) => t.id === activeThreadId) ?? null
 : null;
 // Views that take the place of the message list
 const threadHasOwnView = !!(activeFlow || allTemplateSummary || (summaryMode && fillSummary) || engagementOverviewMode || pap501Mode || autoFillMode || initialAiMessage);
 const hasLiveThread = !!activeFlow || aiConversation.length > 0;
 const openThreadInfo = railThread
 ? { name: railThread.name, lastActivityAt: railThread.lastActivityAt }
 : hasLiveThread
 ? { name: liveThreadName ?? activeThreadName, lastActivityAt: liveActivityAt }
 : null;
 const tileThreads = [...pinnedThreads, ...recentThreads].sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime());
 const tileWorking = tileThreads.filter((t) => t.status === "working");
 const tileAttention = tileThreads.filter((t) => t.status === "ready" || t.status === "needs-input");

 // A live flow/chat counts as activity; a new flow starts with its own name
 useEffect(() => { setLiveActivityAt(new Date()); }, [activeFlow, aiConversation.length]);
 useEffect(() => { setLiveThreadName(null); }, [activeFlow]);
 // Drop a selection whose thread was deleted
 useEffect(() => { if (activeThreadId && !railThread) setActiveThreadId(null); }, [activeThreadId, railThread]);
 useEffect(() => { setEditingThreadTitle(false); }, [activeThreadId, activeFlow]);

 const renameThread = (id: string, name: string) => {
 const rename = (list: ThreadItem[]) => list.map((t) => (t.id === id ? { ...t, name } : t));
 setPinnedThreads(rename);
 setRecentThreads(rename);
 };
 // Delete from the left panel: a confirm dialog inside Luka; Delete removes it from Pinned and Recents,
 // and if it was open, Luka starts a new empty thread
 const [delTarget, setDelTarget] = useState<{ id: string; name: string } | null>(null);
 const delRowRef = useRef<HTMLElement | null>(null);
 const askDeleteThread = (t: ThreadItem, row: HTMLElement | null) => { delRowRef.current = row; setDelTarget({ id: t.id, name: t.name }); };
 const deleteThread = (id: string) => {
 if (activeThreadIdRef.current === id) handleNewThreadRef.current();
 const drop = (list: ThreadItem[]) => list.filter((t) => t.id !== id);
 setPinnedThreads(drop);
 setRecentThreads(drop);
 setDelTarget(null);
 toast("Thread deleted", { duration: 2000 });
 };
 const activeThreadIdRef = useRef(activeThreadId);
 const handleNewThreadRef = useRef<() => void>(() => {});
 activeThreadIdRef.current = activeThreadId;
 const demoMsgs: DemoMsg[] = railThread ? convos[railThread.id] ?? seedConvo(railThread) : [];
 // Files attached to this thread's replies (unique by name, in thread order)
 const threadFiles: DemoFile[] = [];
 const tbResolved = TB_QUESTIONS.every((q) => tbAnswers[q.acct]);
 for (const m of demoMsgs) {
 if (m.role === "tbmap" && tbResolved && !threadFiles.some((f) => f.name === TB_FILE.name)) threadFiles.push(TB_FILE);
 if (m.role === "luka" && m.reply.file && !threadFiles.some((f) => f.name === m.reply.file!.name)) threadFiles.push(m.reply.file);
 }
 // Steps tick through once, the first time the thread is opened
 useEffect(() => {
 if (activeThreadId !== TB_THREAD_ID || tbStep >= TB_STEPS.length) return;
 const t = window.setTimeout(() => setTbStep((n) => n + 1), 1100);
 return () => window.clearTimeout(t);
 }, [activeThreadId, tbStep]);
 const answerTb = (acct: string, choice: string) => {
 const label = choice.trim();
 if (!label || stopSendForXero()) return;
 setTbOther(null);
 setTbAnswers((prev) => {
 const next = { ...prev, [acct]: label };
 if (TB_QUESTIONS.every((q) => next[q.acct])) setThreadFields(TB_THREAD_ID, { status: undefined, lastActivityAt: new Date() });
 return next;
 });
 };
 const reopenFile = (file: DemoFile) => openFilePreview(file, lastViewedFile?.name === file.name ? lastViewedFile.version : 0);

 /* ─── Usage (rail footer) and thread Details sheet: demo data ─── */
 const [usageOpen, setUsageOpen] = useState(false);
 // Settings sits over the chat below Luka's header; a file preview closes first so the header row is whole
 const [settingsFocus, setSettingsFocus] = useState<{ tab: "usage"; section?: string; key: number } | null>(null);
 const settingsOpenerRef = useRef<HTMLElement | null>(null);
 const openSettings = (focus?: { tab: "usage"; section?: string }, opener?: HTMLElement | null) => {
 // Frame: Settings is a modal over the whole platform, so Luka stays exactly as it was underneath
 if (LUKA_EXTRAS) {
 if (previewActive) closeFilePreview();
 if (detailsOpen) closeDetails();
 }
 settingsOpenerRef.current = opener ?? (document.activeElement as HTMLElement | null);
 // Frame: Settings opens over Luka at whatever size it is (50%, full or popped out); Luka never resizes
 setSettingsFocus(focus ? { ...focus, key: Date.now() } : null);
 setSettingsOpen(true);
 };
 const [detailsOpen, setDetailsOpen] = useState(false);
 const chatColRef = useRef<HTMLDivElement>(null);
 const detailsEngId = railThread?.eng || selectedEngagement?.id || null;
 const detailsEng = detailsEngId ? ENGAGEMENTS.find((e) => e.id === detailsEngId) : undefined;
 const liveCredits = Math.max(1, aiConversation.filter((m) => m.role === "user").length * 2);
 const thisThreadCredits = railThread ? threadCredits(railThread.id) : hasLiveThread ? liveCredits : null;
 const thisEngCredits = detailsEngId
   ? 8 + [...pinnedThreads, ...recentThreads].filter((t) => t.eng === detailsEngId).reduce((a, t) => a + threadCredits(t.id), 0)
   : null;
 const usagePct = Math.round((USED_CREDITS / MONTHLY_CREDITS) * 100);
 const meterPct = (n: number) => `${Math.min(100, Math.max(n > 0 ? 1.5 : 0, (n / MONTHLY_CREDITS) * 100))}%`;
 const usageRows: { label: string; credits: number | null; empty: string }[] = [
   { label: "This thread", credits: thisThreadCredits, empty: "No thread open" },
   { label: "This engagement", credits: thisEngCredits, empty: "No engagement selected" },
   { label: "All Luka", credits: USED_CREDITS, empty: "" },
 ];
 const renderUsagePopover = (trigger: React.ReactNode) => (
   <PopoverPrimitive.Root open={usageOpen} onOpenChange={setUsageOpen}>
     <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
       <LukaPopoverContent side="top" align="start" alignOffset={-8} sideOffset={8} className="la-usage-pop" aria-label="Credit usage">
         <div className="la-usage-pop-head">
           <span className="la-usage-pop-title">Firm credits</span>
           <span className="la-usage-pop-sub">{USED_CREDITS.toLocaleString("en-US")} of {MONTHLY_CREDITS.toLocaleString("en-US")} used, resets {CREDITS_RESET}</span>
         </div>
         {usageRows.map((r) => (
           <div key={r.label} className="la-usage-pop-row">
             <div className="la-usage-pop-line">
               <span>{r.label}</span>
               <span className={cn("la-usage-pop-num", r.credits === null && "is-empty")}>{r.credits === null ? r.empty : fmtCredits(r.credits)}</span>
             </div>
             <span className="la-meter" aria-hidden="true"><span style={{ width: r.credits === null ? "0%" : meterPct(r.credits) }} /></span>
           </div>
         ))}
         <div className="la-usage-pop-foot">
           <button type="button" className="la-usage-pop-link" onClick={() => { setUsageOpen(false); openSettings({ tab: "usage", section: "Limits" }); }}>
             View details
           </button>
         </div>
       </LukaPopoverContent>
   </PopoverPrimitive.Root>
 );
 useEffect(() => {
   if (!detailsOpen) return;
   const onKey = (e: KeyboardEvent) => {
     if (e.key !== "Escape" || e.defaultPrevented) return;
     if (document.querySelector('[role="menu"][data-state="open"], [role="dialog"][data-state="open"]')) return;
     e.preventDefault();
     closeDetailsRef.current();
   };
   // Capture, so Esc closes Details before it steps the preview back
   window.addEventListener("keydown", onKey, true);
   return () => window.removeEventListener("keydown", onKey, true);
 }, [detailsOpen]);
 useEffect(() => { if (!openThreadInfo && detailsOpen) closeDetailsRef.current(); }, [!!openThreadInfo]);
 const setThreadFields = (id: string, patch: Partial<ThreadItem>) => {
 const apply = (list: ThreadItem[]) => list.map((t) => (t.id === id ? { ...t, ...patch } : t));
 setPinnedThreads(apply);
 setRecentThreads(apply);
 };
 const endRun = (id: string) => {
 window.clearTimeout(demoTimers.current[id]);
 delete demoTimers.current[id];
 setDemoRuns((r) => { const next = { ...r }; delete next[id]; return next; });
 };
 // The open thread's engagement, or the selected one for a new thread. The draft stays in the message box
 const stopSendForXero = () =>  {
 if (xeroGate) return true;
 return stopForXero(railThread ? { id: railThread.eng, client: clientOfEng(railThread.eng) } : selectedEngagement, { onApproved: () => focusSoon(() => inputRef.current) });
 };
 const sendDemo = () => {
 const text = inputValue.trim();
 if (!text) return;
 const refs = composerRefs;
 if (initialAiMessage) { if (stopSendForXero()) return; setInputValue(""); handleInitialAiChip(text); return; }
 if (activeThreadId && demoRuns[activeThreadId]) return;
 if (stopSendForXero()) return;
 const now = new Date();
 let id: string;
 let eng: string;
 let base: DemoMsg[];
 if (railThread) {
 id = railThread.id;
 eng = railThread.eng;
 base = demoMsgs;
 setThreadFields(id, { status: "working", lastActivityAt: now });
 } else {
 id = `n${now.getTime()}`;
 eng = selectedEngagement?.id ?? "";
 base = [];
 glideOnSend.current = isStart;
 const name = text.length > 48 ? `${text.slice(0, 47).trimEnd()}…` : text;
 setRecentThreads((prev) => [{ id, name, eng, status: "working", createdAt: now, lastActivityAt: now }, ...prev]);
 setActiveThreadId(id);
 }
 setInputValue("");
 setComposerRefs([]);
 startDemoRun(id, eng, base, text, refs);
 };
 // Adds the prompt to the thread and runs Luka's demo reply (also used by Edit: base = the messages before it)
 const startDemoRun = (id: string, eng: string, base: DemoMsg[], text: string, refs: string[]) => {
 setActiveFlow(null);
 setActiveFormCommand(null);
 setShowPromptWindow(false);
 setConvos((c) => ({ ...c, [id]: [...base, { role: "user", text, at: Date.now(), ...(refs.length ? { refs } : {}) }] }));
 const started = Date.now();
 setDemoNow(started);
 setDemoRuns((r) => ({ ...r, [id]: started }));
 demoTimers.current[id] = window.setTimeout(() => {
 setConvos((c) => ({ ...c, [id]: [...(c[id] ?? []), { role: "luka", reply: demoReplyFor(text, eng), workedFor: 3 }] }));
 endRun(id);
 // A reply that lands while you're elsewhere shows as "ready" in the list
 setThreadFields(id, { status: activeThreadIdRef.current === id ? undefined : "ready", lastActivityAt: new Date() });
 }, 3000);
 };
 const resendEdited = (i: number, text: string) => {
 if (!railThread || demoRuns[railThread.id] || stopSendForXero()) return;
 const m = demoMsgs[i];
 const refs = m && m.role === "user" ? m.refs ?? [] : [];
 setEditingPrompt(null);
 setThreadFields(railThread.id, { status: "working", lastActivityAt: new Date() });
 startDemoRun(railThread.id, railThread.eng, demoMsgs.slice(0, i), text, refs);
 };
 const stopDemo = () => {
 const id = activeThreadId;
 if (!id || !demoRuns[id]) return;
 const after = Math.max(1, Math.round((Date.now() - demoRuns[id]) / 1000));
 const ran = Math.min(4, Math.floor(((Date.now() - demoRuns[id]) / 3000) * 5));
 endRun(id);
 setConvos((c) => ({ ...c, [id]: [...(c[id] ?? []), { role: "stopped", after, ran }] }));
 setThreadFields(id, { status: undefined, lastActivityAt: new Date() });
 requestAnimationFrame(() => inputRef.current?.focus());
 };
 // Tick the "Working… Ns" timer
 const anyRun = Object.keys(demoRuns).length > 0;
 useEffect(() => {
 if (!anyRun) return;
 const t = window.setInterval(() => setDemoNow(Date.now()), 250);
 return () => window.clearInterval(t);
 }, [anyRun]);
 useEffect(() => () => { Object.values(demoTimers.current).forEach((t) => window.clearTimeout(t)); }, []);
 const activeRunStart = activeThreadId ? demoRuns[activeThreadId] : undefined;
 const demoElapsed = activeRunStart ? Math.max(0, Math.floor((demoNow - activeRunStart) / 1000)) : 0;
 // The user's message a run answers: the nearest one before index i in the open thread
 const promptBefore = (i: number) => {
 for (let j = Math.min(i, demoMsgs.length) - 1; j >= 0; j--) { const m = demoMsgs[j]; if (m.role === "user") return m.text; }
 return "";
 };

 /* One side panel at a time: the preview and Details share the slot beside the chat.
    Swapping keeps the window size; the chat edge slides (200ms) while the content changes. */
 // Focus moves to the panel region (screen readers hear "Document: name"); no tooltip pops on open
 const focusPanel = () => window.setTimeout(() => filePaneRef.current?.focus({ preventScroll: true }), 220);
 const openFilePreview = (file: DemoFile, version = 0) => {
 if (previewCloseTimer.current) { clearTimeout(previewCloseTimer.current); previewCloseTimer.current = null; }
 const opener = document.activeElement as HTMLElement | null;
 if (opener?.closest?.(".la-file-card")) previewOpener.current = opener;
 setFilePreview({ ...file, version });
 if (!LUKA_EXTRAS) {
 // Frame: the panel opens inside Luka's current size; maximizing stays Luka's own control
 if (preDocRailCollapsed.current === null) { preDocRailCollapsed.current = threadsSidebarCollapsed; setThreadsSidebarCollapsed(true); }
 if (previewView === "chat") setSplitChatPct(defaultSplitPct()); // a fresh open uses Settings › Right panel › Default width
 if (previewView === "tab") setPreviewView("split");
 focusPanel();
 } else {
 if (prePreviewFullscreen.current === null) prePreviewFullscreen.current = isFullscreen;
 setIsFullscreen(true);
 }
 if (previewView !== "chat") return;
 // Mount at the current chat width first, then animate to the split (and fold Details) next frame
 requestAnimationFrame(() => requestAnimationFrame(() => {
 setPreviewView((v) => (v === "chat" ? "split" : v));
 setDetailsOpen(false);
 }));
 };
 const openDetails = () => {
 // LUKA_EXTRAS widens Luka for Details; the frame opens it inside Luka's current size, like the document panel
 if (LUKA_EXTRAS) {
 if (prePreviewFullscreen.current === null) prePreviewFullscreen.current = isFullscreen;
 setIsFullscreen(true);
 } else if (preDocRailCollapsed.current === null) {
 // Like the document panel: the rail folds to its strip while the panel is open, so the chat keeps its room
 preDocRailCollapsed.current = threadsSidebarCollapsed;
 setThreadsSidebarCollapsed(true);
 }
 if (filePreview) {
 setPreviewView("chat");
 if (previewCloseTimer.current) clearTimeout(previewCloseTimer.current);
 previewCloseTimer.current = setTimeout(() => { previewCloseTimer.current = null; setFilePreview(null); }, 220);
 }
 setDetailsOpen(true);
 };
 const closeDetails = () => {
 setDetailsOpen(false);
 if (!LUKA_EXTRAS && !filePreview && preDocRailCollapsed.current !== null) { setThreadsSidebarCollapsed(preDocRailCollapsed.current); preDocRailCollapsed.current = null; }
 if (prePreviewFullscreen.current !== null) setIsFullscreen(prePreviewFullscreen.current);
 prePreviewFullscreen.current = null;
 };
 const closeDetailsRef = useRef(closeDetails);
 closeDetailsRef.current = closeDetails;
 // Back to chat only: the pane animates shut (200ms), then unmounts
 const closeFilePreview = () => {
 setPreviewView("chat");
 if (prePreviewFullscreen.current !== null) setIsFullscreen(prePreviewFullscreen.current);
 prePreviewFullscreen.current = null;
 if (preDocRailCollapsed.current !== null) { setThreadsSidebarCollapsed(preDocRailCollapsed.current); preDocRailCollapsed.current = null; }
 // Focus goes back to the file card that opened the document
 const opener = previewOpener.current;
 previewOpener.current = null;
 window.setTimeout(() => { if (opener?.isConnected) opener.focus(); }, 0);
 if (previewCloseTimer.current) clearTimeout(previewCloseTimer.current);
 previewCloseTimer.current = setTimeout(() => { previewCloseTimer.current = null; setFilePreview(null); }, 220);
 };
 const closeFilePreviewRef = useRef(closeFilePreview);
 closeFilePreviewRef.current = closeFilePreview;
 // One step back. Frame: Expanded → Split → collapsed tab (Esc never closes the document or Luka).
 // LUKA_EXTRAS: Focus → Split → Chat only
 const stepBackPreview = () => {
 if (previewView === "focus") setPreviewView("split");
 else if (previewView === "split") { if (LUKA_EXTRAS) closeFilePreview(); else collapsePreview(); }
 };
 const collapsePreview = () => {
 setPreviewView("tab");
 if (preDocRailCollapsed.current !== null) { setThreadsSidebarCollapsed(preDocRailCollapsed.current); preDocRailCollapsed.current = null; }
 window.setTimeout(() => filePaneRef.current?.querySelector<HTMLElement>(".la-doc-tab")?.focus(), 0);
 };
 const expandFromTab = () => {
 if (preDocRailCollapsed.current === null) { preDocRailCollapsed.current = threadsSidebarCollapsed; setThreadsSidebarCollapsed(true); }
 setPreviewView("split");
 focusPanel();
 };
 const previewActive = !!filePreview && previewView !== "chat";
 // Last file viewed in the preview (and its version), so "Show preview" can reopen it
 const [lastViewedFile, setLastViewedFile] = useState<(DemoFile & { version: number }) | null>(null);
 useEffect(() => { if (filePreview) setLastViewedFile(filePreview); }, [filePreview]);

 // Versions saved from quick edit (newest first, demo only) and their notes
 const [extraVersions, setExtraVersions] = useState<Record<string, string[]>>({});
 const [versionNotes, setVersionNotes] = useState<Record<string, string>>({});
 const versionsOf = (f: DemoFile) => [...(extraVersions[f.name] ?? []), ...f.versions];
 const versionText = (f: DemoFile, vi: number) => {
 const v = versionsOf(f)[vi];
 const note = versionNotes[`${f.name}|${v}`];
 return note ? `${v}, ${note}` : vi === 0 ? `${v}, latest` : v;
 };
 const fpVersions = filePreview ? versionsOf(filePreview) : [];
 const fpEditable = filePreview?.source === "luka";

 // Quick edit (Luka-generated files): saved grids per version, unsaved drafts, undo history
 const wpKey = filePreview ? `${filePreview.name}|${fpVersions[filePreview.version]}` : "";
 const [wpSaved, setWpSaved] = useState<Record<string, WpGrid>>({});
 const [wpDrafts, setWpDrafts] = useState<Record<string, WpGrid>>({});
 const [wpHistory, setWpHistory] = useState<Record<string, WpGrid[]>>({});
 const [wpSel, setWpSel] = useState<WpSel | null>(null);
 useEffect(() => { setWpSel(null); }, [wpKey]);
 const sheetFor = (fileName: string | undefined) =>
 fileName === TB_FILE.name
 ? { title: "Trial balance mapping: FY2025", colW: TB_COL_W, grid: tbGrid(tbAnswers) }
 : { title: "Bank reconciliation: October 2026", colW: WP_COL_W, grid: WP_BASE };
 const fpSheet = sheetFor(filePreview?.name);
 const wpBaseFor = (key: string) => wpSaved[key] ?? sheetFor(key.split("|")[0]).grid;
 const wpGrid = fpEditable ? wpDrafts[wpKey] ?? wpBaseFor(wpKey) : null;
 const wpDirty = !!(fpEditable && wpDrafts[wpKey] && JSON.stringify(wpDrafts[wpKey]) !== JSON.stringify(wpBaseFor(wpKey)));
 const wpApply = (fn: (g: WpGrid) => WpGrid) => {
 if (!wpGrid) return;
 const next = fn(wpGrid);
 if (JSON.stringify(next) === JSON.stringify(wpGrid)) return;
 const key = wpKey, prev = wpGrid;
 setWpHistory((h) => ({ ...h, [key]: [...(h[key] ?? []), prev].slice(-50) }));
 setWpDrafts((d) => ({ ...d, [key]: next }));
 };
 const wpUndo = () => {
 const h = wpHistory[wpKey];
 if (!h?.length) return;
 const key = wpKey, prev = h[h.length - 1];
 setWpHistory((m) => ({ ...m, [key]: h.slice(0, -1) }));
 setWpDrafts((d) => ({ ...d, [key]: prev }));
 };
 const wpInSel = (r: number, c: number) => { if (!wpSel) return false; const n = wpNorm(wpSel); return r >= n.r0 && r <= n.r1 && c >= n.c0 && c <= n.c1; };
 const wpSelCells = () => (wpGrid ?? []).flatMap((row, r) => row.filter((_, c) => wpInSel(r, c)));
 const wpFormat = (patch: (c: WpCell) => WpCell) => { if (wpSel) wpApply((g) => g.map((row, r) => row.map((cell, c) => (wpInSel(r, c) ? patch(cell) : cell)))); };
 const wpAllBold = wpSelCells().length > 0 && wpSelCells().every((c) => c.b);
 const wpAllItalic = wpSelCells().length > 0 && wpSelCells().every((c) => c.i);
 const wpCommit = (r: number, c: number, raw: string) => wpApply((g) => g.map((row, ri) => row.map((cell, ci) => {
 if (ri !== r || ci !== c) return cell;
 const v = wpParse(raw);
 return { ...cell, v, ...(typeof v === "number" && !cell.fmt ? { fmt: "currency" as WpFmt } : {}) };
 })));
 const wpSave = () => {
 if (!filePreview || !wpGrid || !wpDirty) return;
 const f = filePreview;
 const next = Math.max(0, ...versionsOf(f).map((v) => parseInt(v.replace(/\D/g, ""), 10) || 0)) + 1;
 const label = `Version ${next}`;
 const key = wpKey, grid = wpGrid;
 setWpSaved((m) => ({ ...m, [`${f.name}|${label}`]: grid }));
 setWpDrafts((d) => { const x = { ...d }; delete x[key]; return x; });
 setWpHistory((h) => { const x = { ...h }; delete x[key]; return x; });
 setExtraVersions((e) => ({ ...e, [f.name]: [label, ...(e[f.name] ?? [])] }));
 setVersionNotes((m) => ({ ...m, [`${f.name}|${label}`]: "edited by you, just now" }));
 setFilePreview((fp) => (fp ? { ...fp, version: 0 } : fp));
 toast.success(`Saved as ${label}`, { description: f.name });
 };

 // Ask Luka from the quick edit bar: attach the selection (or the whole file) to the composer
 const [composerRefs, setComposerRefs] = useState<string[]>([]);
 const askLukaFromPreview = () => {
 if (!filePreview) return;
 const label = wpSel ? `${wpRangeLabel(wpSel)} from workpaper` : filePreview.name;
 setComposerRefs((r) => (r.includes(label) ? r : [...r, label]));
 if (previewView === "focus") setPreviewView("split");
 window.setTimeout(() => inputRef.current?.focus(), previewView === "focus" ? 240 : 0);
 };

 // Pop-out while previewing: open only the file, as a standalone page in a new tab (demo data)
 const popOutFile = () => {
 if (!filePreview) return;
 const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
 const ver = versionText(filePreview, filePreview.version);
 const rows = STATEMENT_ROWS.map((r) => `<tr${r.kind === "balance" ? ' class="b"' : ""}><td>${esc(r.date)}</td><td>${esc(r.desc)}</td><td class="n">${esc(fmtAmount(r.amount))}</td></tr>`).join("");
 const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(filePreview.name)}</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0;background:#f8f8fa;color:#1f2328;font:14px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
header{position:sticky;top:0;display:flex;align-items:center;gap:12px;padding:16px 24px;background:#fff;border-bottom:1px solid #ececec}
.ic{display:grid;place-items:center;width:36px;height:36px;border-radius:8px;background:#f1f1f4;font-size:16px}
h1{margin:0;font-size:15px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:12.5px;color:#4f545a}
main{display:flex;flex-direction:column;align-items:center;gap:12px;padding:24px}
.page{width:100%;max-width:720px;padding:24px 24px 16px;background:#fff;border:1px solid #ececec;border-radius:12px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.pt{font-size:16px;font-weight:600}.ps{font-size:12.5px;color:#4f545a;margin:2px 0 16px}
table{width:100%;border-collapse:collapse}th{height:40px;padding:0 12px;text-align:left;font-weight:500;color:#4f545a;background:#f6f6f8}
td{padding:12px;border-top:1px solid #ececec}tr.b td{font-weight:600}thead th{position:sticky;top:69px}.n,th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.pager{font-size:12.5px;color:#4f545a}
table.wp td{height:32px;padding:0 10px;border:1px solid #ececec;white-space:nowrap;font-variant-numeric:tabular-nums}
</style></head><body>
<header><span class="ic" aria-hidden="true">&#128196;</span><div style="min-width:0"><h1>${esc(filePreview.name)}</h1>
<div class="sub">${esc(ver)} · ${esc(filePreview.type)} · ${filePreview.pages} pages · uploaded ${esc(filePreview.uploaded)}</div></div></header>
<main>${wpGrid ? `<div class="page"><div class="pt">${esc(fpSheet.title)}</div>
<div class="ps">Sheet 1${wpDirty ? " · includes unsaved changes" : ""}</div>
<table class="wp"><tbody>${wpGrid.map((row) => `<tr>${row.map((c) => `<td style="${[c.b ? "font-weight:600" : "", c.i ? "font-style:italic" : "", `text-align:${c.align ?? (typeof c.v === "number" ? "right" : "left")}`, c.fill ? `background:${c.fill}` : "", c.border ? "border:1px solid #c9ccd1" : ""].filter(Boolean).join(";")}">${esc(String(wpDisplay(c)))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<div class="page"><div class="pt">Bank statement: October 2026</div>
<div class="ps">Northline Precision Manufacturing Inc. · Operating account ••••4821</div>
<table><thead><tr><th>Date</th><th>Description</th><th class="n">Amount</th></tr></thead><tbody>${rows}</tbody></table></div>
<div class="pager">${filePreview.pages} pages</div>`}</main></body></html>`;
 const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
 const tab = window.open(url, "_blank");
 if (!tab) toast("Allow pop-ups to open the file in a new tab");
 setTimeout(() => URL.revokeObjectURL(url), 60_000);
 };
 useEffect(() => () => { if (previewCloseTimer.current) clearTimeout(previewCloseTimer.current); }, []);

 // Drag handle on the file panel's left edge: the panel keeps at least 320px, the chat at least 360px.
 // Dragging past the panel's minimum turns the edge red; releasing there collapses the panel.
 const startSplitDrag = (e: React.PointerEvent<HTMLDivElement>) => {
 const main = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
 e.preventDefault();
 (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
 setSplitDragging(true);
 let limit = false;
 const move = (ev: PointerEvent) => {
 const minPct = (360 / main.width) * 100; // chat keeps 360px
 const maxPct = 100 - (321 / main.width) * 100; // panel keeps 320px beside the 1px handle
 const pct = ((ev.clientX - main.left) / main.width) * 100;
 const over = !LUKA_EXTRAS && main.right - ev.clientX < 320;
 if (over !== limit) { limit = over; setSplitLimit(over); }
 setSplitChatPct(Math.min(maxPct, Math.max(minPct, pct)));
 };
 const up = () => {
 setSplitDragging(false);
 window.removeEventListener("pointermove", move);
 window.removeEventListener("pointerup", up);
 if (limit) {
 setSplitLimit(false);
 setSplitChatPct(defaultSplitPct()); // reopens at the default width
 collapsePreview();
 }
 };
 window.addEventListener("pointermove", move);
 window.addEventListener("pointerup", up);
 };
 const nudgeSplit = (e: React.KeyboardEvent<HTMLDivElement>) => {
 const main = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
 const minPct = (360 / main.width) * 100; // chat keeps 360px
 const step = e.shiftKey ? 10 : 2;
 let next: number | null = null;
 if (e.key === "ArrowLeft") next = splitChatPct - step;
 else if (e.key === "ArrowRight") next = splitChatPct + step;
 else if (e.key === "Home") next = minPct;
 const maxPct = 100 - (321 / main.width) * 100;
 if (e.key === "End") next = maxPct;
 if (next === null) return;
 e.preventDefault();
 setSplitChatPct(Math.min(maxPct, Math.max(minPct, next)));
 };

 const openThread = (id: string) => {
 leaveXeroGate();
 if (previewActive) closeFilePreview();
 // Opening a "ready" thread marks it read (demo only).
 const markRead = (list: ThreadItem[]) => list.map((t) => (t.id === id && t.status === "ready" ? { ...t, status: undefined } : t));
 setPinnedThreads(markRead);
 setRecentThreads(markRead);
 setActiveThreadId(id);
 setActiveFlow(null);
 setActiveFormCommand(null);
 setAiConversation([]);
 setAiConversationTyping(false);
 setRailPeek(false);
 };

 // From the minimized tile: restore Luka on that thread
 const openFromTile = (id: string) => {
 setActiveTab("threads");
 openThread(id);
 setIsMinimized(false);
 };

 // A shared response link (#thread=…&msg=n): open Luka on that thread, then scroll to the nth reply and highlight it
 const linkGoRef = useRef<() => void>(() => {});
 linkGoRef.current = () => {
 const h = new URLSearchParams(window.location.hash.slice(1));
 const name = h.get("thread");
 const msg = Number(h.get("msg"));
 if (!msg) return;
 window.history.replaceState(null, "", window.location.pathname + window.location.search);
 onOpenChange(true);
 setIsMinimized(false);
 const t = name ? [...pinnedThreads, ...recentThreads].find((x) => x.name === name) : undefined;
 if (t && t.id !== activeThreadId) { setActiveTab("threads"); openThread(t.id); }
 const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 let tries = 0;
 const find = () => {
 const row = document.querySelectorAll<HTMLElement>(".luka-alive .la-msg-acts.is-luka")[msg - 1];
 if (!row) { if (tries++ < 40) window.setTimeout(find, 100); return; }
 const el = row.closest<HTMLElement>(".la-msg") ?? row.parentElement!;
 el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
 el.classList.add("is-linked");
 window.setTimeout(() => el.classList.remove("is-linked"), 2400);
 };
 window.setTimeout(find, 400);
 };
 useEffect(() => {
 const go = () => linkGoRef.current();
 go();
 window.addEventListener("hashchange", go);
 return () => window.removeEventListener("hashchange", go);
 }, []);

 const startThreadRename = () => {
 if (!openThreadInfo) return;
 setThreadTitleDraft(openThreadInfo.name);
 setEditingThreadTitle(true);
 };
 const commitThreadRename = () => {
 const name = threadTitleDraft.trim();
 setEditingThreadTitle(false);
 if (!name || !openThreadInfo || name === openThreadInfo.name) return;
 if (railThread) {
 const rename = (list: ThreadItem[]) => list.map((t) => (t.id === railThread.id ? { ...t, name } : t));
 setPinnedThreads(rename);
 setRecentThreads(rename);
 } else {
 setLiveThreadName(name);
 }
 };

 // Share window state with the platform header (badge + restore). Only the open panel publishes.
 const publishedRef = useRef(false);
 useEffect(() => {
 if (open) {
 publishedRef.current = true;
 setLukaWindow({ minimized: isMinimized, status: lukaStatus, count: tileWorking.length + tileAttention.length });
 } else if (publishedRef.current) {
 publishedRef.current = false;
 setLukaWindow({ minimized: false, status: "idle", count: 0 });
 }
 }, [open, isMinimized, lukaStatus, tileWorking.length, tileAttention.length]);
 useEffect(() => () => { if (publishedRef.current) setLukaWindow({ minimized: false, status: "idle" }); }, []);
 useEffect(() => (open ? subscribeLukaRestore(() => { setIsMinimized(false); setTileDismissed(false); }) : undefined), [open]);
 useEffect(() => { if (!open) { setIsMinimized(false); setSettingsOpen(false); } }, [open]);
 useEffect(() => { if (!isMinimized) setTileDismissed(false); }, [isMinimized]);

 /* ─── Collapsed rail: hover/focus peek overlay, pin to keep open ─── */
 const [railPeek, setRailPeek] = useState(false);
 // Left panel search and filters (demo data only)
 // Search dialog (frame): the rail's Search row, the collapsed strip's icon, or ⌘K / Ctrl+K
 const [searchOpen, setSearchOpen] = useState(false);
 const searchOpenerRef = useRef<HTMLElement | null>(null);
 // Each rail section (Pinned, Recents) has its own date / client filter and sort (default: last updated, newest first)
 const [railF, setRailF] = useState<Record<RailSec, RailFilter>>({ pinned: RAIL_F0, recents: RAIL_F0 });
 const setSecF = (sec: RailSec, patch: (f: RailFilter) => Partial<RailFilter>) => setRailF((v) => ({ ...v, [sec]: { ...v[sec], ...patch(v[sec]) } }));
 const secFilterOn = (sec: RailSec) => !!railF[sec].range || !!railF[sec].client;
 const secSortOn = (sec: RailSec) => railF[sec].sort !== "updated" || railF[sec].dir !== "desc";
 // The filter menu opens beside the rail: its offset is the icon's distance to the rail edge + 8px
 const [railFilterOffset, setRailFilterOffset] = useState(8);
 // Collapsed rail sections (frame), remembered for the browser session
 const [secClosed, setSecClosed] = useState<Record<RailSec, boolean>>(() => {
 try { return { pinned: false, recents: false, ...JSON.parse(sessionStorage.getItem(SEC_CLOSED_KEY) || "{}") }; } catch { return { pinned: false, recents: false }; }
 });
 const toggleSec = (sec: RailSec) => setSecClosed((v) => {
 const n = { ...v, [sec]: !v[sec] };
 try { sessionStorage.setItem(SEC_CLOSED_KEY, JSON.stringify(n)); } catch { /* private mode */ }
 return n;
 });
 const railFilterBtnRefs = useRef<Partial<Record<RailSec, HTMLButtonElement | null>>>({});

 const clientOfEng = (eng: string) => ENGAGEMENTS.find((e) => e.id === eng)?.client ?? findEngagement(eng, [])?.client ?? "";
 const railRef = useRef<HTMLElement>(null);
 const railSearchRef = useRef<HTMLInputElement>(null);
 const railLeaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const railIntentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
 const pointerInRail = useRef(false);
 const reduceMotion = useReducedMotion();
 // New thread: the orb, greeting and composer sit together, their centre at 40% of the chat area (at least 48px from its
 // top); 32px from the orb to the greeting, 24px from the greeting to the composer. The composer stays docked at the bottom in the layout; the centred start is a transform on it and on the
 // greeting (FLIP: the docked layout is the "last" position, the centred one its inverse). The first send plays it back
 // to the bottom (450ms, cubic-bezier(0.22, 1, 0.36, 1)) while the orb and greeting fade out and the messages rise in
 // ~300ms later; New thread / deleting the open thread plays it in reverse. Opening a thread from the rail, and reduced
 // motion, switch instantly.
 const glideRef = useRef<HTMLDivElement>(null);
 const [isStart, setIsStart] = useState(false);
 const [startShift, setStartShift] = useState({ welcome: 0, composer: 0 });
 const [glide, setGlide] = useState({ y: 0, anim: false });
 const [convoEntering, setConvoEntering] = useState(false);
 const glideOnSend = useRef(false);
 const hadMsgs = useRef(false);
 const glideTimer = useRef<number | undefined>(undefined);
 const START_GAP = 24;
 const START_CENTRE = 0.4;
 const START_MIN_TOP = 48;
 const GLIDE_MS = 450;
 const GLIDE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
 const homeFade = { duration: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] as const };
 // Where the centred group sits: measured from the untransformed layout (offsetTop/offsetHeight ignore transforms)
 const measureStart = useCallback(() => {
   const g = glideRef.current, col = g?.parentElement;
   const home = col?.querySelector<HTMLElement>(".la-home:not([data-leaving])");
   const welcome = home?.querySelector<HTMLElement>(".la-welcome");
   const wrap = g?.firstElementChild as HTMLElement | null;
   const chat = home?.parentElement;
   if (!g || !col || !home || !welcome || !wrap || !chat) return;
   const cs = getComputedStyle(wrap);
   const inset = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
   const W = welcome.getBoundingClientRect().height, C = g.offsetHeight; // sub-pixel height (transforms don't change it)
   const group = W + START_GAP + (C - inset - padB);
   // Optical centre: the group's centre at 40% of the chat area, never closer than 48px to its top
   const top = Math.max(START_MIN_TOP, col.clientHeight * START_CENTRE - group / 2);
   const welcomeTop = chat.offsetTop + (chat.offsetHeight - W) / 2;
   const next = { welcome: Math.round(top - welcomeTop), composer: Math.round(top + W + START_GAP - inset - g.offsetTop) };
   setStartShift((p) => (p.welcome === next.welcome && p.composer === next.composer ? p : next));
 }, []);
 useLayoutEffect(() => {
   if (!isStart) return;
   measureStart();
   const g = glideRef.current, col = g?.parentElement;
   if (!g || !col || typeof ResizeObserver === "undefined") return;
   const ro = new ResizeObserver(() => measureStart());
   ro.observe(col); ro.observe(g);
   const w = col.querySelector(".la-home .la-welcome"); if (w) ro.observe(w);
   return () => ro.disconnect();
 }, [isStart, measureStart]);
 // Start ↔ chat: glide only after a first send (to the bottom) or from a thread with messages (back to the centre)
 const prevStart = useRef(isStart);
 useLayoutEffect(() => {
   const was = prevStart.current;
   prevStart.current = isStart;
   const y = isStart ? startShift.composer : 0;
   const changed = was !== isStart;
   const anim = !reduceMotion && changed && (isStart ? hadMsgs.current : glideOnSend.current);
   if (changed && !isStart) {
     setConvoEntering(anim);
     glideOnSend.current = false;
   }
   if (changed && isStart) hadMsgs.current = false;
   setGlide((p) => (changed ? { y, anim } : p.y === y ? p : { y, anim: p.anim }));
   if (anim) {
     window.clearTimeout(glideTimer.current);
     glideTimer.current = window.setTimeout(() => { setGlide((p) => ({ ...p, anim: false })); setConvoEntering(false); }, GLIDE_MS + 400);
   }
 }, [isStart, startShift.composer, reduceMotion]);
 useEffect(() => () => window.clearTimeout(glideTimer.current), []);
 // Latched once the chat shows messages; the start uses it (to glide back) and clears it
 useEffect(() => { if (demoMsgs.length > 0) hadMsgs.current = true; });

 // In Focus the preview takes the middle area; the rail drops to its icon strip
 // (the pinned/collapsed preference itself is kept for when Focus ends).
 // Workspaces shares the panel and its collapsed/open state, but not the Threads file preview.
 const railCollapsed = threadsSidebarCollapsed || (!isWorkspace && previewActive && previewView === "focus");
 // Recents shows as many rows as fit above Show more (rows are one height; at least one row)
 const reelRef = useRef<HTMLDivElement>(null);
 useLayoutEffect(() => {
 if (isWorkspace) return;
 const measure = () => {
 const list = railCollapsed ? flyListRef.current : reelRef.current;
 if (!list) return;
 const head = list.querySelector<HTMLElement>('[data-sec="recents"]');
 if (!head) return;
 const row = head.nextElementSibling as HTMLElement | null;
 const rowH = row?.offsetHeight || 40;
 const top = head.getBoundingClientRect().bottom - list.getBoundingClientRect().top + list.scrollTop;
 const fit = Math.max(1, Math.floor((list.clientHeight - top - 4) / rowH));
 setRecentsFit((v) => (v === fit ? v : fit));
 };
 measure();
 const ro = new ResizeObserver(measure);
 const list = railCollapsed ? flyListRef.current : reelRef.current;
 if (list) ro.observe(list);
 return () => ro.disconnect();
 });

 // Workspaces: the open panel and the collapsed strip are separate lists, so carry the scroll position over
 useLayoutEffect(() => {
 const list = railCollapsed ? flyListRef.current : reelRef.current;
 if (isWorkspace && list) list.scrollTop = workspaceScroll.current;
 }, [isWorkspace, railCollapsed]);
 const onWorkspaceScroll = isWorkspace ? (e: React.UIEvent<HTMLDivElement>) => { workspaceScroll.current = e.currentTarget.scrollTop; } : undefined;

 const clearRailTimers = () => {
 if (railLeaveTimer.current) clearTimeout(railLeaveTimer.current);
 if (railIntentTimer.current) clearTimeout(railIntentTimer.current);
 railLeaveTimer.current = null;
 railIntentTimer.current = null;
 };

 useEffect(() => {
 if (!railCollapsed) setRailPeek(false);
 }, [railCollapsed]);
 useEffect(() => () => clearRailTimers(), []);

 // Opens right away (explicit clicks: Search, Pinned, Recents; keyboard focus)
 const openRailPeek = useCallback(() => {
 if (!railCollapsed) return;
 clearRailTimers();
 setRailPeek(true);
 }, [railCollapsed]);

 // Hover intent: the pointer resting anywhere on the rail opens it over the chat after 150ms
 const startRailIntent = () => {
 if (railPeek || !railCollapsed) return;
 if (railIntentTimer.current) clearTimeout(railIntentTimer.current);
 railIntentTimer.current = setTimeout(() => {
 railIntentTimer.current = null;
 if (pointerInRail.current) setRailPeek(true);
 }, 150);
 };

 // Close 300ms after the pointer leaves the rail
 const closeRailPeek = useCallback(() => {
 if (railIntentTimer.current) { clearTimeout(railIntentTimer.current); railIntentTimer.current = null; }
 if (railLeaveTimer.current) clearTimeout(railLeaveTimer.current);
 railLeaveTimer.current = setTimeout(() => {
 railLeaveTimer.current = null;
 if (pointerInRail.current) return;
 const a = document.activeElement;
 // Stay open while focus is inside the rail (keyboard focus, typing in search, renaming a row)
 if (a && railRef.current?.contains(a) && (a.tagName === "INPUT" || a.matches(":focus-visible"))) return;
 if (document.querySelector('[role="menu"][data-state="open"]')) return;
 setRailPeek(false);
 }, 300);
 }, []);
 const onRailPointerEnter = () => {
 pointerInRail.current = true;
 if (railLeaveTimer.current) { clearTimeout(railLeaveTimer.current); railLeaveTimer.current = null; }
 startRailIntent();
 };
 const onRailPointerLeave = () => {
 pointerInRail.current = false;
 // Always schedule the close: the open timer may have just fired, with railPeek still false in this render
 closeRailPeek();
 };

 // Opening swaps the button under the pointer, and a removed element sends no leave event, so a pointer
 // that left right then is caught on its next move. Menus opened from the rail still count as inside.
 useEffect(() => {
 if (!railCollapsed) return;
 const onMove = (e: PointerEvent) => {
 const t = e.target;
 if (!pointerInRail.current || !(t instanceof Element) || railRef.current?.contains(t)) return;
 if (t.closest('[role="menu"], [data-radix-popper-content-wrapper]')) return;
 pointerInRail.current = false;
 closeRailPeek();
 };
 window.addEventListener("pointermove", onMove);
 return () => window.removeEventListener("pointermove", onMove);
 }, [railCollapsed, closeRailPeek]);

 // Escape closes the peek
 useEffect(() => {
 if (!railPeek) return;
 const onKey = (e: KeyboardEvent) => {
 if (e.key !== "Escape") return;
 if (document.querySelector('[role="menu"][data-state="open"]')) return;
 clearRailTimers();
 setRailPeek(false);
 };
 window.addEventListener("keydown", onKey);
 return () => window.removeEventListener("keydown", onKey);
 }, [railPeek]);

 // Esc steps the file preview back one state: Focus → Split → Chat only
 const stepBackPreviewRef = useRef(stepBackPreview);
 stepBackPreviewRef.current = stepBackPreview;
 useEffect(() => {
 if (!previewActive || previewView === "tab" || railPeek || settingsOpen) return;
 const onKey = (e: KeyboardEvent) => {
 if (e.key !== "Escape" || e.defaultPrevented) return;
 if (document.querySelector('[role="menu"][data-state="open"], [role="dialog"][data-state="open"]')) return;
 stepBackPreviewRef.current();
 };
 window.addEventListener("keydown", onKey);
 return () => window.removeEventListener("keydown", onKey);
 }, [previewActive, previewView, railPeek, settingsOpen]);

 const pinRailOpen = useCallback(() => {
 setRailPeek(false);
 setThreadsSidebarCollapsed(false);
 writeRailPinned(true);
 // Pinning the full rail from Focus steps back to Split so the rail has room
 if (!isWorkspace) setPreviewView((v) => (v === "focus" ? "split" : v));
 }, [isWorkspace]);

 const unpinRail = useCallback(() => {
 clearRailTimers();
 setRailPeek(false);
 setThreadsSidebarCollapsed(true);
 writeRailPinned(false);
 }, []);
 // Rail resize: the same handle as the file panel's (col-resize, subtle line, error red past the minimum)
 const setRailWidth = (w: number) => { setRailW(w); writeRailW(w); };
 const startRailDrag = (e: React.PointerEvent<HTMLDivElement>) => {
 e.preventDefault();
 (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
 const x0 = e.clientX; const w0 = railW;
 setRailDragging(true);
 let limit = false;
 const move = (ev: PointerEvent) => {
 const raw = w0 + ev.clientX - x0;
 const over = raw < RAIL_W_MIN;
 if (over !== limit) { limit = over; setRailLimit(over); }
 setRailW(Math.min(RAIL_W_MAX, Math.max(RAIL_W_MIN, raw)));
 };
 const up = () => {
 setRailDragging(false);
 window.removeEventListener("pointermove", move);
 window.removeEventListener("pointerup", up);
 if (limit) {
 setRailLimit(false);
 setRailWidth(RAIL_W_DEFAULT); // reopens at the default width
 unpinRail();
 } else setRailW((w) => { writeRailW(w); return w; });
 };
 window.addEventListener("pointermove", move);
 window.addEventListener("pointerup", up);
 };
 const nudgeRail = (e: React.KeyboardEvent<HTMLDivElement>) => {
 const step = e.shiftKey ? 40 : 10;
 if (e.key === "ArrowLeft") { e.preventDefault(); setRailWidth(Math.max(RAIL_W_MIN, railW - step)); }
 else if (e.key === "ArrowRight") { e.preventDefault(); setRailWidth(Math.min(RAIL_W_MAX, railW + step)); }
 else if (e.key === "Home") { e.preventDefault(); setRailWidth(RAIL_W_MIN); }
 else if (e.key === "End") { e.preventDefault(); setRailWidth(RAIL_W_MAX); }
 };
 // The panel toggle on the strip opens and closes the overlay (Pin is what keeps it open)
 const toggleRailPeek = useCallback(() => {
 clearRailTimers();
 setRailPeek((v) => !v);
 }, []);

 const focusRailSearch = useCallback(() => {
 if (railCollapsed) setRailPeek(true);
 requestAnimationFrame(() => {
 railSearchRef.current?.focus();
 railSearchRef.current?.select();
 });
 }, [railCollapsed]);

 const handleNewThread = useCallback(() => {
 leaveXeroGateRef.current();
 closeFilePreviewRef.current();
 setActiveThreadId(null);
 setLiveThreadName(null);
 setEditingThreadTitle(false);
 setActiveFlow(null);
 setActiveFormCommand(null);
 setAiConversation([]);
 setAiConversationTyping(false);
 setInputValue("");
 setThreadSearch("");
 setRailPeek(false);
 requestAnimationFrame(() => inputRef.current?.focus());
 }, []);
 handleNewThreadRef.current = handleNewThread;


 const flyListRef = useRef<HTMLDivElement>(null);
 const jumpToSection = (sec: "pinned" | "recents") => {
 const wasOpen = railPeek;
 if (!LUKA_EXTRAS && !isWorkspace && secClosed[sec]) toggleSec(sec);
 openRailPeek();
 // Scroll once the rail has finished opening, so the list has its final height
 setTimeout(() => {
 const list = flyListRef.current;
 const el = list?.querySelector<HTMLElement>(`[data-sec="${sec}"]`);
 if (!list || !el) return;
 const top = el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
 list.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
 }, wasOpen || reduceMotion ? 0 : 230);
 };

 // Frame: a section heading is a button that collapses or expands its rows; the chevron points down when open
 const secHead = (sec: RailSec, label: string) => (
 <button type="button" className="la-sec-btn" aria-expanded={!secClosed[sec]} onClick={() => toggleSec(sec)}>
 <span className="la-sec-txt">{label}</span>
 <ChevronDown className="la-sec-chev" size={14} strokeWidth={1.5} aria-hidden="true" />
 </button>
 );
 const renderThreadList = () => (() => {
 const q = (LUKA_EXTRAS ? threadSearch : "").trim().toLowerCase();
 // Frame: the engagement picker filters the list (threads with no engagement stay visible)
 const engFilter = !LUKA_EXTRAS ? selectedEngagement?.id : undefined;
 const textOf = (t: ThreadItem) => [t.name, clientOfEng(t.eng), ...(convos[t.id] ?? seedConvo(t)).map(demoMsgText)].join(" ").toLowerCase();
 const filtering = !LUKA_EXTRAS && (!!q || secFilterOn("recents"));
 const match = (t: ThreadItem) => (!q || (LUKA_EXTRAS ? t.name.toLowerCase().includes(q) : textOf(t).includes(q)))
 && (!engFilter || !t.eng || t.eng === engFilter);
 // Frame: each section's date and client filter and its sort apply to that section only
 const passSec = (sec: RailSec, t: ThreadItem) => {
 const f = railF[sec];
 return (!f.range || t.lastActivityAt.getTime() >= Date.now() - f.range * 86_400_000) && (!f.client || clientOfEng(t.eng) === f.client);
 };
 const sortSec = (sec: RailSec) => (a: { t: ThreadItem }, b: { t: ThreadItem }) => {
 const f = railF[sec];
 const key = (t: ThreadItem) => (f.sort === "name" ? t.name.toLowerCase() : f.sort === "created" ? t.createdAt.getTime() : t.lastActivityAt.getTime());
 const x = key(a.t), y = key(b.t);
 const c = typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number);
 return f.dir === "asc" ? c : -c;
 };
 const pinnedAll = pinnedThreads.map((t, i) => ({ t, i })).filter(({ t }) => match(t));
 const recentsAll = recentThreads.map((t, i) => ({ t, i })).filter(({ t }) => match(t));
 const pinned = LUKA_EXTRAS ? pinnedAll : pinnedAll.filter(({ t }) => passSec("pinned", t));
 const recents = LUKA_EXTRAS ? recentsAll : recentsAll.filter(({ t }) => passSec("recents", t));
 if (!LUKA_EXTRAS && secSortOn("pinned")) pinned.sort(sortSec("pinned"));
 if (!LUKA_EXTRAS && secSortOn("recents")) recents.sort(sortSec("recents"));
 const visibleRecents = q || filtering || showAllRecents ? recents : recents.slice(0, recentsFit);
 const rowIcon = <MessageCircle size={16} strokeWidth={1.5} className="shrink-0" />;
 // Frame: Pinned keeps its heading while its filter empties it, so the filter can be changed or cleared
 const showPinned = LUKA_EXTRAS ? pinned.length > 0 : pinnedAll.length > 0;
 if (filtering && q && pinned.length === 0 && recents.length === 0) return <div className="la-empty-note" role="status">No chats found</div>;
 return (
 <>
 {showPinned && (
 <>
 {LUKA_EXTRAS ? <div className="la-sec" data-sec="pinned"><Pin size={14} strokeWidth={1.5} />Pinned</div> : (
 <div className="la-sec is-first" data-sec="pinned">{secHead("pinned", "Pinned")}{renderSecFilter("pinned")}</div>
 )}
 {!LUKA_EXTRAS && !secClosed.pinned && renderSecChips("pinned")}
 {!LUKA_EXTRAS && !secClosed.pinned && secFilterOn("pinned") && pinned.length === 0 && <div className="la-empty-note" role="status">No chats found</div>}
 {(LUKA_EXTRAS || !secClosed.pinned) && pinned.map(({ t, i }) => (
 <ThreadRow
 key={t.id}
 thread={t}
 icon={rowIcon}
 isPinned
 isActive={activeThreadId === t.id}
 onOpen={() => openThread(t.id)}
 onPinToggle={() => unpinThread(i)}
 onRename={(name) => renameThread(t.id, name)}
 onDelete={(row) => askDeleteThread(t, row)}
 />
 ))}
 </>
 )}
 {LUKA_EXTRAS ? <div className="la-sec" data-sec="recents"><Clock size={14} strokeWidth={1.5} />Recents</div> : (
 <div className={cn("la-sec", !showPinned && "is-first")} data-sec="recents">{secHead("recents", "Recents")}{renderSecFilter("recents")}</div>
 )}
 {!LUKA_EXTRAS && !secClosed.recents && renderSecChips("recents")}
 {!LUKA_EXTRAS && !secClosed.recents && secFilterOn("recents") && recents.length === 0 && <div className="la-empty-note" role="status">No chats found</div>}
 {(LUKA_EXTRAS || !secClosed.recents) && visibleRecents.map(({ t, i }) => (
 <ThreadRow
 key={t.id}
 thread={t}
 icon={rowIcon}
 isPinned={false}
 isActive={activeThreadId === t.id}
 onOpen={() => openThread(t.id)}
 onPinToggle={() => pinThread(i)}
 onRename={(name) => renameThread(t.id, name)}
 onDelete={(row) => askDeleteThread(t, row)}
 />
 ))}
 {q && pinned.length === 0 && recents.length === 0 && (
 <div className="la-empty-note">No threads match “{threadSearch.trim()}”</div>
 )}
 {!q && engFilter && pinnedAll.length === 0 && recentsAll.length === 0 && (
 <div className="la-empty-note">No threads for this engagement yet</div>
 )}
 </>
 );
 })();
 // Show more sits under the list, directly above the footer, and never scrolls away.
 // Collapsed: Recents shows as many rows as fit. Expanded: the full list scrolls; the button stays put.
 const recentsTotal = (() => {
 const q = (LUKA_EXTRAS ? threadSearch : "").trim();
 if (q || (!LUKA_EXTRAS && secFilterOn("recents"))) return 0;
 const engFilter = !LUKA_EXTRAS ? selectedEngagement?.id : undefined;
 return recentThreads.filter((t) => !engFilter || !t.eng || t.eng === engFilter).length;
 })();
 const renderShowMore = () => (!LUKA_EXTRAS && secClosed.recents) ? null : (showAllRecents || recentsTotal > recentsFit) ? (
 <div className="la-more-bar">
 <button type="button" className="la-show-more" aria-expanded={showAllRecents} onClick={() => setShowAllRecents((v) => !v)}>
 <ChevronDown size={16} strokeWidth={1.5} style={{ transform: showAllRecents ? "rotate(180deg)" : undefined, transition: reduceMotion ? undefined : "transform .2s" }} />
 {showAllRecents ? "Show less" : "Show more"}
 </button>
 </div>
 ) : null;

 /* ─── Threads / Workspace switch in the left menu. A: icons only, B: icon + short label ─── */
 const switchVariant = useMemo(() => lukaSwitchVariant(), []);
 const usageVariant = useMemo(() => lukaUsageVariant(), []);
 /* Frame usage. A: thin meter + percentage, no sentence. B: gauge icon that opens a compact panel beside the menu. */
 const [usageMiniOpen, setUsageMiniOpen] = useState(false);
 // The usage panel opens beside the menu (never over it): offset from the icon to the menu's right edge
 const usageTriggerRef = useRef<HTMLButtonElement>(null);
 const [usageMiniOffset, setUsageMiniOffset] = useState(20);
 const openUsageMini = (o: boolean) => {
 if (o && usageTriggerRef.current) {
 const t = usageTriggerRef.current.getBoundingClientRect();
 // Collapsed menu: fold the strip back first, so the panel sits beside the strip
 if (usageTriggerRef.current.closest(".la-fly")) setRailPeek(false);
 const menu = usageTriggerRef.current.closest(".la-rail")?.getBoundingClientRect();
 setUsageMiniOffset(menu ? Math.max(8, Math.round(menu.right - t.right + 8)) : 20);
 }
 setUsageMiniOpen(o);
 };
 const renderUsageMeterA = () => (
 <div className="la-usage-a" role="meter" aria-label="Firm credits used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={usagePct} aria-valuetext={`${usagePct}%`}>
 <span className="la-meter" aria-hidden="true"><span style={{ width: `${usagePct}%` }} /></span>
 <span className="la-usage-a-pct" aria-hidden="true">{usagePct}%</span>
 </div>
 );
 // Firm usage (demo): one shared balance of thread credits, counted this month, like Billing › AI Credits & Usage.
 // The dial fills by the share of this month's balance used; dev only, ?usagePct=25|70|92 previews each level
 const usage = getLukaUsage();
 const usageLevel = usageLevelOf(usage.pct);
 const usageBalance = usage.creditsUsed + usage.creditsAvailable;
 const usageTip = `Thread credits: ${fmtCount(usage.creditsUsed)} of ${fmtCount(usageBalance)} used this month`;
 const renderUsageGaugeB = (className: string, tipSide: "top" | "right" = "top") => (
 <PopoverPrimitive.Root open={usageMiniOpen} onOpenChange={openUsageMini}>
 <Tooltip>
 <TooltipTrigger asChild>
 <PopoverPrimitive.Trigger asChild>
 <button ref={usageTriggerRef} type="button" className={className} aria-label={`Usage. ${usageTip}`} aria-expanded={usageMiniOpen}>
 {/* Dial at rail-icon size and stroke: neutral full-circle track; an arc clockwise from 12 o'clock to
 the share used; a needle from the centre to the arc's end. Arc and needle take the level colour */}
 <svg className={cn("la-usage-dial", usageLevel)} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
 <circle className="la-usage-dial-track" cx="8" cy="8" r="6.25" />
 <circle className="la-usage-dial-arc" cx="8" cy="8" r="6.25" pathLength={100} strokeDasharray={`${usage.pct} 100`} transform="rotate(-90 8 8)" />
 <line className="la-usage-dial-needle" x1="8" y1="8" x2="8" y2="4.25" style={{ transform: `rotate(${usage.pct * 3.6}deg)` }} />
 </svg>
 {/* Expanded menu: the count beside the dial */}
 <span className="la-foot-txt" aria-hidden="true">{fmtCount(usage.creditsUsed)} / {fmtCount(usageBalance)}</span>
 </button>
 </PopoverPrimitive.Trigger>
 </TooltipTrigger>
 {!usageMiniOpen && <TooltipContent side={tipSide} sideOffset={6} className="la-tooltip"><p>{usageTip}</p></TooltipContent>}
 </Tooltip>
 <LukaPopoverContent side="right" align="end" sideOffset={LUKA_EXTRAS ? 20 : usageMiniOffset} className="la-usage-mini" aria-label="Luka usage">
 {/* Firm: thread credits (with the bar) and workspace autopilots; then the signed-in person's share (no bar) */}
 <div className={cn("la-usage-mini-row", usageLevel)}>
 <div className="la-usage-mini-line">
 <span className="la-usage-mini-lbl is-strong">Thread credits</span>
 <span className="la-usage-mini-meta">{fmtCount(usage.creditsAvailable)} available</span>
 </div>
 <span className="la-usage-mini-bar" role="meter" aria-label="Thread credits used this month" aria-valuemin={0} aria-valuemax={usageBalance} aria-valuenow={usage.creditsUsed} aria-valuetext={`${fmtCount(usage.creditsUsed)} of ${fmtCount(usageBalance)} used this month`}><span style={{ width: `${usage.pct}%` }} /></span>
 <div className="la-usage-mini-line is-sub">
 <span>Shared firm balance</span>
 <span className="la-usage-mini-meta">{fmtCount(usage.creditsUsed)} used this month</span>
 </div>
 </div>
 <div className="la-usage-mini-row">
 <div className="la-usage-mini-line">
 <span className="la-usage-mini-lbl is-strong">Workspace autopilots</span>
 <span className="la-usage-mini-meta">{fmtCount(usage.autopilotsAvailable)} available</span>
 </div>
 <div className="la-usage-mini-line is-sub">
 <span>{fmtCount(usage.autopilotsUsed)} used this month</span>
 </div>
 </div>
 <div className="la-usage-mini-row">
 <div className="la-usage-mini-line">
 <span className="la-usage-mini-lbl is-strong">My usage</span>
 <span className="la-usage-mini-meta">{plural(usage.me.credits, "credit")} · {plural(usage.me.runs, "autopilot")} this month</span>
 </div>
 </div>
 <div className="la-usage-mini-foot">
 <button type="button" className="la-usage-mini-all" onClick={() => { setUsageMiniOpen(false); openSettings({ tab: "usage" }, usageTriggerRef.current); }}>
 See all <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
 </button>
 </div>
 </LukaPopoverContent>
 </PopoverPrimitive.Root>
 );
 // Frame: Settings on the far left, Usage on the far right (the collapsed menu stacks them: Settings above Usage)
 const renderFootIcons = (strip: boolean) => {
 const tipSide = strip ? "right" : "top";
 return (
 <div className={cn("la-foot-icons", strip && "is-strip")} role="group" aria-label={isWorkspace ? "Settings" : "Settings and usage"}>
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-foot-btn has-label" aria-label="Settings" onClick={(e) => openSettings(undefined, e.currentTarget)}><Settings size={16} strokeWidth={1.5} /><span className="la-foot-txt" aria-hidden="true">Settings</span></button>
 </TooltipTrigger>
 <TooltipContent side={tipSide} sideOffset={6} className="la-tooltip"><p>Settings</p></TooltipContent>
 </Tooltip>
 {!isWorkspace && renderUsageGaugeB("la-foot-btn la-usage-b has-label", tipSide)}
 </div>
 );
 };
 const switchTab = (id: "threads" | "workspace") => {
 if (id !== activeTab) leaveXeroGate();
 setActiveTab((prevTab) => {
 if (id === "workspace" && prevTab !== "workspace") {
 threadsFullscreenRef.current = isFullscreen;
 setIsFullscreen(true);
 } else if (id === "threads" && prevTab === "workspace") {
 setIsFullscreen(threadsFullscreenRef.current);
 }
 return id;
 });
 };
 const MODE_TABS = [
 { id: "threads", label: "Threads", icon: MessagesSquare },
 { id: "workspace", label: "Workspace", icon: Zap },
 ] as const;
 // where: "rail" = the open menu's top row; "strip" = the 64px collapsed strip (stacked)
 // Frame: left panel top. Threads / Workspaces switch, then [New thread] [search] [filter], then the search and filter bar
 const MODE_SHORT: Record<"threads" | "workspace", string> = { threads: "Threads", workspace: "Workspaces" };
 const openSearch = (opener?: HTMLElement | null) => {
 searchOpenerRef.current = opener ?? (document.activeElement as HTMLElement | null);
 setSearchOpen(true);
 };
 // ⇧⌘\ / Shift+Ctrl+\ toggles Expand/Restore (frame build; not in Workspaces, where Luka is always expanded)
 useEffect(() => {
 if (LUKA_EXTRAS || !open || standalone || activeTab === "workspace") return;
 const onKey = (e: KeyboardEvent) => {
 if (!(e.metaKey || e.ctrlKey) || !e.shiftKey || e.altKey || e.code !== "Backslash") return;
 e.preventDefault();
 handleFullscreen();
 };
 window.addEventListener("keydown", onKey);
 return () => window.removeEventListener("keydown", onKey);
 }, [open, standalone, activeTab, handleFullscreen]);
 // Esc closes a hover-opened menu (focus stays where it was, so the menu's own Esc can't see it)
 useEffect(() => {
 if (!expandMenuOpen) return;
 const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setExpandMenuOpen(false); } };
 window.addEventListener("keydown", onKey, true);
 return () => window.removeEventListener("keydown", onKey, true);
 }, [expandMenuOpen]);
 const renderExpandControl = () => {
 const inWs = activeTab === "workspace";
 const label = inWs ? "Expand disabled in workspace" : isFullscreen ? "Restore Luka" : "Expand Luka";
 return (
 <LukaMenu modal={false} open={expandMenuOpen} onOpenChange={(o) => { clearExpandTimer(); if (o) expandHoverOpened.current = false; setExpandMenuOpen(o); }}>
 <LukaMenuTrigger asChild>
 <button
 type="button"
 className={cn("la-icon-btn", isFullscreen && "is-on")}
 aria-pressed={isFullscreen}
 aria-label={label}
 aria-keyshortcuts={inWs ? undefined : "Meta+Shift+Backslash Control+Shift+Backslash"}
 // Click keeps its job (expand / restore); only hover or ↓ opens the menu
 onPointerDown={(e) => e.preventDefault()}
 onClick={() => { clearExpandTimer(); expandHoverMuted.current = true; setExpandMenuOpen(false); if (!inWs) handleFullscreen(); }}
 onKeyDown={(e) => {
 if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpandMenuOpen(false); if (!inWs) handleFullscreen(); }
 }}
 onPointerEnter={expandHoverIn}
 onPointerLeave={() => { expandHoverMuted.current = false; expandHoverOut(); }}
 >
 {isFullscreen ? <Minimize2 size={20} strokeWidth={1.5} /> : <Maximize2 size={20} strokeWidth={1.5} />}
 </button>
 </LukaMenuTrigger>
 <LukaMenuContent
 align="end"
 className="la-expand-menu"
 onPointerEnter={clearExpandTimer}
 onPointerLeave={expandHoverOut}
 // Opened by hover, focus stays outside the menu: that alone doesn't close it (the pointer does)
 onFocusOutside={(e) => { if (expandHoverOpened.current) e.preventDefault(); }}
 onCloseAutoFocus={(e) => { if (expandHoverOpened.current) e.preventDefault(); expandHoverOpened.current = false; }}
 >
 <LukaMenuItem
 icon={isFullscreen ? <Minimize2 /> : <Maximize2 />}
 title={isFullscreen ? "Restore" : "Expand"}
 hint={EXPAND_KEY}
 disabled={inWs}
 onSelect={handleFullscreen}
 />
 <LukaMenuSeparator />
 <LukaMenuItem icon={<SquareArrowOutUpRight />} title="Open in new window" onSelect={handleOpenNewWindow} />
 </LukaMenuContent>
 </LukaMenu>
 );
 };
 // ⌘K / Ctrl+K opens search from anywhere in Luka (frame build)
 useEffect(() => {
 if (LUKA_EXTRAS || !open) return;
 const onKey = (e: KeyboardEvent) => {
 if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
 e.preventDefault();
 if (!searchOpen) openSearch();
 };
 window.addEventListener("keydown", onKey);
 return () => window.removeEventListener("keydown", onKey);
 });
 const shortDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
 const searchItems: LukaSearchItem[] = !LUKA_EXTRAS && searchOpen ? (() => {
 const threadAt = (id: string) => [...pinnedThreads, ...recentThreads].find((t) => t.id === id)?.lastActivityAt.getTime() ?? 0;
 const engCount = (c: string) => { const n = ENGAGEMENTS.filter((e) => e.client === c).length; return n === 0 ? "No engagements" : n === 1 ? "1 engagement" : `${n} engagements`; };
 const yearEnd = (id: string) => ENGAGEMENTS.find((e) => e.id === id)?.yearEnd || undefined;
 const recentClient: Record<string, number> = { "Northline Precision Manufacturing Inc.": 6, "Harbor Freight Logistics LLC": 50 };
 return [
 ...[...pinnedThreads, ...recentThreads].map((t): LukaSearchItem => ({ id: t.id, type: "thread", title: t.name, context: clientOfEng(t.eng) || undefined, meta: shortDate(t.lastActivityAt), at: t.lastActivityAt.getTime() })),
 ...SEARCH_WORKSPACES.map((w): LukaSearchItem => ({ id: w.id, type: "workspace", title: w.title, context: clientOfEng(w.eng) || undefined, meta: yearEnd(w.eng), at: Date.now() - w.hours * 3_600_000 })),
 ...SEARCH_ARTIFACTS.map((a): LukaSearchItem => ({ id: a.file.name, type: "artifact", title: a.file.name, context: clientOfEng(a.eng) || undefined, meta: `v${a.file.versions.length}`, sheet: a.file.type === "Excel", at: threadAt(a.thread) - 60_000 })),
 ...ENGAGEMENTS.map((e): LukaSearchItem => ({ id: e.id, type: "engagement", title: e.id, context: e.client, meta: e.yearEnd || undefined, at: e.id === "AUD-NPM-Dec312025" ? Date.now() - 5 * 3_600_000 : undefined })),
 ...lukaClients.map((c): LukaSearchItem => ({ id: c, type: "client", title: c, meta: engCount(c), at: recentClient[c] ? Date.now() - recentClient[c] * 3_600_000 : undefined })),
 ];
 })() : [];
 const openSearchItem = (it: LukaSearchItem) => {
 if (it.type === "thread") { switchTab("threads"); openThread(it.id); return; }
 if (it.type === "workspace") {
 const w = SEARCH_WORKSPACES.find((x) => x.id === it.id); if (!w) return;
 visitWorkspace({ name: clientOfEng(w.eng), code: w.eng });
 return;
 }
 if (it.type === "artifact") {
 const a = SEARCH_ARTIFACTS.find((x) => x.file.name === it.id); if (!a) return;
 switchTab("threads"); openThread(a.thread);
 window.setTimeout(() => openFilePreview({ ...a.file, engagement: `${clientOfEng(a.eng)} · ${a.eng}` }), 60);
 return;
 }
 if (it.type === "engagement") { const e = ENGAGEMENTS.find((x) => x.id === it.id); if (e) chooseEngagement(e); return; }
 setSelectedEngagement({ client: it.title, id: "", yearEnd: "", status: "Client" });
 };
 const newWorkspace = () => { leaveXeroGate(); setRailPeek(false); switchTab("workspace"); setWorkspaceEngagement(null); setShowAddEngagementModal(true); };
 const runSearchAction = (a: LukaSearchAction) => {
 if (a.id === "new-thread") { switchTab("threads"); handleNewThread(); return; }
 newWorkspace();
 };
 const askLukaFromSearch = (q: string) => {
 switchTab("threads");
 setInputValue(q);
 // Focus lands in the composer once the dialog has closed
 searchOpenerRef.current = inputRef.current;
 };
 // By client lists the clients that section's threads belong to
 const secClients = (sec: RailSec) => [...new Set((sec === "pinned" ? pinnedThreads : recentThreads).map((t) => clientOfEng(t.eng)).filter(Boolean) as string[])].sort();
 const MODE_DEF: Record<"threads" | "workspace", string> = {
 threads: "Chat and get work done across engagements",
 workspace: "Autopilot that drives an engagement to completion",
 };
 // Mode switch A: icon-only segmented toggle (Threads | Workspaces), each with its definition as the tooltip
 const renderModeSeg = () => (
 <div className="la-seg2 is-icons" role="tablist" aria-label="Luka mode">
 {MODE_TABS.map(({ id, icon: Icon }) => (
 <Tooltip key={id}>
 <TooltipTrigger asChild>
 <button type="button" role="tab" aria-selected={activeTab === id} aria-label={MODE_SHORT[id]} className={cn("la-seg2-btn", activeTab === id && "is-on")} onClick={() => switchTab(id)}>
 <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip la-tooltip-wrap"><p>{MODE_SHORT[id]}: {MODE_DEF[id].toLowerCase()}</p></TooltipContent>
 </Tooltip>
 ))}
 </div>
 );
 const renderModeTabs = () => (
 <div className="la-mode-tabs" role="tablist" aria-label="Luka mode">
 {MODE_TABS.map(({ id, icon: Icon }) => (
 <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => switchTab(id)}>
 <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
 {MODE_SHORT[id]}
 </button>
 ))}
 </div>
 );
 // Mode switch B: one compact selector (current mode name + chevron); the menu gives each mode's definition
 const renderModePick = () => (
 <LukaMenu>
 <LukaMenuTrigger asChild>
 <button type="button" className="la-mode-pick" aria-label={`Mode: ${MODE_SHORT[activeTab === "workspace" ? "workspace" : "threads"]}`}>
 <span>{MODE_SHORT[activeTab === "workspace" ? "workspace" : "threads"]}</span>
 <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
 </button>
 </LukaMenuTrigger>
 <LukaMenuContent align="start" className="la-mode-menu">
 {MODE_TABS.map(({ id }) => (
 <LukaMenuItem key={id} title={MODE_SHORT[id]} sub={MODE_DEF[id]} checked={activeTab === id} onSelect={() => switchTab(id)} />
 ))}
 </LukaMenuContent>
 </LukaMenu>
 );
 // Collapsed: only the active mode's icon; a click opens the sidebar
 const renderModeOne = () => {
 const cur = MODE_TABS.find((m) => m.id === activeTab) ?? MODE_TABS[0];
 const Icon = cur.icon;
 return (
 <div className="la-mode is-strip la-mode-one">
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-mode-btn la-nav-row is-on la-strip-only" aria-label={`${MODE_SHORT[cur.id]}. Open sidebar`} onClick={pinRailOpen}>
 <span className="la-nav-ico" aria-hidden="true"><Icon size={18} strokeWidth={1.5} /></span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>{MODE_SHORT[cur.id]}</p></TooltipContent>
 </Tooltip>
 </div>
 );
 };
 // The design system's primary button as a 32×32 icon button, filled with Luka's purple (luka-alive.css)
 const renderNewThreadBtn = () => (
 <Tooltip>
 <TooltipTrigger asChild>
 <Button type="button" variant="default" size="sm" className="la-new-c la-new-i" aria-label="New thread" onClick={handleNewThread}>
 <Plus strokeWidth={1.5} aria-hidden="true" />
 </Button>
 </TooltipTrigger>
 <TooltipContent side="bottom" align="end" sideOffset={6} className="la-tooltip"><p>New thread</p></TooltipContent>
 </Tooltip>
 );
 // Section filter (Pinned, Recents): filter and sort that section only. Opens to the right of the left panel
 // (8px outside its edge), level with the icon. Shown on hover of the heading row, always while a filter or sort is on.
 const renderSecFilter = (sec: RailSec) => {
 const f = railF[sec];
 const on = secFilterOn(sec) || secSortOn(sec);
 const name = sec === "pinned" ? "Pinned" : "Recents";
 return (
 <LukaMenu onOpenChange={(o) => {
 const btn = railFilterBtnRefs.current[sec]; const panel = btn?.closest(".la-rail, .la-fly");
 if (o && btn && panel) setRailFilterOffset(Math.round(panel.getBoundingClientRect().right - btn.getBoundingClientRect().right + 8));
 }}>
 <Tooltip>
 <TooltipTrigger asChild>
 <LukaMenuTrigger asChild>
 <button ref={(el) => { railFilterBtnRefs.current[sec] = el; }} type="button" className={cn("la-icon-btn la-filter-btn", on && "is-active")} aria-label={`Filter ${name}${on ? " (on)" : ""}`}>
 <ListFilter size={18} strokeWidth={1.5} />
 {on && <span className="la-filter-dot" aria-hidden="true" />}
 </button>
 </LukaMenuTrigger>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Filter</p></TooltipContent>
 </Tooltip>
 <LukaMenuContent side="right" align="start" sideOffset={railFilterOffset} alignOffset={-9}>
 {([7, 30] as const).map((d) => (
 <LukaMenuItem key={d} title={`Last ${d} days`} checked={f.range === d} onSelect={() => setSecF(sec, (v) => ({ range: v.range === d ? null : d }))} />
 ))}
 <LukaMenuSub>
 <LukaMenuSubTrigger title="By client" />
 <LukaMenuSubContent>
 {secClients(sec).map((c) => (
 <LukaMenuItem key={c} title={c} checked={f.client === c} onSelect={() => setSecF(sec, (v) => ({ client: v.client === c ? null : c }))} />
 ))}
 </LukaMenuSubContent>
 </LukaMenuSub>
 <LukaMenuSeparator />
 <LukaMenuSub>
 <LukaMenuSubTrigger title="Sort by" />
 <LukaMenuSubContent>
 {([["updated", "Last updated"], ["created", "Date created"], ["name", "Name"]] as const).map(([k, label]) => (
 <LukaMenuItem key={k} title={label} checked={f.sort === k} onSelect={(e) => { e.preventDefault(); setSecF(sec, () => ({ sort: k })); }} />
 ))}
 <LukaMenuSeparator />
 {([["desc", "Descending"], ["asc", "Ascending"]] as const).map(([k, label]) => (
 <LukaMenuItem key={k} title={label} checked={f.dir === k} onSelect={(e) => { e.preventDefault(); setSecF(sec, () => ({ dir: k })); }} />
 ))}
 </LukaMenuSubContent>
 </LukaMenuSub>
 <LukaMenuSeparator />
 <LukaMenuItem title="Clear filters" disabled={!on} onSelect={() => setSecF(sec, () => RAIL_F0)} />
 </LukaMenuContent>
 </LukaMenu>
 );
 };
 // Active filters as removable items under the section heading, with Clear all
 const renderSecChips = (sec: RailSec) => {
 const f = railF[sec];
 return (
 <AnimatePresence initial={false}>
 {secFilterOn(sec) && (
 <motion.div
 key={`find-${sec}`}
 className="la-find la-sec-find"
 initial={{ height: 0, opacity: 0 }}
 animate={{ height: "auto", opacity: 1 }}
 exit={{ height: 0, opacity: 0 }}
 transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.2, 0, 0, 1] }}
 >
 <div className="la-find-in">
 <div className="la-chips" role="list" aria-label={`Active ${sec === "pinned" ? "Pinned" : "Recents"} filters`}>
 {f.range && (
 <span className="la-chipf" role="listitem">
 Last {f.range} days
 <button type="button" aria-label={`Remove filter: Last ${f.range} days`} onClick={() => setSecF(sec, () => ({ range: null }))}><X size={12} strokeWidth={1.75} /></button>
 </span>
 )}
 {f.client && (
 <span className="la-chipf" role="listitem">
 <span className="truncate">{f.client}</span>
 <button type="button" aria-label={`Remove filter: ${f.client}`} onClick={() => setSecF(sec, () => ({ client: null }))}><X size={12} strokeWidth={1.75} /></button>
 </span>
 )}
 <button type="button" className="la-chips-clear" onClick={() => { setSecF(sec, () => ({ range: null, client: null })); requestAnimationFrame(() => railFilterBtnRefs.current[sec]?.focus()); }}>Clear all</button>
 </div>
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 );
 };
 // Search row: full width under the mode / New thread row, with the shortcut on the right
 const renderSearchRow = () => (
 <button type="button" className="la-search-row" aria-label="Search" aria-keyshortcuts="Meta+K Control+K" onClick={(e) => openSearch(e.currentTarget)}>
 <Search size={18} strokeWidth={1.5} aria-hidden="true" />
 <span className="la-search-row-lbl">Search</span>
 <kbd className="la-kbd" aria-hidden="true">{SEARCH_KEY}</kbd>
 </button>
 );
 // Panel top: [mode control] [New thread] on one row, then search and filter right-aligned, then the search and filter bar.
 // Mode control (dev switch): A = icon-only segmented toggle, B = one selector with a menu
 const renderPanelTop = (where: "rail" | "fly") => (
 <div className={cn("la-ptop", where === "rail" ? "la-rail-top" : "is-fly")}>
 <div className="la-ptop-row">{modeSwitch === "b" ? renderModePick() : renderModeSeg()}{renderNewThreadBtn()}</div>
 {renderSearchRow()}
 </div>
 );

 // Workspaces in the same panel: its own top (Search, New Workspace) and list (Pinned, Recents)
 const renderWorkspaceTop = (where: "rail" | "fly") => (
 <WorkspacePanelTop where={where} search={workspaceSearch} onSearch={setWorkspaceSearch} searchRef={railSearchRef} onNewWorkspace={newWorkspace} />
 );
 const renderWorkspaceList = () => (
 <WorkspacePanelList
 pinned={workspaces.pinned}
 recents={workspaces.recents}
 activeCode={workspaceEngagement?.code}
 search={workspaceSearch}
 onOpen={(workspace) => { setRailPeek(false); visitWorkspace(workspace); }}
 onTogglePin={workspaces.togglePin}
 onDelete={(workspace, row) => { delRowRef.current = row; setWorkspaceDelTarget(workspace); }}
 />
 );
 const renderStripIcon = (label: string, icon: React.ReactNode, onClick: () => void, extra?: string) => (
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className={cn("la-fly-row la-strip-only", extra)} aria-label={label} onClick={onClick}>
 <span className="la-fly-ico">{icon}</span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
 </Tooltip>
 );

 const renderModeSwitch = (where: "rail" | "strip") => (
 <div className={cn("la-mode", `is-${where}`, `is-${switchVariant.toLowerCase()}`)} role="tablist" aria-label="Luka mode">
 {MODE_TABS.map(({ id, label, icon: Icon }) => {
 const on = activeTab === id;
 const btn = (
 <button
 key={id}
 type="button"
 role="tab"
 aria-selected={on}
 aria-label={label}
 className={cn("la-mode-btn", on && "is-on")}
 onClick={() => switchTab(id)}
 >
 <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
 {switchVariant === "B" && <span className="la-mode-txt">{label}</span>}
 </button>
 );
 // Frame: Threads / Workspace are nav rows (icon + label). Collapsed, only the icon shows (unchanged);
 // hover-expanded and pinned, the label fades in once the width has settled
 if (!LUKA_EXTRAS && !(where === "strip" && isWorkspace)) {
 const row = (
 <button key={id} type="button" role="tab" aria-selected={on} aria-label={label} className={cn("la-mode-btn la-nav-row", on && "is-on")} onClick={() => switchTab(id)}>
 <span className="la-nav-ico" aria-hidden="true"><Icon size={18} strokeWidth={1.5} /></span>
 <span className="la-mode-txt la-nav-label la-fly-label">{label}</span>
 </button>
 );
 return where === "strip" ? (
 <Tooltip key={id}>
 <TooltipTrigger asChild>{row}</TooltipTrigger>
 {!railPeek && <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>}
 </Tooltip>
 ) : row;
 }
 return switchVariant === "A" ? (
 <Tooltip key={id}>
 <TooltipTrigger asChild>{btn}</TooltipTrigger>
 <TooltipContent side={where === "strip" ? "right" : "bottom"} sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
 </Tooltip>
 ) : btn;
 })}
 </div>
 );

 /* Thread name (click to rename). Frame: shown alone in the header row, with no client, ID or activity line */
 // "Audit (AUD)" → "Audit"
 const engagementTypeLabel = (id: string) => loadEngagements().find((e) => e.id === id)?.type?.replace(/\s*\(.*\)\s*$/, "") ?? "";
 // Engagement picker and accounting connection. Frame: in Luka's top bar; LUKA_EXTRAS: in the context row under it
 // Frame: the Client › Engagement breadcrumb is the selector.
 // Client → that client's engagements, plus "Client only" (search reaches other clients).
 // Engagement → switch to another engagement of the same client.
 const renderEngagementCrumb = () => {
 const sel = selectedEngagement;
 const engs = sel ? engsOfClient(sel.client) : [];
 const engLabel = sel?.id ? [engagementTypeLabel(sel.id), sel.yearEnd].filter(Boolean).join(" · ") : "No engagement";
 const isOpen = (k: "client" | "engagement") => showEngagementTray && engMenu === k;
 const wrap = engagementTrayRef.current;
 const close = (refocus: boolean) => {
 const k = engMenu;
 setShowEngagementTray(false); setEngagementSearch("");
 if (refocus) setTimeout(() => (k === "engagement" && crumbEngRef.current ? crumbEngRef.current : crumbClientRef.current)?.focus(), 0);
 // Narrow: folds back to initials once the menu closes with the pointer and focus elsewhere
 else if (wrap && !wrap.matches(":hover")) setTimeout(() => { if (!wrap.contains(document.activeElement)) setCrumbExpanded(false); }, 0);
 };
 const toggle = (k: "client" | "engagement") => (ev: React.MouseEvent) => {
 ev.stopPropagation();
 if (isOpen(k)) { close(false); return; }
 beforeClientPick.current = undefined;
 setEngMenu(k); setEngagementSearch(""); setShowEngagementTray(true);
 };
 const pick = (e: { client: string; id: string; yearEnd: string; status: string }) => { const stopped = chooseEngagement(e, beforeClientPick.current); close(!stopped); };
 const clientLevel = (client: string) => ({ client, id: "", yearEnd: "", status: "Client" });
 // Picking a client: one engagement → selected; several → the engagement menu opens; none → client level ("No engagement")
 const pickClient = (client: string) => {
 const list = engsOfClient(client);
 if (list.length === 1) { pick(list[0]); return; }
 beforeClientPick.current = settledEngagement;
 setSelectedEngagement(clientLevel(client));
 setEngagementSearch("");
 if (list.length > 1) { setEngMenu("engagement"); setShowEngagementTray(true); return; }
 close(true);
 };
 const q = engagementSearch.toLowerCase().trim();
 const found = lukaClients.filter((c) => !q || c.toLowerCase().includes(q));
 const opt = (key: string, current: boolean, icon: React.ReactNode, name: string, sub: string, onClick: () => void, extra?: string) => (
 <button key={key} type="button" role="option" aria-selected={current} className={cn("la-eng-opt", current && "is-current", extra)} onClick={onClick}>
 <span className="la-eng-ic">{icon}</span>
 <span className="la-eng-txt"><span className="la-eng-name">{name}</span>{sub && <span className="la-eng-id">{sub}</span>}</span>
 {current && <Check size={14} strokeWidth={2} className="la-eng-check" />}
 </button>
 );
 const countLabel = (n: number) => (n === 0 ? "No engagements" : n === 1 ? "1 engagement" : `${n} engagements`);
 const narrowFolded = crumbNarrow && !crumbExpanded && !!sel;
 const initials = sel ? sel.client.split(/\s+/).map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? "").filter(Boolean).slice(0, 2).join("").toUpperCase() : "";
 return (
 <div
 className={cn("la-eng la-crumb", narrowFolded && "is-folded")}
 ref={engagementTrayRef}
 onPointerEnter={() => { if (crumbFoldTimer.current) window.clearTimeout(crumbFoldTimer.current); }}
 onPointerLeave={() => {
 if (!crumbNarrow || !crumbExpanded || showEngagementTray) return;
 crumbFoldTimer.current = window.setTimeout(() => { if (!engagementTrayRef.current?.contains(document.activeElement)) setCrumbExpanded(false); }, 300);
 }}
 onBlur={(e) => { if (crumbNarrow && !showEngagementTray && !e.currentTarget.contains(e.relatedTarget as Node | null) && !e.currentTarget.matches(":hover")) setCrumbExpanded(false); }}
 >
 {narrowFolded ? (
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-crumb-initials" aria-label={`Client: ${sel!.client}. Show client and engagement`}
 onClick={() => { setCrumbExpanded(true); setTimeout(() => crumbClientRef.current?.focus(), 0); }}>
 {initials}
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip"><p>{sel!.client}</p></TooltipContent>
 </Tooltip>
 ) : (
 <div className={cn("la-eng-pick la-crumb-pill", !sel && "is-empty")} role="group" aria-label="Client and engagement">
 <Tooltip>
 <TooltipTrigger asChild>
 <button ref={crumbClientRef} type="button" className="la-crumb-seg is-client" onClick={toggle("client")}
 aria-haspopup="dialog" aria-expanded={isOpen("client")}
 aria-label={sel ? `Client: ${sel.client}, change client` : "Choose client"}
 onKeyDown={(e) => { if (e.key === "Escape" && isOpen("client")) { e.stopPropagation(); close(true); } }}>
 <span className="la-eng-pick-name">{sel?.client ?? "Choose client"}</span>
 <ChevronDown size={14} strokeWidth={1.5} className={cn("la-crumb-chev", sel && "is-narrow-only")} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip"><p>{sel?.client ?? "Choose client"}</p></TooltipContent>
 </Tooltip>
 {sel && (
 <>
 <span className="la-eng-sep" aria-hidden="true">›</span>
 <Tooltip>
 <TooltipTrigger asChild>
 <button ref={crumbEngRef} type="button" className={cn("la-crumb-seg is-eng", !sel.id && "is-none")} onClick={toggle("engagement")}
 aria-haspopup="dialog" aria-expanded={isOpen("engagement")}
 aria-label={!sel.id ? "No engagement, choose an engagement" : `Engagement: ${engagementTypeLabel(sel.id)}, year end ${sel.yearEnd}, switch engagement`}
 onKeyDown={(e) => { if (e.key === "Escape" && isOpen("engagement")) { e.stopPropagation(); close(true); } }}>
 <span className="la-eng-pick-ye">{engLabel}</span>
 <ChevronDown size={14} strokeWidth={1.5} className="la-crumb-chev" />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip"><p>{sel.id || "Client-level work, no engagement"}</p></TooltipContent>
 </Tooltip>
 </>
 )}
 </div>
 )}
 <AnimatePresence>
 {showEngagementTray && !narrowFolded && (
 <motion.div
 key={`crumb-menu-${engMenu}`}
 className="la-eng-menu la-crumb-menu"
 role="dialog"
 // The engagement menu has no search box: focus its current (or first) option so arrows, Enter and Esc work
 ref={(el: HTMLDivElement | null) => { if (el && engMenu === "engagement" && !el.contains(document.activeElement)) (el.querySelector<HTMLButtonElement>(".la-eng-opt.is-current") ?? el.querySelector<HTMLButtonElement>(".la-eng-opt"))?.focus(); }}
 aria-label={engMenu === "client" ? "Choose client" : `Choose engagement for ${sel?.client ?? ""}`}
 style={engMenu === "engagement" && crumbEngRef.current ? { left: crumbEngRef.current.offsetLeft } : undefined}
 {...lukaMenuMotion(reduceMotion)}
 onKeyDown={(e) => {
 if (e.key === "Escape") { e.stopPropagation(); close(true); return; }
 if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
 e.preventDefault();
 const opts = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(".la-eng-opt"));
 const i = opts.indexOf(document.activeElement as HTMLButtonElement);
 const next = e.key === "ArrowDown" ? Math.min(i + 1, opts.length - 1) : i - 1;
 const input = e.currentTarget.querySelector("input") as HTMLInputElement | null;
 if (next < 0) (input ?? opts[0])?.focus();
 else opts[next]?.focus();
 }}
 >
 {engMenu === "client" && (
 <label className="la-eng-search">
 <Search size={14} strokeWidth={1.5} />
 <input
 autoFocus
 value={engagementSearch}
 onChange={(e) => setEngagementSearch(e.target.value)}
 onKeyDown={(e) => { if (e.key === "Enter" && found[0]) { e.preventDefault(); pickClient(found[0]); } }}
 placeholder="Search clients"
 aria-label="Search clients"
 />
 </label>
 )}
 <div role="listbox" aria-label={engMenu === "client" ? "Clients" : `${sel?.client ?? ""} engagements`} className="la-eng-list">
 {engMenu === "client" ? (
 <>
 {found.map((c) => opt(`c-${c}`, sel?.client === c, <Building2 size={14} strokeWidth={1.5} />, c, countLabel(engsOfClient(c).length), () => pickClient(c)))}
 {found.length === 0 && <div className="la-eng-empty">No clients match “{engagementSearch.trim()}”</div>}
 </>
 ) : sel ? (
 <>
 {engs.map((e, i) => opt(`${e.id}-${i}`, sel.id === e.id, <Briefcase size={14} strokeWidth={1.5} />,
 [engagementTypeLabel(e.id) || "Engagement", e.yearEnd].filter(Boolean).join(" · "), e.id, () => pick(e)))}
 {opt("no-eng", !sel.id, <Building2 size={14} strokeWidth={1.5} />, "No engagement", "Work at client level", () => pick(clientLevel(sel.client)))}
 </>
 ) : null}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 );
 };
 const renderEngagementPicker = () => {
 if (!LUKA_EXTRAS) return renderEngagementCrumb();
 const pickBtn = (
 <button
 type="button"
 onClick={(e) => { e.stopPropagation(); setShowEngagementTray((v) => !v); }}
 className={cn("la-eng-pick", !LUKA_EXTRAS && !selectedEngagement && "is-empty")}
 aria-haspopup="listbox"
 aria-expanded={showEngagementTray}
 aria-label={selectedEngagement ? `Engagement: ${selectedEngagement.client}${!LUKA_EXTRAS && engagementTypeLabel(selectedEngagement.id) ? `, ${engagementTypeLabel(selectedEngagement.id)}` : ""}${selectedEngagement.yearEnd ? `, year end ${selectedEngagement.yearEnd}` : ""}` : "Choose engagement"}
{...(LUKA_EXTRAS ? { title: selectedEngagement ? `${selectedEngagement.client}${selectedEngagement.yearEnd ? ` · ${selectedEngagement.yearEnd}` : ""}` : undefined } : {})}
 >
 {LUKA_EXTRAS && <Briefcase size={14} strokeWidth={1.5} />}
 {!LUKA_EXTRAS ? (
 /* Frame: client and year end on one line; no ID, no "All engagements" */
 /* Frame: Client › Engagement (type · year end); the ID only in the tooltip */
 selectedEngagement ? (
 <span className="la-eng-pick-l">
 <span className="la-eng-pick-name">{selectedEngagement.client}</span>
 <span className="la-eng-sep" aria-hidden="true">›</span>
 <span className="la-eng-pick-ye">{[engagementTypeLabel(selectedEngagement.id), selectedEngagement.yearEnd].filter(Boolean).join(" · ")}</span>
 </span>
 ) : <span className="la-eng-pick-l"><span className="la-eng-pick-name">Choose engagement</span></span>
 ) : selectedEngagement ? (
 <span className="la-eng-pick-l">
 <span className="la-eng-pick-name">{selectedEngagement.client}</span>
 <span className="la-eng-pick-id">{selectedEngagement.id}</span>
 </span>
 ) : (
 <span className="la-eng-pick-l"><span className="la-eng-pick-name">All engagements</span></span>
 )}
 <ChevronDown size={14} strokeWidth={1.5} style={{ transition: "transform .2s", transform: showEngagementTray ? "rotate(180deg)" : undefined }} />
 </button>
 );
 return (
 <div className="la-eng" ref={engagementTrayRef}>
 {LUKA_EXTRAS || !selectedEngagement ? pickBtn : (
 <Tooltip>
 <TooltipTrigger asChild>{pickBtn}</TooltipTrigger>
 <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip"><p>{selectedEngagement.client} · {selectedEngagement.id}</p></TooltipContent>
 </Tooltip>
 )}
 <AnimatePresence>
 {showEngagementTray && (() => {
 const q = engagementSearch.toLowerCase().trim();
 const list = ENGAGEMENTS.filter((e) => !q || e.client.toLowerCase().includes(q) || e.id.toLowerCase().includes(q));
 const close = () => { setShowEngagementTray(false); setEngagementSearch(""); };
 const pick = (e: typeof ENGAGEMENTS[number] | null) => { if (e) chooseEngagement(e); else setSelectedEngagement(null); close(); };
 const isCurrent = (e: typeof ENGAGEMENTS[number]) => !!selectedEngagement && selectedEngagement.id === e.id && selectedEngagement.client === e.client;
 return (
 <motion.div
 key="eng-menu"
 className="la-eng-menu"
 role="dialog"
 aria-label="Choose engagement"
 initial={{ opacity: 0, y: -4 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0, y: -4 }}
 transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
 onKeyDown={(e) => {
 if (e.key === "Escape") { e.stopPropagation(); close(); return; }
 if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
 e.preventDefault();
 const opts = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(".la-eng-opt"));
 const i = opts.indexOf(document.activeElement as HTMLButtonElement);
 const next = e.key === "ArrowDown" ? Math.min(i + 1, opts.length - 1) : i - 1;
 if (next < 0) (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus();
 else opts[next]?.focus();
 }}
 >
 <label className="la-eng-search">
 <Search size={14} strokeWidth={1.5} />
 <input
 autoFocus
 value={engagementSearch}
 onChange={(e) => setEngagementSearch(e.target.value)}
 onKeyDown={(e) => { if (e.key === "Enter" && list[0]) pick(list[0]); }}
 placeholder="Search engagements"
 aria-label="Search engagements"
 />
 </label>
 <div role="listbox" aria-label="Engagements">
 {!q && (
 <button type="button" role="option" aria-selected={!selectedEngagement} className={cn("la-eng-opt la-eng-all", !selectedEngagement && "is-current")} onClick={() => pick(null)}>
 <span className="la-eng-ic"><Layers size={14} strokeWidth={1.5} /></span>
 <span className="la-eng-txt"><span className="la-eng-name">All engagements</span></span>
 {!selectedEngagement && <Check size={14} strokeWidth={2} className="la-eng-check" />}
 </button>
 )}
 <div className="la-eng-list">
 {list.map((e, i) => (
 <button
 key={`${e.id}-${i}`}
 type="button"
 role="option"
 aria-selected={isCurrent(e)}
 className={cn("la-eng-opt", isCurrent(e) && "is-current")}
 onClick={() => pick(e)}
 >
 <span className="la-eng-ic"><Building2 size={14} strokeWidth={1.5} /></span>
 <span className="la-eng-txt">
 <span className="la-eng-name">{e.client}</span>
 <span className="la-eng-id">{LUKA_EXTRAS ? e.id : e.yearEnd}</span>
 </span>
 {isCurrent(e) && <Check size={14} strokeWidth={2} className="la-eng-check" />}
 </button>
 ))}
 {list.length === 0 && <div className="la-eng-empty">No engagements match “{engagementSearch.trim()}”</div>}
 </div>
 </div>
 </motion.div>
 );
 })()}
 </AnimatePresence>
 </div>
 );
 };
 const renderConnection = () => (() => {
 const src = [...(autoFillSources ?? []), ...(pap501Sources ?? [])].join(" ").toLowerCase();
 const connRaw = selectedEngagement ? (() => { try { return localStorage.getItem(`connectors-${selectedEngagement.id}`); } catch { return null; } })() : null;
 const connApps: string[] = connRaw ? JSON.parse(connRaw) : [];
 const connStr = connApps.join(" ").toLowerCase();
 const isXero = src.includes("xero") || connStr.includes("xero");
 const isQBO = src.includes("quickbooks") || src.includes("qbo") || connStr.includes("quickbooks") || connStr.includes("qbo");
 if (!LUKA_EXTRAS) {
 // Frame: source status after Client › Engagement: Connected (logo), CSV only, or No data. Plain text, no chip.
 if (!selectedEngagement) return null;
 const st = lukaSourceStatus(selectedEngagement.client, selectedEngagement.id, isXero ? "xero" : isQBO ? "quickbooks" : null);
 const name = st === "xero" ? "Xero" : st === "quickbooks" ? "QuickBooks" : "";
 const xeroState = st === "xero" ? getXeroConnectionState(selectedEngagement.client) : null;
 const outdated = xeroState === "outdated";
 const broken = xeroState === "broken";
 const label = outdated ? "Xero needs reauthorization" : broken ? "Xero connection broken" : name ? `Connected to ${name}` : st === "csv" ? "Trial balance from CSV upload only" : "No accounting data yet";
 return (
 <Tooltip>
 <TooltipTrigger asChild>
 <span className={cn("la-src", `is-${st}`)} tabIndex={0} aria-label={`Source: ${label}`}>
 {name ? <img src={st === "xero" ? xeroIcon : quickbooksIcon} alt="" /> : st === "csv" ? <FileSpreadsheet size={16} strokeWidth={1.5} aria-hidden="true" /> : <Database size={16} strokeWidth={1.5} aria-hidden="true" />}
 <span className={cn("la-src-txt", outdated && "text-amber-700", broken && "text-destructive")}>{outdated ? "Needs reauthorization" : broken ? "Connection broken" : name ? "Connected" : st === "csv" ? "CSV only" : "No data"}</span>
 </span>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{label}</p></TooltipContent>
 </Tooltip>
 );
 }
 if (isXero) return <img src={xeroLogo} alt="Xero" className="h-[18px] w-auto object-contain shrink-0" />;
 if (isQBO) return <img src={quickbooksLogo} alt="QuickBooks" className="h-[20px] w-auto object-contain shrink-0" />;
 return null;
 })();
 const renderThreadTitle = () => !openThreadInfo ? null : (
 <>
 {editingThreadTitle ? (
 <input
 className="la-thread-title-input"
 value={threadTitleDraft}
 autoFocus
 onFocus={(e) => e.currentTarget.select()}
 onChange={(e) => setThreadTitleDraft(e.target.value)}
 onBlur={commitThreadRename}
 onKeyDown={(e) => {
 if (e.key === "Enter") { e.preventDefault(); commitThreadRename(); }
 if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setEditingThreadTitle(false); }
 }}
 aria-label="Thread name"
 maxLength={120}
 />
 ) : (
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-thread-title" onClick={startThreadRename} aria-label={`Rename thread: ${openThreadInfo.name}`}>
 <span>{openThreadInfo.name}</span>
 <Pencil size={12} strokeWidth={1.75} aria-hidden="true" />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Rename</p></TooltipContent>
 </Tooltip>
 )}
 </>
 );

 const renderRailBody = () => (
 <div className="flex flex-col h-full" style={{ width: railW - 1 }}>
 {!LUKA_EXTRAS && (isWorkspace ? renderWorkspaceTop("rail") : renderPanelTop("rail"))}
 <div className="la-rail-top" hidden={!LUKA_EXTRAS}>
 {LUKA_EXTRAS && renderModeSwitch("rail")}
 {/* LUKA_EXTRAS: thread search */}
 {LUKA_EXTRAS && (
 <label className="la-search">
 <Search size={14} strokeWidth={1.5} />
 <input
 ref={railSearchRef}
 type="text"
 placeholder="Search threads"
 aria-label="Search threads"
 value={threadSearch}
 onChange={(e) => setThreadSearch(e.target.value)}
 />
 <span className="la-keys" aria-hidden="true"><span className="la-key">⌘</span><span className="la-key">K</span></span>
 </label>
 )}
 {LUKA_EXTRAS ? (
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-btn-new" aria-label="New thread" onClick={handleNewThread}>
 <Plus size={16} strokeWidth={2} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>New thread</p></TooltipContent>
 </Tooltip>
 ) : null}
 </div>

 <div key={activeTab} className={cn("la-reel", !isWorkspace && !showAllRecents && "is-fit")} ref={reelRef} onScroll={onWorkspaceScroll}>
 {isWorkspace ? renderWorkspaceList() : renderThreadList()}
 </div>
 {!isWorkspace && renderShowMore()}

 <div className="la-rail-foot">
 {/* LUKA_EXTRAS: usage row and popover */}
 {LUKA_EXTRAS && renderUsagePopover(
 <button type="button" className="la-usage-btn" aria-label={`Usage: ${usagePct}% of firm credits used, resets ${CREDITS_RESET}`}>
 <Gauge size={16} strokeWidth={1.5} />
 <span className="la-usage-txt">
 <span className="la-usage-lbl">Usage</span>
 <span className="la-meter" aria-hidden="true"><span style={{ width: `${usagePct}%` }} /></span>
 <span className="la-usage-cap">{usagePct}% of firm credits used, resets {CREDITS_RESET}</span>
 </span>
 </button>
 )}
 {!LUKA_EXTRAS ? renderFootIcons(false) : (<>
 {false && usageVariant === "A" && renderUsageMeterA()}
 {false && usageVariant === "B" ? (
 <div className="la-settings-row">
 <button type="button" onClick={() => openSettings()}>
 <Settings size={16} strokeWidth={1.5} />Settings
 </button>
 {renderUsageGaugeB("la-usage-b")}
 </div>
 ) : (
 <button type="button" onClick={() => openSettings()}>
 <Settings size={16} strokeWidth={1.5} />Settings
 </button>
 )}
 <button type="button">
 <HelpCircle size={16} strokeWidth={1.5} />Help
 </button>
 </>)}
 </div>
 </div>
 );

 return (
 <AnimatePresence>
 {open && (
 <>
 {/* Backdrop tint — decorative only. Clicking outside never closes Luka; only Close (X) does. */}
 {!standalone && <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: isMinimized ? 0 : 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.2 }}
 className="fixed inset-0" style={{ zIndex: 45, background: "rgba(0,0,0,0.06)", pointerEvents: "none" }}
 aria-hidden="true"
 />}

 {/* Frame: holder for the Settings modal, exactly over Luka (same place, width and corners), so the modal
 and its backdrop cover Luka only and keep the platform modal's own look (outside Luka's styles) */}
 {!LUKA_EXTRAS && !standalone && (
 <motion.div
 ref={setSettingsHost}
 className="la-scroll-scope fixed z-[51] overflow-hidden"
 initial={false}
 animate={{ width: lukaWidth }}
 transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
 style={{ top: chrome.top + LUKA_GAP, right: LUKA_GAP, bottom: LUKA_GAP, borderRadius: "16px 0 0 16px", pointerEvents: settingsOpen ? undefined : "none" }}
 />
 )}

 {/* Panel */}
 <motion.div
 initial={standalone ? false : { x: "100%", opacity: 0.6 }}
 animate={
 isMinimized
 ? { x: 0, y: 24, opacity: 0, scale: 0.98, width: lukaWidth, transitionEnd: { visibility: "hidden" } }
 : { x: 0, y: 0, opacity: 1, scale: 1, visibility: "visible", width: lukaWidth }
 }
 exit={{ x: "110%", opacity: 0.6 }}
 transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
 ref={lukaRootRef}
 className={cn("luka-alive la-scroll-scope fixed z-50 flex", previewActive && "has-preview", !LUKA_EXTRAS && "la-frame", standalone && "la-standalone")}
 data-thread-name={openThreadInfo?.name ?? ""}
 style={{ top: chrome.top + LUKA_GAP, right: LUKA_GAP, bottom: LUKA_GAP, maxWidth: `calc(100vw - ${chrome.left + LUKA_GAP * 2}px)`, pointerEvents: isMinimized ? "none" : undefined, ["--la-rail-w" as string]: `${railW}px` }}
 aria-hidden={isMinimized || undefined}
 >
 {/* Left panel: one component for Threads and Workspaces */}
 {!isPostAutomation && (
 <motion.aside
 ref={railRef}
 className={cn("la-rail", railCollapsed && "is-collapsed", railLimit && "is-limit")}
 aria-label={isWorkspace ? "Workspaces" : "Thread history"}
 onPointerEnter={onRailPointerEnter}
 onPointerLeave={onRailPointerLeave}
 // Focus inside the strip opens it, except the footer icons and anything portalled out of it (the usage panel)
 onFocus={(e) => { const t = e.target as HTMLElement; if (t.matches?.(":focus-visible") && e.currentTarget.contains(t) && !t.closest?.(".la-foot-icons, .la-fly-menu, .la-strip-only")) openRailPeek(); }}
 onBlur={(e) => { if (railPeek && !e.currentTarget.contains(e.relatedTarget as Node | null)) closeRailPeek(); }}
 initial={false}
 animate={{ width: railCollapsed ? 64 : railW }}
 transition={{ duration: reduceMotion || railDragging ? 0 : 0.2, ease: [0.2, 0, 0, 1] }}
 >
 {/* Frame, pinned: drag the right edge to resize (double-click resets to 280px) */}
 {!LUKA_EXTRAS && !railCollapsed && (
 <div
 className={cn("la-split-div is-on la-rail-div", railDragging && "is-dragging", railLimit && "is-limit")}
 role="separator"
 aria-orientation="vertical"
 aria-label={railLimit ? "Release to collapse the sidebar" : "Resize sidebar"}
 aria-valuemin={RAIL_W_MIN}
 aria-valuemax={RAIL_W_MAX}
 aria-valuenow={Math.round(railW)}
 tabIndex={0}
 onPointerDown={startRailDrag}
 onKeyDown={nudgeRail}
 onDoubleClick={() => setRailWidth(RAIL_W_DEFAULT)}
 />
 )}
 {railCollapsed ? (
 /* ─── Collapsed strip: the strip itself grows into the full rail, over the chat ─── */
 <div className={cn("la-fly", railPeek && "is-open", reduceMotion && "no-motion")}>
 <div className="la-fly-top">
 {/* The panel icon is the only pin: click keeps the sidebar open; hover still opens it over the chat */}
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-strip-btn la-fly-menu la-panel-btn" aria-label="Keep sidebar open" aria-pressed={false} onClick={pinRailOpen}>
 <PanelLeft size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>Keep sidebar open</p></TooltipContent>
 </Tooltip>
 {LUKA_EXTRAS && <span className="la-fly-label la-fly-title">Threads</span>}
 </div>
 <div className="la-fly-mid">
 {LUKA_EXTRAS && renderModeSwitch("strip")}
 {/* Frame: collapsed shows the active mode's icon and New thread; hover-expanded shows the full panel top */}
 {isWorkspace && (railPeek ? renderWorkspaceTop("fly") : (<>
 {renderStripIcon("Search", <Search size={18} strokeWidth={1.5} />, focusRailSearch)}
 {renderStripIcon("New Workspace", <CirclePlus size={18} strokeWidth={1.5} />, newWorkspace, "is-new")}
 </>))}
 {!LUKA_EXTRAS && !isWorkspace && (railPeek ? renderPanelTop("fly") : (<>
 {renderModeOne()}
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-fly-row is-new la-strip-only" aria-label="New thread" onClick={handleNewThread}>
 <span className="la-fly-ico"><Plus size={18} strokeWidth={1.5} /></span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>New thread</p></TooltipContent>
 </Tooltip>
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-fly-row la-strip-only" aria-label="Search" aria-keyshortcuts="Meta+K Control+K" onClick={(e) => openSearch(e.currentTarget)}>
 <span className="la-fly-ico"><Search size={18} strokeWidth={1.5} /></span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="right" sideOffset={6} className="la-tooltip"><p>Search <span className="la-tip-kbd">{SEARCH_KEY}</span></p></TooltipContent>
 </Tooltip>
 </>))}
 {LUKA_EXTRAS && (
 <button type="button" className="la-fly-row is-new" aria-label="New thread" onClick={handleNewThread}>
 <span className="la-fly-ico"><Plus size={16} strokeWidth={1.5} /></span>
 <span className="la-fly-label">New thread</span>
 </button>
 )}
 {/* LUKA_EXTRAS: thread search (collapsed rail flyout) */}
 {LUKA_EXTRAS && (
 <div className="la-fly-row is-search">
 <button type="button" className="la-fly-ico" aria-label="Search" onClick={focusRailSearch}>
 <Search size={16} strokeWidth={1.5} />
 </button>
 <input
 ref={railSearchRef}
 className="la-fly-label"
 type="text"
 placeholder="Search threads"
 aria-label="Search threads"
 tabIndex={railPeek ? 0 : -1}
 value={threadSearch}
 onChange={(e) => setThreadSearch(e.target.value)}
 />
 </div>
 )}
 {/* Strip-only jumps: they fold away as the rail opens, so the open rail goes search → Pinned → Recents */}
 <div className="la-fly-jump">
 <button type="button" className="la-fly-row" aria-label="Pinned" tabIndex={railPeek ? -1 : 0} onClick={() => jumpToSection("pinned")}>
 <span className="la-fly-ico">{isWorkspace ? <MessagesSquare size={16} strokeWidth={1.5} /> : <Pin size={16} strokeWidth={1.5} />}</span>
 </button>
 <button type="button" className="la-fly-row" aria-label="Recents" tabIndex={railPeek ? -1 : 0} onClick={() => jumpToSection("recents")}>
 <span className="la-fly-ico">{isWorkspace ? <Building2 size={16} strokeWidth={1.5} /> : <Clock size={16} strokeWidth={1.5} />}</span>
 </button>
 </div>
 </div>
 <div key={activeTab} className={cn("la-fly-list la-fly-fade", !isWorkspace && !showAllRecents && "is-fit")} ref={flyListRef} onScroll={onWorkspaceScroll}>
 <div className="la-fly-list-in">{isWorkspace ? renderWorkspaceList() : renderThreadList()}</div>
 </div>
 {railPeek && !isWorkspace && <div className="la-fly-more">{renderShowMore()}</div>}
 <div className="la-fly-foot">
 {/* Collapsed strip: B keeps its gauge icon; A's meter needs the full menu width */}
 {!LUKA_EXTRAS && renderFootIcons(true)}
 {LUKA_EXTRAS && renderUsagePopover(
 <button type="button" className="la-fly-row" aria-label={`Usage: ${usagePct}% of firm credits used, resets ${CREDITS_RESET}`}>
 <span className="la-fly-ico"><Gauge size={16} strokeWidth={1.5} /></span>
 <span className="la-fly-label">Usage</span>
 </button>
 )}
 {LUKA_EXTRAS && (<>
 <button type="button" className="la-fly-row" aria-label="Settings" onClick={() => openSettings()}>
 <span className="la-fly-ico"><Settings size={16} strokeWidth={1.5} /></span>
 <span className="la-fly-label">Settings</span>
 </button>
 <button type="button" className="la-fly-row" aria-label="Help">
 <span className="la-fly-ico"><HelpCircle size={16} strokeWidth={1.5} /></span>
 <span className="la-fly-label">Help</span>
 </button>
 </>)}
 </div>
 </div>
 ) : (
 /* ─── Expanded rail ─── */
 renderRailBody()
 )}
 </motion.aside>
 )}

 {/* Luka window controls — far top-right of the whole window, in every view state.
 X only hides Luka; the thread and preview state stay as they are. */}
 <div className="la-winctl">
 {!standalone && <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" onClick={handleMinimize} className="la-icon-btn" aria-label={LUKA_EXTRAS ? (isMinimized ? "Restore" : "Minimize") : "Minimize Luka"}>
 <Minus size={20} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{LUKA_EXTRAS ? (isMinimized ? "Restore" : "Minimize") : "Minimize Luka"}</p></TooltipContent>
 </Tooltip>}
 {!standalone && !LUKA_EXTRAS && !isWorkspace && renderExpandControl()}
 {/* Workspaces is always expanded, so its control is off and pop out has its own button */}
 {!standalone && !LUKA_EXTRAS && isWorkspace && (<>
 <button type="button" className="la-icon-btn disabled:opacity-40" aria-label="Expand disabled in workspace" disabled>
 <Minimize2 size={20} strokeWidth={1.5} />
 </button>
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-icon-btn" aria-label="Open in new window" onClick={handleOpenNewWindow}>
 <SquareArrowOutUpRight size={20} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Open in new window</p></TooltipContent>
 </Tooltip>
 </>)}
 {!standalone && LUKA_EXTRAS && <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 onClick={activeTab === "workspace" ? undefined : handleFullscreen}
 disabled={activeTab === "workspace"}
 className={cn("la-icon-btn", isFullscreen && "is-on")}
 aria-pressed={isFullscreen}
 aria-label={activeTab === "workspace" ? "Expand disabled in workspace" : !LUKA_EXTRAS ? (isFullscreen ? "Collapse Luka" : "Expand Luka") : isFullscreen ? "Collapse" : "Expand"}
 >
 {isFullscreen ? <Minimize2 size={20} strokeWidth={1.5} /> : <Maximize2 size={20} strokeWidth={1.5} />}
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{activeTab === "workspace" ? "Expand disabled in workspace" : !LUKA_EXTRAS ? (isFullscreen ? "Collapse Luka" : "Expand Luka") : isFullscreen ? "Collapse" : "Expand"}</p></TooltipContent>
 </Tooltip>}
 {/* LUKA_EXTRAS: with a file open this opens the file in a new tab. Frame: always Luka's pop out */}
 {LUKA_EXTRAS && (!standalone || previewActive) && <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 onClick={LUKA_EXTRAS && previewActive ? popOutFile : handleOpenNewWindow}
 className="la-icon-btn"
 aria-label={!LUKA_EXTRAS ? "Pop out" : previewActive ? "Open file in new tab" : "Pop out"}
 >
 <SquareArrowOutUpRight size={20} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{!LUKA_EXTRAS ? "Pop out" : previewActive ? "Open file in new tab" : "Pop out"}</p></TooltipContent>
 </Tooltip>}
 {/* Pop-out window: no close of Luka's own; the browser window closes it */}
 {(LUKA_EXTRAS || !standalone) && <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" onClick={() => onOpenChange(false)} className="la-icon-btn" aria-label={standalone ? "Close window" : LUKA_EXTRAS ? "Close" : "Close Luka"}>
 <X size={20} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{standalone ? "Close window" : LUKA_EXTRAS ? "Close" : "Close Luka"}</p></TooltipContent>
 </Tooltip>}
 </div>
 {/* Main area */}
 <div className="la-main relative flex flex-col flex-1" style={{ minWidth: 0 }}>
 {/* Soft aurora behind the welcome screen and chat (shown via CSS :has) */}
 <div className="la-aurora" aria-hidden="true"><span /><span /><span /></div>
 {/* Luka's top bar: full width above the chat and the document panel, so it stays in every panel state */}
 <div className={cn("la-bar", isWorkspace && "is-ws")}>
 {/* Left: menu toggle */}
 <div className="la-bar-l">
 {!threadsSidebarCollapsed ? (
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-icon-btn la-panel-btn is-on" aria-label="Close sidebar" aria-pressed={true} onClick={unpinRail}>
 <PanelLeft size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Close sidebar</p></TooltipContent>
 </Tooltip>
 ) : null}
 {/* Frame: Client › Engagement, then the accounting connection. Nothing else (the window controls float on the right) */}
 {!LUKA_EXTRAS && activeTab === "threads" && (
 <div className="la-bar-ctx">
 {renderEngagementPicker()}
 {renderConnection()}
 </div>
 )}
 </div>

 {/* Workspaces: labelled Threads / Workspaces toggle, as on the platform (Threads keeps its own in the left panel) */}
 {isWorkspace ? renderModeTabs() : <span aria-hidden="true" />}

 {/* Spacer: Luka's window controls float over this corner (see .la-winctl) */}
 <div className="la-bar-r">
 {/* LUKA_EXTRAS: reopen a file from the top bar. Frame: the top bar holds only Luka's controls */}
 {LUKA_EXTRAS && !previewActive && activeTab === "threads" && threadFiles.length > 0 && (
 threadFiles.length === 1 ? (
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-icon-btn" aria-label="Show preview" onClick={() => reopenFile(threadFiles[0])}>
 <PanelRight size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Show preview</p></TooltipContent>
 </Tooltip>
 ) : (
 <LukaMenu>
 <Tooltip>
 <TooltipTrigger asChild>
 <LukaMenuTrigger asChild>
 <button type="button" className="la-icon-btn" aria-label="Show preview">
 <PanelRight size={16} strokeWidth={1.5} />
 </button>
 </LukaMenuTrigger>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Show preview</p></TooltipContent>
 </Tooltip>
 <LukaMenuContent align="end" className="la-file-pick-menu">
 {threadFiles.map((file) => {
 const ver = lastViewedFile?.name === file.name ? lastViewedFile.version : 0;
 return (
 <LukaMenuItem key={file.name} icon={/\.xlsx?$/i.test(file.name) ? <FileSpreadsheet /> : <FileText />} title={file.name} hint={versionsOf(file)[ver]} onSelect={() => reopenFile(file)} />
 );
 })}
 </LukaMenuContent>
 </LukaMenu>
 )
 )}
 {/* Frame: Share, a divider, then the window group (floats over the spacer) */}
 {!LUKA_EXTRAS && (
 <div className="la-bar-acts">
 {shareOn && activeTab === "threads" && openThreadInfo && (<>
 <ShareThread threadName={openThreadInfo.name} />
 {/* The pop-out window has no window controls (the browser window closes it): no divider */}
 {!standalone && <span className="la-bar-div" aria-hidden="true" />}
 </>)}
 </div>
 )}
 {(LUKA_EXTRAS ? !previewActive && !detailsOpen : !standalone) && <span className="la-winctl-space" aria-hidden="true" />}
 </div>
 </div>
 <div className="la-body">
 {/* Chat column — shrinks to 40% when doc viewer is open */}
 <div
 ref={chatColRef}
 className={cn("relative flex flex-col min-h-0", pbcViewingDoc ? "w-[40%] border-r shrink-0" : filePreview ? "la-chat-col shrink-0" : "flex-1 min-w-0", !pbcViewingDoc && LUKA_EXTRAS && (filePreview || detailsOpen) && previewView !== "focus" && "has-min")}
 style={
 pbcViewingDoc
 ? { borderColor: "var(--la-line)" }
 : filePreview
 ? {
 width: previewView === "focus" ? "0%" : previewView === "split" ? (LUKA_EXTRAS ? `${splitChatPct}%` : `clamp(min(360px, 100% - 321px), ${splitChatPct}%, 100% - 321px)`) : previewView === "tab" ? "calc(100% - 44px)" : detailsOpen ? "calc(100% - 320px)" : "100%",
 transition: splitDragging || reduceMotion ? "none" : "width 200ms cubic-bezier(0.2, 0, 0, 1)",
 }
 : undefined
 }
 aria-hidden={(filePreview && previewView === "focus") || undefined}
 {...(filePreview && previewView === "focus" ? { inert: "" } : {})}
 >



 {activeTab === "threads" ? (
 <>
 {/* Context bar */}
 <div className="la-sub">
 {LUKA_EXTRAS && renderEngagementPicker()}
 {/* Thread title and meta line (extras). Frame: the name sits alone in the header row above */}
 {LUKA_EXTRAS && openThreadInfo && (
 <div className="la-thread-head">
 {renderThreadTitle()}
 <div className="la-thread-meta">
 {[
 (railThread?.eng ? ENGAGEMENTS.find((e) => e.id === railThread.eng)?.client : selectedEngagement?.client),
 railThread?.eng || selectedEngagement?.id,
 `Last activity ${formatRelative(openThreadInfo.lastActivityAt)}`]
 .filter(Boolean)
 .join(" · ")}
 </div>
 </div>
 )}
 {LUKA_EXTRAS && renderConnection()}
 
 {/* Minimized activity badge */}
 {(activeFlow === "account-reconciliation" || activeFlow === "tax-payable") && activityMinimized && (
 <div className="ml-auto">
 <LukaActivityPanel
 entries={activityEntries}
 isProcessing={isActivityProcessing}
 minimized={true}
 onToggleMinimize={() => setActivityMinimized(false)}
 />
 </div>
 )}
 {/* LUKA_EXTRAS: thread Details button */}
 {LUKA_EXTRAS && openThreadInfo && (
 <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 className={cn("la-icon-btn la-details-btn", detailsOpen && "is-on")}
 aria-label="Details"
 aria-expanded={detailsOpen}
 aria-controls="la-details-sheet"
 onClick={() => (detailsOpen ? closeDetails() : openDetails())}
 >
 <Info size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Details</p></TooltipContent>
 </Tooltip>
 )}
 </div>

 {/* Enhanced Prompt Banner — sticky at top of chat area */}
 <AnimatePresence>
 {(enhancedPrompt || isEnhancing) && (
 <motion.div
 initial={{ opacity: 0, y: -8, height: 0 }}
 animate={{ opacity: 1, y: 0, height: "auto" }}
 exit={{ opacity: 0, y: -8, height: 0 }}
 transition={{ type: "spring", damping: 24, stiffness: 320 }}
 className="border-b overflow-hidden"
 style={{
 borderColor: "hsl(var(--border))",
 background: "linear-gradient(135deg, hsl(270 65% 55% / 0.04), hsl(207 71% 38% / 0.04))",
 }}
 >
 <div className="px-4 py-3 flex items-start gap-3">
 <div
 className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
 style={{
 background: "linear-gradient(135deg, hsl(270 65% 55%), hsl(207 71% 38%))",
 boxShadow: "0 2px 8px hsl(270 65% 55% / 0.25)",
 }}
 >
 {isEnhancing ? (
 <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}>
 <Loader2 size={14} className="text-white" />
 </motion.div>
 ) : (
 <Wand2 size={14} className="text-white" />
 )}
 </div>
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-2 mb-1">
 <span
 className="text-[10px] font-bold uppercase tracking-wider"
 style={{ color: "hsl(270 65% 45%)", fontFamily: "'Rajdhani', sans-serif", letterSpacing: "0.08em" }}
 >
 {isEnhancing ? "Enhancing prompt…" : "Enhanced by Luka"}
 </span>
 {enhanceCount > 0 && !isEnhancing && (
 <span
 className="text-[9px] font-bold px-1.5 rounded-md"
 style={{
 background: "hsl(270 65% 55%)",
 color: "white",
 height: 14,
 lineHeight: "14px",
 }}
 >
 v{enhanceCount}
 </span>
 )}
 </div>
 {isEnhancing ? (
 <div className="flex gap-1.5">
 {[0, 1, 2].map((i) => (
 <motion.div
 key={i}
 className="h-2 rounded-full"
 style={{ background: "hsl(270 65% 55% / 0.25)", flex: i === 1 ? 2 : 1 }}
 animate={{ opacity: [0.3, 0.9, 0.3] }}
 transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
 />
 ))}
 </div>
 ) : (
 <p className="text-[12.5px] leading-relaxed text-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>
 {enhancedPrompt}
 </p>
 )}
 </div>
 {!isEnhancing && enhancedPrompt && (
 <div className="flex items-center gap-1.5 shrink-0">
 <motion.button
 whileHover={{ scale: 1.04 }}
 whileTap={{ scale: 0.96 }}
 onClick={handleReplaceWithEnhanced}
 className="inline-flex items-center gap-1.5 px-3 h-7 rounded-lg text-[11px] font-semibold cursor-pointer"
 style={{
 background: "linear-gradient(135deg, hsl(270 65% 55%), hsl(207 71% 38%))",
 color: "white",
 boxShadow: "0 2px 6px hsl(270 65% 55% / 0.3)",
 }}
 >
 <Check size={12} strokeWidth={2.5} />
 Replace
 </motion.button>
 <LukaTip label="Dismiss">
 <motion.button
 whileHover={{ scale: 1.08, backgroundColor: "hsl(var(--muted) / 0.7)" }}
 whileTap={{ scale: 0.92 }}
 onClick={handleDismissEnhanced}
 className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
 style={{ color: "hsl(var(--muted-foreground))" }}
 aria-label="Dismiss"
 >
 <X size={13} />
 </motion.button>
 </LukaTip>
 </div>
 )}
 </div>
 </motion.div>
 )}
 </AnimatePresence>

 {/* Chat body */}
 <div className="relative flex-1 flex flex-col overflow-hidden">
 {activeFlow === "account-reconciliation" ? (
 <>
 <ReconciliationFlow onActivity={handleActivityUpdate} activityMinimized={activityMinimized} />
 {!activityMinimized && (
 <LukaActivityPanel
 entries={activityEntries}
 isProcessing={isActivityProcessing}
 minimized={false}
 onToggleMinimize={() => setActivityMinimized(true)}
 />
 )}
 </>
 ) : activeFlow === "tax-payable" ? (
 <>
 <TaxPayableFlow onActivity={handleActivityUpdate} activityMinimized={activityMinimized} />
 {!activityMinimized && (
 <LukaActivityPanel
 entries={activityEntries}
 isProcessing={isActivityProcessing}
 minimized={false}
 onToggleMinimize={() => setActivityMinimized(true)}
 />
 )}
 </>
 ) : activeFlow === "form-command" && activeFormCommand ? (
 <FormCommandFlow
 formCommand={activeFormCommand}
 phase={formCommandPhase}
 connectedSources={connectors.filter(c => c.connected).map(c => c.name)}
 uploadedFile={uploadedFile}
 engagement={selectedEngagement}
 onUpload={(fileName) => {
 setUploadedFile(fileName);
 setFormCommandPhase("scraping");
 window.setTimeout(() => setFormCommandPhase("preview"), 2500);
 }}
 onPopulate={() => {
 window.dispatchEvent(new CustomEvent("luka-populate-form", {
 detail: { formKey: activeFormCommand.formKey, engagementId: currentEngagementId },
 }));
 onOpenChange(false);
 }}
 onBack={() => {
 setActiveFlow(null);
 setActiveFormCommand(null);
 setFormCommandPhase("idle");
 setUploadedFile(null);
 setIsFullscreen(false);
 }}
 />
 ) : activeFlow === "pbc-request" && pbcThreadId ? (
 <PBCRequestFlow
 engagementId={selectedEngagement?.id ?? "default"}
 clientName={selectedEngagement?.client ?? ""}
 yearEnd={selectedEngagement?.yearEnd ?? ""}
 threadId={pbcThreadId}
 initialPhase={pbcInitialPhase as Parameters<typeof PBCRequestFlow>[0]['initialPhase']}
 initialWpNumbers={pbcInitialWpNumbers}
 initialTemplateId={pbcInitialTemplateId}
 initialDocContent={pbcDocContent || undefined}
 onViewDoc={(content, templateLabel) => {
 setPBCDocContent(content);
 setPBCDocHtml(null);
 setPBCEditing(false);
 setPBCEditDirty(false);
 setPBCViewingDoc({ templateLabel });
 setIsFullscreen(true);
 }}
 onSentToPortal={() => {
 // global notification dispatched inside PBCRequestFlow
 }}
 onApplyResponses={(responses) => {
 window.dispatchEvent(new CustomEvent("pbc-apply-responses", { detail: responses }));
 }}
 />
 ) : allTemplateSummary ? (
 /* ── All-templates post-fill summary ── */
 <div className="flex flex-col items-center px-6 pt-6 pb-6 min-h-[60vh] overflow-y-auto">
 <div className="mb-3 flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4]"><LukaIcon size={22} /></div>
 {allTemplateSummary.engagementLabel && <p className="text-xs font-medium text-muted-foreground mb-1 text-center tracking-wide uppercase">{allTemplateSummary.engagementLabel}</p>}
 <h2 className="text-lg font-semibold text-foreground mb-1 text-center">All Templates Auto-filled</h2>
 <p className="text-sm text-muted-foreground text-center mb-4 max-w-[320px]">Luka filled <span className="font-semibold text-foreground">{allTemplateSummary.totalFilled}</span> of <span className="font-semibold text-foreground">{allTemplateSummary.totalFields}</span> fields across <span className="font-semibold text-foreground">{allTemplateSummary.templates.length}</span> template{allTemplateSummary.templates.length !== 1 ? 's' : ''} ({Math.round(allTemplateSummary.totalFilled / Math.max(allTemplateSummary.totalFields, 1) * 100)}%).</p>
 <div className="w-full max-w-[320px] h-2 rounded-full bg-muted mb-4 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#8649F1] to-[#2355A4]" style={{ width: `${Math.round(allTemplateSummary.totalFilled / Math.max(allTemplateSummary.totalFields, 1) * 100)}%` }} /></div>
 <div className="w-full max-w-[340px] rounded-[10px] border border-border bg-muted/30 px-4 py-3 mb-5">
 <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Template breakdown</p>
 <ScrollArea className="max-h-[360px]">
 <div className="space-y-3 pr-1">
 {(() => {
 const SECTION_LABELS: Record<string, string> = { CO: 'Client Onboarding', PL: 'Planning', DO: 'Documents', TB: 'Trial Balance & Adjusting Entries', RA: 'Risk Assessment', RP: 'Response to Assessed Risks', PR: 'Procedures', FS: 'Financial Statements', SO: 'Completion & Signoffs' };
 const SECTION_ORDER = ['CO','PL','DO','TB','RA','RP','PR','FS','SO'];
 const grouped: Record<string, typeof allTemplateSummary.templates> = {};
 const ungrouped: typeof allTemplateSummary.templates = [];
 for (const t of allTemplateSummary.templates) { if (t.section) { (grouped[t.section] = grouped[t.section] || []).push(t); } else { ungrouped.push(t); } }
 const sections = SECTION_ORDER.filter(s => grouped[s]);
 return (<>{sections.map(sectionCode => (<div key={sectionCode}><div className="flex items-center gap-1.5 mb-1.5"><span className="text-[10px] font-bold text-muted-foreground font-mono">{sectionCode}</span><span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{SECTION_LABELS[sectionCode]}</span></div><div className="pl-3 space-y-1 border-l border-border/60">{grouped[sectionCode].map((t, i) => (<div key={i} className="flex items-start gap-2 py-0.5"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />{t.code && <span className="text-[10px] font-bold text-muted-foreground font-mono shrink-0 mt-0.5">{t.code}</span>}<span className="text-sm text-foreground flex-1 min-w-0 break-words leading-snug">{t.name}</span><span className="text-xs text-muted-foreground shrink-0 tabular-nums">{t.filledCount}/{t.totalCount}</span></div>))}</div></div>))}{ungrouped.map((t, i) => (<div key={`ung-${i}`} className="flex items-start gap-2 py-0.5"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />{t.code && <span className="text-[10px] font-bold text-muted-foreground font-mono shrink-0 mt-0.5">{t.code}</span>}<span className="text-sm text-foreground flex-1 min-w-0 break-words leading-snug">{t.name}</span><span className="text-xs text-muted-foreground shrink-0 tabular-nums">{t.filledCount}/{t.totalCount}</span></div>))}</>);
 })()}
 </div>
 </ScrollArea>
 </div>
 <div className="flex flex-col items-center gap-2.5 w-full max-w-[320px]">
 {allTemplateSummary.templates.some(t => (t.totalCount - t.filledCount) > 0) && (<button onClick={() => onOpenChange(false)} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md">Review {allTemplateSummary.templates.reduce((s, t) => s + Math.max(0, t.totalCount - t.filledCount), 0)} flagged items</button>)}
 <button onClick={() => onOpenEngagementSheet?.()} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold border border-primary/40 text-primary hover:bg-primary/5 transition-colors">View engagement overview</button>
 <button onClick={() => onOpenChange(false)} className="text-xs text-muted-foreground hover:text-foreground transition-colors">Back to checklist</button>
 </div>

 {/* ── Client delivery section ── */}
 <div className="w-full max-w-[320px] mt-4">
 <div className="flex items-center gap-2 mb-3">
 <div className="flex-1 h-px bg-border" />
 <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Next step</span>
 <div className="flex-1 h-px bg-border" />
 </div>
 <p className="text-xs text-muted-foreground text-center mb-3 leading-relaxed">
 Luka can automatically deliver required letters and documents to your client via their portal or mobile app.
 </p>
 <div className="flex flex-col gap-2">
 <button
 onClick={() => { /* portal delivery — stub */ }}
 className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md"
 >
 <Globe className="h-4 w-4" />
 Send to Client Portal
 </button>
 <button
 onClick={() => { /* mobile app delivery — stub */ }}
 className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold border border-border text-foreground hover:bg-muted/50 transition-colors"
 >
 <Smartphone className="h-4 w-4" />
 Send to Client App
 </button>
 <p className="text-[10px] text-muted-foreground text-center mt-1">
 Documents are encrypted in transit and require client authentication.
 </p>
 </div>
 </div>
 </div>
 ) : summaryMode && fillSummary ? (
 /* ── Single checklist fill summary ── */
 <div className="flex flex-col items-center px-8 pt-8 pb-6 min-h-[60vh] overflow-y-auto">
 <div className="mb-4 flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4]"><LukaIcon size={22} /></div>
 <h2 className="text-lg font-semibold text-foreground mb-1 text-center">Auto-fill Complete</h2>
 <p className="text-sm text-muted-foreground text-center mb-5 max-w-[320px]">Luka filled <span className="font-semibold text-foreground">{fillSummary.filledCount}</span> of <span className="font-semibold text-foreground">{fillSummary.totalCount}</span> fields ({Math.round(fillSummary.filledCount / Math.max(fillSummary.totalCount, 1) * 100)}%).</p>
 <div className="w-full max-w-[320px] h-2 rounded-full bg-muted mb-5 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#8649F1] to-[#2355A4]" style={{ width: `${Math.round(fillSummary.filledCount / Math.max(fillSummary.totalCount, 1) * 100)}%` }} /></div>
 <div className="w-full max-w-[320px] rounded-[10px] border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 px-4 py-3 mb-4"><div className="flex items-center gap-2 mb-1"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /><span className="text-sm font-semibold text-green-700 dark:text-green-400">{fillSummary.filledCount} fields auto-filled by Luka</span></div><p className="text-xs text-green-700/70 dark:text-green-400/70 pl-6">Responses populated from connected sources and prior year files.</p></div>
 {fillSummary.skippedItems.length > 0 && (<div className="w-full max-w-[320px] rounded-[10px] border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 mb-5"><div className="flex items-center gap-2 mb-2"><span className="text-amber-500 text-base">△</span><span className="text-sm font-semibold text-amber-700 dark:text-amber-400">{fillSummary.skippedItems.length} items need your review</span></div><ScrollArea className="max-h-[200px]"><div className="space-y-2">{fillSummary.skippedItems.map((item, i) => (<div key={i} className="pl-1"><p className="text-xs font-medium text-amber-700/80 dark:text-amber-400/80">{item.sectionTitle}</p><p className="text-xs text-amber-700/60 dark:text-amber-400/60 truncate">{item.questionText || '(question)'}</p></div>))}</div></ScrollArea></div>)}
 <div className="flex flex-col items-center gap-2.5 w-full max-w-[320px]">
 {nextChecklistLabel && <button onClick={() => { onNavigateNext?.(); onOpenChange(false); }} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md"><ArrowRight className="h-4 w-4" />Next → {nextChecklistLabel}</button>}
 <button onClick={() => onOpenChange(false)} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold border border-primary/40 text-primary hover:bg-primary/5 transition-colors">Back to checklist</button>
 </div>
 </div>
 ) : engagementOverviewMode ? (
 /* ── Engagement overview mode ── */
 <div className="flex flex-col items-center px-8 pt-8 pb-6 min-h-[60vh] overflow-y-auto">
 <div className="mb-5 flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4]"><LukaIcon size={22} /></div>
 {engagementLabel && <p className="text-xs font-medium text-muted-foreground mb-1 text-center tracking-wide uppercase">{engagementLabel}</p>}
 <h2 className="text-lg font-semibold text-foreground mb-1 text-center">Engagement Auto-fill Plan</h2>
 <p className="text-sm text-muted-foreground text-center mb-5 max-w-[340px]">Select sections to fill and start Luka's engagement-wide auto-fill.</p>
 <div className="w-full max-w-[380px] space-y-1.5 mb-5">
 {ENGAGEMENT_SECTIONS.map((section, idx) => (
 <div key={section.code}>
 <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 border border-border bg-card">
 <span className={cn("text-[11px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0", SECTION_BADGE_COLORS[section.code])}>{section.code}</span>
 <div className="flex-1 min-w-0"><div className="flex items-center justify-between gap-2"><span className="text-sm font-medium text-foreground truncate">{section.label}</span><span className="text-xs text-muted-foreground shrink-0">{section.forms} forms</span></div><div className="mt-1 flex items-center gap-2"><div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#8649F1] to-[#2355A4]" style={{ width: `${section.estimatedPct}%` }} /></div><span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">~{section.estimatedPct}%</span></div></div>
 </div>
 {idx < ENGAGEMENT_SECTIONS.length - 1 && <div className="flex justify-center py-0.5"><ArrowRight className="h-3 w-3 text-muted-foreground/40 rotate-90" /></div>}
 </div>
 ))}
 </div>
 <p className="text-xs text-muted-foreground mb-5 text-center max-w-[340px] leading-relaxed">Luka fills each field one by one with citations from connected sources. Items requiring professional judgment stay flagged for review.</p>
 <div className="flex flex-col items-center gap-2.5 w-full max-w-[380px]">
 <button onClick={() => onAutoFillAll?.()} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md"><Zap className="h-4 w-4 text-white fill-white" strokeWidth={0} />Auto-fill entire engagement</button>
 <button onClick={() => onStartSectionBySection?.()} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold border border-primary/40 text-primary hover:bg-primary/5 transition-colors">Start section by section</button>
 </div>
 </div>
 ) : pap501Mode ? (
 /* ── PAP 501 workspace-style generation / regeneration view ── */
 <div className="flex-1 flex flex-col overflow-y-auto">
 <div className="w-full max-w-[640px] mx-auto px-6 py-7">

 {/* ── Source selection (new generation only) ── */}
 {pap501Phase === 'source-select' && !pap501IsRegenerate && (
 <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
 <div className="flex items-start gap-3 mb-6">
 <div className="shrink-0 w-8 h-8 flex items-center justify-center">
 <LukaIcon size={32} animated />
 </div>
 <div className="flex-1 min-w-0 pt-0.5">
 <span className="text-[15px] leading-relaxed" style={{ color: "hsl(222 35% 16%)", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
 How would you like to generate the PAP 501 worksheet?
 </span>
 <p className="text-sm text-muted-foreground mt-0.5">Choose your data source to begin the preliminary analytical procedures.</p>
 </div>
 </div>
 <div className="ml-11 grid grid-cols-2 gap-3 mb-6">
 {/* Connected data option */}
 <button
 onClick={() => setPap501SourceType('connected')}
 className="text-left rounded-xl border p-4 transition-all"
 style={{
 borderColor: pap501SourceType === 'connected' ? 'hsl(265 65% 58%)' : 'hsl(220 20% 88%)',
 background: pap501SourceType === 'connected' ? 'hsl(265 65% 58% / 0.06)' : 'hsl(220 20% 98%)',
 boxShadow: pap501SourceType === 'connected' ? '0 0 0 2px hsl(265 65% 58% / 0.18)' : 'none',
 }}
 >
 <div className="flex items-center gap-2 mb-2">
 {(pap501Sources ?? []).join(' ').toLowerCase().includes('xero')
 ? <img src={xeroLogo} alt="Xero" className="h-5 w-auto object-contain" />
 : (pap501Sources ?? []).join(' ').toLowerCase().includes('quickbooks')
 ? <img src={quickbooksLogo} alt="QuickBooks" className="h-5 w-auto object-contain" />
 : <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />}
 {pap501SourceType === 'connected' && <Check size={14} className="ml-auto" style={{ color: 'hsl(265 65% 58%)' }} />}
 </div>
 <p className="text-sm font-semibold text-foreground">Use connected data</p>
 <p className="text-xs text-muted-foreground mt-0.5">{(pap501Sources ?? ['Accounting system', 'Predecessor file']).join(' · ')}</p>
 </button>
 {/* Upload option */}
 <button
 onClick={() => setPap501SourceType('upload')}
 className="text-left rounded-xl border p-4 transition-all"
 style={{
 borderColor: pap501SourceType === 'upload' ? 'hsl(265 65% 58%)' : 'hsl(220 20% 88%)',
 background: pap501SourceType === 'upload' ? 'hsl(265 65% 58% / 0.06)' : 'hsl(220 20% 98%)',
 boxShadow: pap501SourceType === 'upload' ? '0 0 0 2px hsl(265 65% 58% / 0.18)' : 'none',
 }}
 >
 <div className="flex items-center gap-2 mb-2">
 <Upload className="h-5 w-5 text-muted-foreground" />
 {pap501SourceType === 'upload' && <Check size={14} className="ml-auto" style={{ color: 'hsl(265 65% 58%)' }} />}
 </div>
 <p className="text-sm font-semibold text-foreground">Upload trial balance</p>
 <p className="text-xs text-muted-foreground mt-0.5">Excel or CSV · 1–3 years</p>
 </button>
 </div>
 <div className="ml-11">
 <button
 disabled={!pap501SourceType}
 onClick={() => {
 if (pap501SourceType === 'upload') {
 setPap501Phase('upload');
 } else {
 setPap501Phase('analyzing');
 pap501AnalyzingTimerRef.current = window.setTimeout(() => setPap501Phase('artifact'), 2500);
 }
 }}
 className="inline-flex items-center gap-1.5 h-8 px-4 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-40"
 style={{ background: 'linear-gradient(135deg, #8649F1, #2355A4)' }}
 >
 Continue <ArrowRight size={14} />
 </button>
 </div>
 </motion.div>
 )}

 {/* ── Upload phase ── */}
 {pap501Phase === 'upload' && (
 <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
 <div className="flex items-start gap-3 mb-6">
 <div className="shrink-0 w-8 h-8 flex items-center justify-center">
 <LukaIcon size={32} />
 </div>
 <div className="flex-1 min-w-0 pt-0.5">
 <span className="text-[15px] leading-relaxed" style={{ color: "hsl(222 35% 16%)", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
 Upload your trial balance files
 </span>
 <p className="text-sm text-muted-foreground mt-0.5">Minimum 2 years required. Upload one file per year (Excel or CSV).</p>
 </div>
 </div>
 <div className="ml-11 space-y-3 mb-6">
 {([
 { key: 'year1' as const, label: 'Current year', required: true },
 { key: 'year2' as const, label: 'Prior year (Year −1)', required: true },
 { key: 'year3' as const, label: '2 years prior (Year −2)', required: false },
 ] as const).map(({ key, label, required }) => {
 const file = pap501Files[key];
 return (
 <div key={key}>
 <div className="flex items-center gap-1.5 mb-1.5">
 <span className="text-xs font-semibold text-foreground">{label}</span>
 {required && <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'hsl(265 65% 58% / 0.1)', color: 'hsl(265 65% 48%)' }}>Required</span>}
 {!required && <span className="text-[10px] text-muted-foreground">Optional</span>}
 </div>
 <label
 className="flex items-center gap-3 w-full rounded-lg border px-4 py-3 cursor-pointer transition-all"
 style={{
 borderColor: file ? 'hsl(142 60% 45%)' : 'hsl(220 20% 88%)',
 background: file ? 'hsl(142 60% 45% / 0.05)' : 'hsl(220 20% 98%)',
 borderStyle: file ? 'solid' : 'dashed',
 }}
 >
 <input
 type="file"
 accept=".xlsx,.xls,.csv"
 className="sr-only"
 onChange={(e) => {
 const f = e.target.files?.[0] ?? null;
 setPap501Files(prev => ({ ...prev, [key]: f }));
 e.target.value = '';
 }}
 />
 {file
 ? <><CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'hsl(142 60% 45%)' }} /><span className="text-sm font-medium text-foreground truncate flex-1">{file.name}</span><span className="text-xs text-muted-foreground shrink-0">{(file.size / 1024).toFixed(0)} KB</span></>
 : <><Upload className="h-4 w-4 text-muted-foreground shrink-0" /><span className="text-sm text-muted-foreground">Drop file here or click to upload</span></>
 }
 </label>
 </div>
 );
 })}
 </div>
 <div className="ml-11 flex items-center gap-2">
 <button
 onClick={() => setPap501Phase('source-select')}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium border text-muted-foreground hover:bg-muted/50 transition-colors"
 style={{ borderColor: 'hsl(220 20% 88%)' }}
 >
 ← Back
 </button>
 <button
 disabled={!pap501Files.year1 || !pap501Files.year2}
 onClick={() => {
 setPap501Phase('analyzing');
 pap501AnalyzingTimerRef.current = window.setTimeout(() => setPap501Phase('artifact'), 3000);
 }}
 className="inline-flex items-center gap-1.5 h-8 px-4 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-40"
 style={{ background: 'linear-gradient(135deg, #8649F1, #2355A4)' }}
 >
 Generate <ArrowRight size={14} />
 </button>
 {(!pap501Files.year1 || !pap501Files.year2) && (
 <span className="text-xs text-muted-foreground">Upload at least 2 years to continue</span>
 )}
 </div>
 </motion.div>
 )}

 {/* Regenerate: prior thread context */}
 {pap501IsRegenerate && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 className="mb-6"
 >
 {/* Previous generation (muted) */}
 <div className="flex items-start gap-3 opacity-40 mb-1">
 <div className="shrink-0 w-8 h-8 flex items-center justify-center">
 <LukaIcon size={32} />
 </div>
 <div className="flex-1 min-w-0 pt-1.5">
 <p className="text-sm" style={{ color: "hsl(222 35% 16%)", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
 PAP 501 worksheet generated
 </p>
 <div className="mt-2 flex items-center gap-2.5 rounded-lg border px-3 py-2" style={{ borderColor: "hsl(220 20% 88%)", background: "hsl(220 20% 97%)" }}>
 <FileSpreadsheet className="h-4 w-4 text-green-600 shrink-0" />
 <span className="text-xs text-muted-foreground truncate">501 Worksheet - Preliminary Analytical Procedures.xlsm</span>
 </div>
 </div>
 </div>
 {/* Divider */}
 <div className="ml-11 flex items-center gap-2 my-4">
 <div className="flex-1 h-px" style={{ background: "hsl(220 20% 90%)" }} />
 <span className="text-[11px] font-medium" style={{ color: "hsl(222 20% 55%)" }}>New request</span>
 <div className="flex-1 h-px" style={{ background: "hsl(220 20% 90%)" }} />
 </div>
 {/* User regenerate message */}
 <div className="ml-11 flex items-center gap-2 mb-6">
 <span
 className="w-2 h-2 rounded-full shrink-0"
 style={{ background: "hsl(265 65% 58%)" }}
 />
 <span className="text-sm font-medium" style={{ color: "hsl(222 30% 22%)" }}>
 Regenerate: check for updated figures
 </span>
 </div>
 </motion.div>
 )}

 {/* ── Analyzing + artifact (only shown in analyzing/artifact phases) ── */}
 {(pap501Phase === 'analyzing' || pap501Phase === 'artifact') && (<>

 {/* Luka icon + status header */}
 <div className="flex items-start gap-3 mb-5">
 <div className="shrink-0 w-8 h-8 flex items-center justify-center">
 <LukaIcon size={pap501Phase === 'artifact' ? 32 : 44} animated={pap501Phase !== 'artifact'} />
 </div>
 <div className="flex-1 min-w-0 pt-0.5">
 <div className="flex items-center gap-2">
 <span
 className="text-[15px] leading-relaxed"
 style={{ color: "hsl(222 35% 16%)", fontFamily: "'DM Sans', system-ui, sans-serif" }}
 >
 {pap501Phase === 'artifact'
 ? (pap501IsRegenerate ? 'Updated PAP 501 ready for review' : 'PAP 501 worksheet ready for review')
 : (pap501IsRegenerate ? 'Checking for updated figures' : 'Analyzing sources for PAP 501 - Preliminary Analytical Procedures')}
 </span>
 {pap501Phase !== 'artifact' && (
 <span className="flex items-center gap-1 shrink-0">
 {[0, 1, 2].map((i) => (
 <motion.span
 key={i}
 className="w-1.5 h-1.5 rounded-full"
 style={{ background: "hsl(265 75% 60%)" }}
 animate={{ opacity: [0.3, 1, 0.3] }}
 transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.25 }}
 />
 ))}
 </span>
 )}
 </div>
 {pap501Phase === 'artifact' && (
 <p className="text-sm text-muted-foreground mt-0.5">
 {pap501IsRegenerate
 ? `Compared against ${(pap501Sources ?? ['Xero connection', 'Predecessor file']).join(' and ')}: figures updated.`
 : pap501SourceType === 'upload'
 ? `Analyzed ${[pap501Files.year1?.name, pap501Files.year2?.name, pap501Files.year3?.name].filter(Boolean).join(', ')}${engagementLabel ? ` for ${engagementLabel.split(' · ')[0]}` : ''}. 5 procedures · Income statement · Balance sheet · Ratios`
 : `Analyzed ${(pap501Sources ?? ['Xero connection', 'Predecessor file']).join(' and ')}${engagementLabel ? ` for ${engagementLabel.split(' · ')[0]}` : ''}. 5 procedures · Income statement · Balance sheet · Ratios`}
 </p>
 )}
 </div>
 </div>

 {/* Analyzing step indicators */}
 {pap501Phase !== 'artifact' && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 transition={{ delay: 0.3 }}
 className="ml-11 space-y-2.5 mb-4"
 >
 {(pap501IsRegenerate ? [
 'Reading latest Xero general ledger data',
 'Comparing figures against prior version',
 'Recalculating analytical procedures & ratios',
 'Rebuilding PAP 501 with updated numbers',
 ] : pap501SourceType === 'upload' ? [
 `Parsing trial balance: ${pap501Files.year1?.name ?? 'Year 1'}`,
 `Parsing trial balance: ${pap501Files.year2?.name ?? 'Year 2'}${pap501Files.year3 ? `, ${pap501Files.year3.name}` : ''}`,
 'Extracting income statement & balance sheet',
 'Calculating analytical procedures & ratios',
 'Populating PAP 501 template',
 ] : [
 'Reading Xero general ledger data',
 'Extracting income statement & balance sheet',
 'Calculating analytical procedures & ratios',
 'Populating PAP 501 template',
 ]).map((step, i) => (
 <motion.div
 key={i}
 initial={{ opacity: 0, x: -4 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{ delay: 0.4 + i * 0.18 }}
 className="flex items-center gap-2.5"
 >
 <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "hsl(265 75% 60% / 0.5)" }} />
 <span className="text-sm italic" style={{ color: "hsl(222 20% 40%)" }}>{step}</span>
 </motion.div>
 ))}
 </motion.div>
 )}

 {/* Artifact card */}
 {pap501Phase === 'artifact' && (
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3 }}
 className="ml-11"
 >
 <div
 className="rounded-xl border bg-card overflow-hidden"
 style={{ borderColor: "hsl(220 20% 88%)", boxShadow: "0 2px 10px hsl(222 30% 20% / 0.07)" }}
 >
 <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: "hsl(220 20% 88%)" }}>
 <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 flex items-center justify-center shrink-0">
 <FileSpreadsheet className="h-5 w-5 text-green-600" />
 </div>
 <div className="flex-1 min-w-0">
 <p className="text-sm font-semibold text-foreground truncate">501 Worksheet - Preliminary Analytical Procedures.xlsm</p>
 <p className="text-xs text-muted-foreground">XLSX Document · 3 sheets · Part A, Part B, Part C</p>
 </div>
 </div>
 <div className="px-4 py-2.5 border-b" style={{ background: "hsl(220 20% 97%)", borderColor: "hsl(220 20% 88%)" }}>
 <p className="text-xs text-muted-foreground">
 <span className="font-medium text-foreground">Sources:</span>{' '}
 {pap501SourceType === 'upload'
 ? [pap501Files.year1?.name, pap501Files.year2?.name, pap501Files.year3?.name].filter(Boolean).join(', ')
 : (pap501Sources ?? ['Xero connection', 'Predecessor file']).join(', ')}
 </p>
 <p className="text-xs text-muted-foreground mt-0.5">5 analytical procedures · Income statement · Balance sheet · Ratios</p>
 </div>
 <div className={`flex gap-2 px-4 py-3 ${pap501IsRegenerate ? 'justify-end' : ''}`}>
 <button
 onClick={() => onPap501Accept?.()}
 className={`${pap501IsRegenerate ? '' : 'flex-1 '}inline-flex items-center justify-center gap-1.5 h-8 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 px-4`}
 style={{ background: 'linear-gradient(135deg, #8649F1, #2355A4)' }}
 >
 <Check size={14} />
 {pap501IsRegenerate ? 'Replace worksheet' : 'Accept & open worksheet'}
 </button>
 <button
 onClick={() => onOpenChange(false)}
 className="inline-flex items-center justify-center px-4 h-8 rounded-lg text-sm font-medium border text-muted-foreground hover:bg-muted/50 transition-colors"
 style={{ borderColor: "hsl(220 20% 88%)" }}
 >
 Dismiss
 </button>
 </div>
 </div>
 </motion.div>
 )}
 </>)}
 </div>
 </div>
 ) : autoFillMode ? (
 /* ── AutoFill analysis view ── */
 <div className="flex-1 flex flex-col items-center justify-center px-8 min-h-[60vh]">
 {autoFillProgress ? (
 <div className="w-full max-w-[360px]">
 <div className="mb-6 flex items-center gap-3"><div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4] shrink-0"><LukaIcon size={18} /></div><div><h2 className="text-base font-semibold text-foreground">Filling your engagement…</h2><p className="text-xs text-muted-foreground">Luka is auto-filling each section</p></div></div>
 <div className="space-y-3">
 {autoFillProgress.map(item => (
 <div key={item.code} className="flex items-center gap-3">
 {item.status === 'done' ? <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" /> : item.status === 'running' ? <Loader2 className="h-4 w-4 text-primary shrink-0 animate-spin" /> : <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0" />}
 <span className={cn("text-[11px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0", item.status === 'done' ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" : item.status === 'running' ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>{item.code}</span>
 <span className={cn("text-sm flex-1", item.status === 'pending' ? "text-muted-foreground" : "text-foreground")}>{item.label}</span>
 <span className="text-xs text-muted-foreground tabular-nums shrink-0">{item.status === 'done' && item.filledCount !== undefined ? `${item.filledCount} / ${item.totalCount}` : item.status === 'running' ? 'filling…' : '—'}</span>
 </div>
 ))}
 </div>
 </div>
 ) : analysisPhase === "analyzing" ? (
 <>
 <div className="mb-6 flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4]"><LukaIcon size={24} /></div>
 <h2 className="text-lg font-semibold text-foreground mb-2 text-center">Analyzing your {checklistLabel || "checklist"}…</h2>
 <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} /><span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} /><span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} /></div>
 </>
 ) : (
 <>
 <div className="mb-5 flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#8649F1] to-[#2355A4]"><LukaIcon size={22} /></div>
 {engagementLabel && <p className="text-xs font-medium text-muted-foreground mb-1 text-center tracking-wide uppercase">{engagementLabel}</p>}
 <h2 className="text-lg font-semibold text-foreground mb-1 text-center">{checklistLabel || "checklist"}</h2>
 <p className="text-sm text-muted-foreground text-center mb-5 max-w-[340px]">Luka analyzed {(autoFillSources ?? []).length} connected source{(autoFillSources ?? []).length !== 1 ? "s" : ""} and found responses for <span className="font-semibold text-foreground">{Math.min(90, 60 + (autoFillSources ?? []).length * 10)}%</span> of fields.</p>
 <div className="w-full max-w-[320px] rounded-[10px] border border-border bg-muted/30 px-4 py-3 mb-5 space-y-2">{(autoFillSources ?? []).map(src => (<div key={src} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" /><span className="text-sm text-foreground">{src}</span></div>))}</div>
 <div className="w-full max-w-[320px] mb-6"><p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Also fill related templates</p><div className="flex flex-wrap gap-2">{RELATED_TEMPLATES.map(t => (<span key={t} className="text-xs px-2.5 py-1 rounded-full border border-border bg-background text-muted-foreground">{t}</span>))}</div></div>
 <div className="flex flex-col items-center gap-2.5 w-full max-w-[320px]">
 <button onClick={() => { onAutoFillConfirmed?.(); onOpenChange(false); }} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold text-white bg-gradient-to-br from-[#8649F1] to-[#2355A4] hover:opacity-90 transition-opacity shadow-md"><Zap className="h-4 w-4 text-white fill-white" strokeWidth={0} />Auto-fill this checklist</button>
 <button onClick={() => { onAutoFillAll?.(); }} className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-sm font-semibold border border-primary/40 text-primary hover:bg-primary/5 transition-colors whitespace-nowrap"><Zap className="h-4 w-4 shrink-0" />Auto-fill all templates</button>
 </div>
 <p className="text-xs text-muted-foreground mt-3 text-center max-w-[300px]">Luka fills each field one by one with citations. Items requiring judgment stay flagged.</p>
 </>
 )}
 </div>
 ) : initialAiMessage ? (
 <div className="flex-1 flex flex-col luka-chat-body p-4 gap-4 overflow-y-auto">
 {(() => {
 const lastChipsIdx = aiConversation.reduce((acc, m, i) => m.role === "luka" && m.chips?.length ? i : acc, -1);
 return aiConversation.map((msg, i) => (
 <Fragment key={i}>
 {msg.role === "luka" ? (
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: i === 0 ? 0.15 : 0, duration: 0.3 }}
 className="flex items-start gap-3"
 >
 <div className="la-avatar la-avatar-luka mt-0.5" aria-hidden="true" />
 <div className="la-msg flex-1 min-w-0">
 <p className="text-[15px] leading-relaxed whitespace-pre-wrap" style={{ color: "hsl(222 35% 16%)", fontFamily: "'DM Sans', system-ui, sans-serif", margin: 0 }}>
 {msg.text}
 </p>
 <LukaMsgActions text={msg.text} />
 </div>
 </motion.div>
 ) : (
 <motion.div
 initial={{ opacity: 0, x: 12 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{ duration: 0.25 }}
 className="la-msg flex flex-col items-end"
 >
 <PromptZone editing={editingPrompt === `a:${i}`}>
 {editingPrompt === `a:${i}` ? (
 <PromptEditor initial={msg.text} busy={aiConversationTyping} onCancel={() => setEditingPrompt(null)}
 onSend={(t) => { if (stopSendForXero()) return; setEditingPrompt(null); setAiConversation((prev) => prev.slice(0, i)); handleInitialAiChip(t); }} />
 ) : (
 <div className="la-msg-u">
 {msg.text}
 </div>
 )}
 <UserMsgActions text={msg.text} saved={savedPrompts.includes(msg.text.trim())} onSave={() => toggleSavedPrompt(msg.text)}
 onEdit={() => setEditingPrompt(`a:${i}`)} pinned={editingPrompt === `a:${i}`} />
 </PromptZone>
 </motion.div>
 )}
 {msg.role === "luka" && msg.chips?.length && i === lastChipsIdx && !aiConversationTyping && (
 <div className="la-msg-chips flex flex-wrap gap-2 pl-11">
 {msg.chips.map((prompt) => (
 <motion.button
 key={prompt}
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: i === 0 ? 0.4 : 0.1 }}
 whileHover={{ scale: 1.04, y: -1 }}
 whileTap={{ scale: 0.97 }}
 className="luka-prompt-chip"
 onClick={() => handleInitialAiChip(prompt)}
 >
 {prompt.replace(/^\//, "")}
 </motion.button>
 ))}
 </div>
 )}
 </Fragment>
 ));
 })()}
 {aiConversationTyping && (
 <motion.div
 initial={{ opacity: 0, y: 6 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0 }}
 className="flex items-start gap-3"
 >
 <div className="la-avatar la-avatar-luka is-busy mt-0.5" aria-hidden="true" />
 <div className="flex items-center gap-1 pt-1">
 {[0, 1, 2].map(dot => (
 <motion.span
 key={dot}
 className="w-2 h-2 rounded-full bg-muted-foreground/50"
 animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
 transition={{ duration: 0.9, delay: dot * 0.2, repeat: Infinity }}
 />
 ))}
 </div>
 </motion.div>
 )}
 <div ref={aiConvBottomRef} />
 </div>
 ) : (
 /* Empty thread ↔ conversation: the one leaving fades out in place; the composer stays docked */
 <AnimatePresence initial={false} mode="popLayout">
 {demoMsgs.length > 0 ? (
 /* ── Demo conversation for the open thread ── */
 <motion.div
 key={`convo-${railThread?.id ?? ""}`}
 className={cn("flex-1 flex flex-col luka-chat-body la-convo", convoEntering && "is-entering")}
 aria-live="polite"
 style={{ position: "relative" }}
 exit={{ opacity: 0 }}
 transition={homeFade}
 >
 {demoMsgs.map((m, i) =>
 m.role === "user" ? (
 <div key={i} className="la-msg flex flex-col items-end gap-1.5">
 {m.refs && m.refs.length > 0 && (
 <div className="la-refs is-sent">
 {m.refs.map((ref) => <span key={ref} className="la-ref"><FileSpreadsheet size={14} strokeWidth={1.5} aria-hidden="true" />{ref}</span>)}
 </div>
 )}
 <PromptZone editing={editingPrompt === `t:${railThread?.id}:${i}`}>
 {editingPrompt === `t:${railThread?.id}:${i}` ? (
 <PromptEditor initial={m.text} busy={!!(railThread && demoRuns[railThread.id])} onCancel={() => setEditingPrompt(null)} onSend={(t) => resendEdited(i, t)} />
 ) : <div className="la-msg-u">{m.text}</div>}
 <UserMsgActions text={m.text} at={m.at ?? railThread?.createdAt?.getTime()} saved={savedPrompts.includes(m.text.trim())} onSave={() => toggleSavedPrompt(m.text)}
 onEdit={() => setEditingPrompt(`t:${railThread?.id}:${i}`)} pinned={editingPrompt === `t:${railThread?.id}:${i}`} />
 </PromptZone>
 </div>
 ) : m.role === "stopped" ? (
 LUKA_EXTRAS ? <div key={i} className="la-run-note">Stopped after {m.after}s</div>
 : <RunStatus key={i} state="stopped" seconds={m.after} steps={runStepsFor(promptBefore(i))} done={m.ran ?? 0} />
 ) : m.role === "tbmap" ? (
 <div key={i} className="la-reply la-tb la-msg">
 {tbStep < TB_STEPS.length ? (
 <div className="la-steps" role="status" aria-label="Luka is working">
 {TB_STEPS.map((label, si) => (
 <div key={label} className={cn("la-step", si < tbStep && "is-done", si === tbStep && "is-active")}>
 <span className="la-step-ic" aria-hidden="true">
 {si < tbStep ? <Check size={14} strokeWidth={2} /> : si === tbStep ? <Loader2 size={14} strokeWidth={2} className="la-spin" /> : <span className="la-step-dot" />}
 </span>
 {label}
 </div>
 ))}
 </div>
 ) : (
 <>
 <div className="la-run-note"><span className="la-avatar la-avatar-luka" aria-hidden="true" />Worked for 4s</div>
 <div className="la-steps is-done la-done-steps" aria-label="Steps">
 {TB_STEPS.map((label) => (
 <div key={label} className="la-step is-done"><span className="la-step-ic" aria-hidden="true"><Check size={14} strokeWidth={2} /></span>{label}</div>
 ))}
 </div>
 <motion.div className="la-reply-card" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}>
 {(() => {
 const open = TB_QUESTIONS.filter((q) => !tbAnswers[q.acct]).length;
 return (
 <p className="la-tb-status" aria-live="polite">
 {open === 0
 ? <>All {TB_TOTAL} accounts mapped. Debits equal credits.</>
 : <>Mapped {TB_TOTAL - open} of {TB_TOTAL} accounts. {open} need{open === 1 ? "s" : ""} your call.</>}
 </p>
 );
 })()}
 <div className="la-reply-table-wrap">
 <table className="la-reply-table la-tb-table">
 <thead><tr><th>Account</th><th>Name</th><th className="is-num">Balance</th><th>Mapped to</th><th className="is-num">Confidence</th></tr></thead>
 <tbody>{TB_ROWS.map((row) => {
 const answer = tbAnswers[row.acct];
 const pending = !row.to && !answer;
 return (
 <tr key={row.acct} className={cn(pending && "is-pending")}>
 <td>{row.acct}</td>
 <td>{row.name}</td>
 <td className="is-num">{row.bal}</td>
 <td>{row.to || answer || <span className="la-tb-ask"><span className="la-ri-dot" aria-hidden="true" />Needs your call</span>}</td>
 <td className="is-num">{answer ? "Confirmed" : row.conf}</td>
 </tr>
 );
 })}</tbody>
 </table>
 </div>
 <div className="la-reply-src"><FileText size={14} strokeWidth={1.5} aria-hidden="true" />Showing {TB_ROWS.length} of {TB_TOTAL} accounts · Source: Trial balance Dec 31, 2025 · AUD-NPM-Dec312025</div>
 {/* LUKA_EXTRAS: TB mapping question cards */}
 {LUKA_EXTRAS && (
 <div className="la-tb-qs">
 {TB_QUESTIONS.map((q) => {
 const answer = tbAnswers[q.acct];
 return (
 <AnimatePresence key={q.acct} mode="wait" initial={false}>
 {answer ? (
 <motion.div key="done" className="la-tb-ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
 <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
 <span><strong>{q.acct} {q.name}</strong> mapped to {answer}</span>
 </motion.div>
 ) : (
 <motion.div key="ask" className="la-tb-q" exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}>
 <p className="la-tb-q-text"><strong>{q.acct} {q.name}:</strong> {q.options[0]} or {q.options[1]}?</p>
 {tbOther?.acct === q.acct ? (
 <form className="la-tb-other" onSubmit={(e) => { e.preventDefault(); answerTb(q.acct, tbOther.text); }}>
 <input
 autoFocus
 value={tbOther.text}
 onChange={(e) => setTbOther({ acct: q.acct, text: e.target.value })}
 onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setTbOther(null); } }}
 placeholder="Financial statement line"
 aria-label={`Map ${q.acct} ${q.name} to`}
 />
 <button type="submit" className="la-opt-btn is-primary" disabled={!tbOther.text.trim()}>Map</button>
 <button type="button" className="la-opt-btn is-ghost" onClick={() => setTbOther(null)}>Cancel</button>
 </form>
 ) : (
 <div className="la-tb-opts">
 {q.options.map((o) => (
 <button key={o} type="button" className="la-opt-btn" onClick={() => answerTb(q.acct, o)}>{o}</button>
 ))}
 <button type="button" className="la-opt-btn is-ghost" onClick={() => setTbOther({ acct: q.acct, text: "" })}>Something else</button>
 </div>
 )}
 </motion.div>
 )}
 </AnimatePresence>
 );
 })}
 </div>
 )}
 {tbResolved && (
 <motion.button
 type="button"
 className={cn("la-file-card", previewActive && filePreview?.name === TB_FILE.name && "is-open")}
 onClick={() => openFilePreview(TB_FILE)}
 aria-label={`Open ${TB_FILE.name}`}
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
 >
 <span className="la-file-ic" aria-hidden="true"><FileSpreadsheet size={18} strokeWidth={1.5} /></span>
 <span className="la-file-txt">
 <span className="la-file-name">{TB_FILE.name}</span>
 <span className="la-file-meta">{versionsOf(TB_FILE)[0]} · {TB_FILE.type} · generated by Luka</span>
 </span>
 <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
 </motion.button>
 )}
 </motion.div>
 {(() => {
 const open = TB_QUESTIONS.filter((q) => !tbAnswers[q.acct]).length;
 const status = open === 0 ? `All ${TB_TOTAL} accounts mapped. Debits equal credits.` : `Mapped ${TB_TOTAL - open} of ${TB_TOTAL} accounts. ${open} need${open === 1 ? "s" : ""} your call.`;
 const rows = TB_ROWS.map((r) => [r.acct, r.name, r.bal, r.to || tbAnswers[r.acct] || "Needs your call", tbAnswers[r.acct] ? "Confirmed" : r.conf]);
 return <LukaMsgActions text={`${status}\n\n${tableText(["Account", "Name", "Balance", "Mapped to", "Confidence"], rows)}`} />;
 })()}
 </>
 )}
 </div>
 ) : (
 <div key={i} className="la-reply la-msg">
 {LUKA_EXTRAS ? <div className="la-run-note"><span className="la-avatar la-avatar-luka" aria-hidden="true" />Worked for {m.workedFor}s</div>
 : <RunStatus state="done" seconds={m.workedFor} steps={runStepsFor(promptBefore(i))} done={5} />}
 <div className="la-reply-card">
 <p>{m.reply.intro}</p>
 <div className="la-reply-table-wrap">
 <table className="la-reply-table">
 <thead><tr>{m.reply.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
 <tbody>{m.reply.rows.map((row, ri) => (
 <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
 ))}</tbody>
 </table>
 </div>
 <div className="la-reply-src"><FileText size={14} strokeWidth={1.5} aria-hidden="true" />{m.reply.source}</div>
 {m.reply.file && (() => {
 const file = m.reply.file;
 const isOpen = previewActive && filePreview?.name === file.name;
 return (
 <button
 type="button"
 className={cn("la-file-card", isOpen && "is-open")}
 onClick={() => openFilePreview(file)}
 aria-label={`Open ${file.name}`}
 >
 <span className="la-file-ic" aria-hidden="true">{file.source === "luka" ? <FileSpreadsheet size={18} strokeWidth={1.5} /> : <FileText size={18} strokeWidth={1.5} />}</span>
 <span className="la-file-txt">
 <span className="la-file-name">{file.name}</span>
 <span className="la-file-meta">{versionsOf(file)[0]} · {file.type} · {file.source === "luka" ? "generated by Luka" : `${file.pages} pages`}</span>
 </span>
 <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
 </button>
 );
 })()}
 </div>
 <LukaMsgActions text={`${m.reply.intro}\n\n${tableText(m.reply.cols, m.reply.rows)}`} />
 </div>
 ),
 )}
 {activeRunStart && (LUKA_EXTRAS ? (
 <div className="la-run-note is-working" role="status">
 <span className="la-avatar la-avatar-luka is-busy" aria-hidden="true" />
 Working… {demoElapsed}s
 </div>
 ) : (
 <RunStatus
 key={`run-${activeRunStart}`}
 state="working"
 seconds={demoElapsed}
 steps={runStepsFor(promptBefore(demoMsgs.length))}
 done={Math.min(4, Math.floor(((demoNow - activeRunStart) / 3000) * 5))}
 />
 ))}
 {xeroCard}
 <div ref={aiConvBottomRef} />
 </motion.div>
 ) : xeroCard ? (
 /* Nothing in the thread yet: the card takes the place of the welcome */
 <div key="la-xero" className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
 <div className="my-auto">{xeroCard}</div>
 </div>
 ) : (
 <motion.div
 key="la-home"
 className={cn("flex-1 flex flex-col items-center luka-chat-body", LUKA_EXTRAS ? "justify-center" : "justify-center la-home")}
 style={{ position: "relative" }}
 initial={{ opacity: 0 }}
 animate={{ opacity: 1, transition: { ...homeFade, delay: reduceMotion ? 0 : 0.15 } }}
 exit={{ opacity: 0, transition: homeFade }}
 >
 {!LUKA_EXTRAS && <StartMarker onChange={setIsStart} />}
 <div className="la-start-shift" style={LUKA_EXTRAS ? undefined : { transform: `translateY(${startShift.welcome}px)` }}>
 <motion.div
 initial={{ y: 8, opacity: 0 }}
 animate={{ y: 0, opacity: 1 }}
 transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
 className="la-welcome relative flex flex-col items-center text-center px-6"
 >
 <div className={cn("la-hero", anyRun && "is-working")} aria-hidden="true">
 <span className="la-hero-halo" />
 <span className="la-hero-orb"><span className="la-hero-shine" /></span>
 <span className="la-hero-p p1" />
 <span className="la-hero-p p2" />
 <span className="la-hero-p p3" />
 <span className="la-hero-p p4" />
 </div>
 <h2>Welcome back, {DEMO_USER_FIRST_NAME}</h2>

 {/* Quick prompts: one centred row */}
 <div className="la-wchips">
 {WELCOME_CHIPS.map(({ label, icon: Icon, text }) => (
 <button
 key={label}
 type="button"
 className="luka-prompt-chip la-wchip"
 onClick={() => {
 setInputValue(text);
 setShowPromptWindow(false);
 requestAnimationFrame(() => {
 const el = inputRef.current;
 if (!el) return;
 el.focus();
 el.setSelectionRange(text.length, text.length);
 });
 }}
 >
 <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
 {label}
 </button>
 ))}
 </div>
 </motion.div>
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 )}
 {/* Views without a message list: under what they show */}
 {threadHasOwnView && xeroCard && <div className="max-h-[70%] shrink-0 overflow-y-auto p-4">{xeroCard}</div>}
 </div>

 {/* Input area — hidden in autoFill/summary/overview/pap501/pbc-request modes */}
 {!autoFillMode && !summaryMode && !allTemplateSummary && !engagementOverviewMode && !pap501Mode && activeFlow !== "pbc-request" && (
 <div ref={glideRef} className={cn("la-glide", isStart && "is-start")} style={LUKA_EXTRAS ? undefined : {
 transform: glide.y ? `translateY(${glide.y}px)` : undefined,
 transition: glide.anim ? `transform ${GLIDE_MS}ms ${GLIDE_EASE}` : "none",
 }}>{(() => {
 // The "/" prompt menu and the Attach tray are shared by both composers
 const promptWin = (<>
 {/* Prompt Window */}
 <AnimatePresence>
 {showPromptWindow && (
 <motion.div
 initial={{ opacity: 0, y: 8, scale: 0.96 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: 8, scale: 0.96 }}
 transition={{ type: "spring", damping: 22, stiffness: 400 }}
 className="absolute bottom-full left-4 right-4 mb-2 z-50"
 >
 <div className="prompt-window-shimmer-border rounded-2xl">
 <div
 className="rounded-2xl overflow-hidden"
 style={{
 background: "hsl(var(--card))",
 boxShadow: "0 8px 32px -8px hsla(260, 60%, 40%, 0.18), 0 2px 8px -2px hsla(210, 80%, 50%, 0.1)",
 }}
 >
 <div className="py-1">
 {allPromptItems.length === 0 ? (
 <div className="px-5 py-4 text-sm text-muted-foreground text-center">No commands found</div>
 ) : allPromptItems.map((item, i) => (
 <motion.button
 key={item.kind === "form" ? `form-${item.code}` : `${item.kind}-${item.label}`}
 initial={{ opacity: 0, x: -8 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{ delay: i * 0.03, duration: 0.2 }}
 onClick={() => handlePromptSelect(item)}
 onMouseEnter={() => setSelectedPromptIndex(i)}
 className="w-full text-left px-5 py-3 text-[15px] font-medium transition-colors duration-150 cursor-pointer flex items-center gap-2.5"
 style={{
 color: selectedPromptIndex === i ? "hsl(var(--foreground))" : "hsl(var(--foreground) / 0.8)",
 background: selectedPromptIndex === i ? "hsl(var(--muted) / 0.6)" : "transparent",
 borderBottom: i < allPromptItems.length - 1 ? "1px solid hsl(var(--border) / 0.4)" : "none",
 }}
 >
 {item.kind === "form" ? (
 <>
 <span className={`inline-flex items-center justify-center text-[10px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0 ${SECTION_BADGE_COLORS[item.section] ?? "bg-muted text-muted-foreground"}`}>{item.section}</span>
 <span className="font-mono text-xs text-muted-foreground shrink-0">/{item.code}</span>
 <span>{item.label}</span>
 </>
 ) : item.label}
 </motion.button>
 ))}
 </div>
 <div
 className="flex items-center justify-between px-5 py-2.5 text-xs"
 style={{
 color: "hsl(var(--muted-foreground))",
 borderTop: "1px solid hsl(var(--border) / 0.4)",
 }}
 >
 <div className="flex items-center gap-2">
 <span>Use</span>
 <kbd className="inline-flex items-center justify-center w-6 h-6 rounded-md border text-[11px] font-semibold" style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--muted) / 0.5)" }}>↑</kbd>
 <kbd className="inline-flex items-center justify-center w-6 h-6 rounded-md border text-[11px] font-semibold" style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--muted) / 0.5)" }}>↓</kbd>
 <span>to navigate</span>
 </div>
 <div className="flex items-center gap-2">
 <span>To close, press</span>
 <kbd className="inline-flex items-center justify-center px-2 h-6 rounded-md border text-[11px] font-semibold" style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--muted) / 0.5)" }}>Esc</kbd>
 </div>
 </div>
 </div>
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </>);
 const plusTray = (
 <AnimatePresence>
 {showPlusTray && (
 <motion.div className="la-menu la-attach-menu" {...lukaMenuMotion(reduceMotion, "below")}>
 {/* Upload & Repository */}
 <button
 type="button"
 className="la-menu-row is-two"
 // Demo: attaches the October bank statement
 onClick={() => { const f = "Bank statement – October 2026.pdf"; setComposerRefs((r) => (r.includes(f) ? r : [...r, f])); setShowPlusTray(false); inputRef.current?.focus(); }}
 >
 <LukaMenuRowBody icon={<Upload />} title="Upload from Computer" sub="PDF, Excel, CSV, Images" />
 </button>
 <button type="button" className="la-menu-row is-two">
 <LukaMenuRowBody icon={<GitBranch />} title="Pull from Repository" sub="Drop previous years files" />
 </button>
 {showConnectors && (<>
 <div className="la-menu-div" role="presentation" />
 <div className="la-menu-label">
 <span>Available connectors</span>
 <span className="la-menu-count">{availableConnectors.length}</span>
 </div>
 <div className="la-attach-list">
 {availableConnectors.map((connector) => (
 <button key={connector.id} type="button" className="la-menu-row" onClick={() => handleConnectConnector(connector.id)}>
 <LukaMenuRowBody icon={<ConnectorLogo id={connector.id} />} title={connector.name} action={<span className="la-menu-act">Connect</span>} />
 </button>
 ))}
 </div>
 </>)}
 </motion.div>
 )}
 </AnimatePresence>
 );
 if (LUKA_EXTRAS) return (
 <div className="la-composer-wrap">
 {promptWin}

 <div className="luka-input-wrapper">
 {composerRefs.length > 0 && (
 <div className="la-refs" aria-label="Attached">
 {composerRefs.map((ref) => (
 <span key={ref} className="la-ref">
 <FileSpreadsheet size={14} strokeWidth={1.5} aria-hidden="true" />{ref}
 <button type="button" className="la-ref-x" aria-label={`Remove ${ref}`} onClick={() => { setComposerRefs((r) => r.filter((x) => x !== ref)); inputRef.current?.focus(); }}>
 <X size={12} strokeWidth={1.75} />
 </button>
 </span>
 ))}
 </div>
 )}
 <textarea
 ref={inputRef}
 value={inputValue}
 onChange={handleInputChange}
 onKeyDown={handleInputKeyDown}
 placeholder="Ask Luka anything"
 rows={1}
 className="luka-input luka-input-autoresize"
 />
 <div className="la-c-row flex items-center justify-between">
 <div className="flex items-center gap-2">
 {/* + Button with Tray */}
 <div ref={plusTrayRef} style={{ position: "relative" }}>
 <Tooltip>
 <TooltipTrigger asChild>
 <motion.button
 onClick={() => setShowPlusTray(prev => !prev)}
 className={cn("la-chip", showPlusTray && "is-open")}
 aria-label="Add files and connectors"
 style={{
 width: 30, height: 30, borderRadius: 8,
 display: "flex", alignItems: "center", justifyContent: "center",
 background: showPlusTray ? "hsl(var(--muted))" : "hsl(var(--background))",
 border: `1px solid ${showPlusTray ? "hsl(var(--primary) / 0.3)" : "hsl(var(--border) / 0.6)"}`,
 boxShadow: "0 1px 3px hsla(0,0%,0%,0.06)",
 color: "hsl(0 0% 0%)", cursor: "pointer",
 transition: "background 0.2s, border-color 0.2s",
 }}
 >
 <motion.div animate={{ rotate: showPlusTray ? 45 : 0 }} transition={{ duration: 0.2 }}>
 <Plus size={15} strokeWidth={2.2} />
 </motion.div>
 </motion.button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6} className="la-tooltip">
 Add files & connectors
 </TooltipContent>
 </Tooltip>

 {plusTray}
 </div>
 <div ref={modelDropdownRef} style={{ position: "relative" }}>
 <Tooltip>
 <TooltipTrigger asChild>
 <motion.button
 className="luka-model-badge"
 onClick={() => setShowModelDropdown(prev => !prev)}
 style={{ cursor: "pointer" }}
 >
 <span>{selectedModel}</span>
 <ChevronDown size={16} style={{ transition: "transform 0.2s ease", transform: showModelDropdown ? "rotate(180deg)" : "rotate(0deg)" }} />
 </motion.button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6} className="la-tooltip">
 {LUKA_EXTRAS ? "Change AI model" : "Change mode"}
 </TooltipContent>
 </Tooltip>

 <AnimatePresence>
 {showModelDropdown && (
 <motion.div
 initial={{ opacity: 0, y: 6, scale: 0.96 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: 6, scale: 0.96 }}
 transition={{ type: "spring", damping: 24, stiffness: 400 }}
 style={{
 position: "absolute",
 bottom: "calc(100% + 8px)",
 left: 0,
 minWidth: 260,
 background: "hsl(var(--card))",
 border: "1px solid #0C2D55",
 borderRadius: 12,
 boxShadow: "0 8px 32px -8px hsla(220, 40%, 20%, 0.18), 0 2px 8px -2px hsla(220, 40%, 20%, 0.08)",
 zIndex: 100,
 overflow: "hidden",
 }}
 >
 <div style={{ padding: "10px 12px 6px", fontSize: 11, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.05em" }}>
 {LUKA_EXTRAS ? "Select Model" : "Mode"}
 </div>
 <div style={{ padding: "0 0 6px", maxHeight: 380, overflowY: "auto", scrollbarWidth: "none" }}>
 {pickerGroups.map((group, gi) => (
 <div key={group.ecosystem || gi}>
 {gi > 0 && <div style={{ height: 1, background: "hsl(var(--border) / 0.5)", margin: "4px 12px" }} />}
 {group.ecosystem && <div
 style={{ padding: "6px 12px", margin: "2px 6px", borderRadius: 6, fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground) / 0.7)", letterSpacing: "0.04em", display: "flex", alignItems: "center", gap: 5, transition: "background 0.15s ease, color 0.15s ease", cursor: "default" }}
 onMouseEnter={(e) => { e.currentTarget.style.background = "hsl(var(--muted) / 0.5)"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; }}
 onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "hsl(var(--muted-foreground) / 0.7)"; }}
 >
 {group.icon}
 {group.ecosystem}
 </div>}
 {group.models.map((model) => {
 const isSelected = selectedModel === model.name;
 return (
 <motion.button
 key={model.name}
 onClick={() => { setSelectedModel(model.name); setShowModelDropdown(false); }}
 style={{
 width: "100%",
 display: "flex",
 alignItems: "center",
 gap: 8,
 padding: "7px 12px",
 fontSize: 13,
 fontWeight: isSelected ? 600 : 400,
 color: isSelected ? "#0C2D55" : "#1a1a1a",
 background: isSelected ? "hsl(var(--muted) / 0.5)" : "transparent",
 border: "none",
 cursor: "pointer",
 transition: "background 0.15s ease",
 }}
 onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = "hsl(var(--muted) / 0.4)"; }}
 onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
 >
 <span style={{ flex: 1, textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{model.name}</span>
 {!model.badge && <span style={{ fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" }}>{model.desc}</span>}
 {model.badge && <span style={{
 fontSize: 10,
 fontWeight: 500,
 padding: "2px 6px",
 borderRadius: 6,
 background: "hsl(var(--muted) / 0.6)",
 color: "#555555",
 minWidth: 44,
 textAlign: "center",
 flexShrink: 0,
 }}>
 {model.badge}
 </span>}
 <div style={{ width: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
 {isSelected && <Check size={14} strokeWidth={2.5} style={{ color: "#0C2D55" }} />}
 </div>
 </motion.button>
 );
 })}
 </div>
 ))}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 {/* Luka Enhancer moved next to mic */}
 {/* Connected Connectors - visible labels */}
 <AnimatePresence>
 {connectedConnectors.map((connector) => (
 <motion.div
 key={connector.id}
 initial={{ opacity: 0, scale: 0.8, width: 0 }}
 animate={{ opacity: 1, scale: 1, width: "auto" }}
 exit={{ opacity: 0, scale: 0.8, width: 0 }}
 transition={{ type: "spring", damping: 20, stiffness: 300 }}
 style={{
 display: "inline-flex",
 alignItems: "center",
 gap: 5,
 padding: "4px 10px 4px 6px",
 borderRadius: 7,
 border: `1px solid ${connector.color}30`,
 background: `${connector.color}08`,
 cursor: "default",
 overflow: "hidden",
 whiteSpace: "nowrap",
 }}
 >
 <div style={{
 width: 6, height: 6, borderRadius: "50%",
 background: connector.color,
 flexShrink: 0,
 }} />
 <span style={{
 fontSize: 11, fontWeight: 600,
 color: connector.color,
 letterSpacing: "0.01em",
 }}>
 {connector.abbr}
 </span>
 </motion.div>
 ))}
 </AnimatePresence>
 </div>
 <div className="flex items-center gap-2">
 {/* Luka Enhancer (icon-only) — sits to the left of audio */}
 <Tooltip>
 <TooltipTrigger asChild>
 <motion.button
 onClick={handleEnhancePrompt}
 disabled={!inputValue.trim() || isEnhancing}
 className="la-chip"
 aria-label="Improve prompt"
 style={{
 position: "relative",
 width: 30,
 height: 30,
 borderRadius: 8,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 background: "hsl(var(--background))",
 border: "1px solid hsl(var(--border) / 0.6)",
 boxShadow: "0 1px 3px hsla(0,0%,0%,0.06)",
 cursor: !inputValue.trim() || isEnhancing ? "default" : "pointer",
 }}
 >
 <AnimatePresence mode="wait">
 {isEnhancing ? (
 <motion.div
 key="loader"
 initial={{ opacity: 0, rotate: 0 }}
 animate={{ opacity: 1, rotate: 360 }}
 exit={{ opacity: 0 }}
 transition={{ rotate: { duration: 0.8, repeat: Infinity, ease: "linear" }, opacity: { duration: 0.15 } }}
 >
 <Loader2 size={15} strokeWidth={2.2} />
 </motion.div>
 ) : (
 <motion.div
 key="wand"
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.15 }}
 >
 <Wand2 size={15} strokeWidth={2.2} />
 </motion.div>
 )}
 </AnimatePresence>
 <AnimatePresence>
 {enhanceCount > 0 && !isEnhancing && (
 <motion.span
 initial={{ opacity: 0, scale: 0.5 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.5 }}
 transition={{ type: "spring", damping: 18, stiffness: 400 }}
 style={{
 position: "absolute",
 top: -4,
 right: -4,
 display: "inline-flex",
 alignItems: "center",
 justifyContent: "center",
 minWidth: 14,
 height: 14,
 borderRadius: 7,
 fontSize: 9,
 fontWeight: 700,
 lineHeight: 1,
 padding: "0 4px",
 background: "hsl(270 65% 55%)",
 color: "hsl(0 0% 100%)",
 letterSpacing: "0.02em",
 }}
 >
 {enhanceCount}
 </motion.span>
 )}
 </AnimatePresence>
 </motion.button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6} className="la-tooltip">Enhance your prompt with Luka</TooltipContent>
 </Tooltip>
 <Tooltip>
 <TooltipTrigger asChild>
 <motion.button className="la-chip" aria-label="Dictate" style={{ width: 30, height: 30, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
 <Mic size={15} strokeWidth={2.2} />
 </motion.button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6} className="la-tooltip">
 Voice input
 </TooltipContent>
 </Tooltip>
 <Tooltip>
 <TooltipTrigger asChild>
 {activeRunStart ? (
 <motion.button className="luka-send-btn enabled is-stop" onClick={stopDemo} aria-label="Stop">
 <Square size={12} strokeWidth={0} fill="currentColor" />
 </motion.button>
 ) : (
 <motion.button
 className={`luka-send-btn ${inputValue.trim() ? "enabled" : ""}`}
 disabled={!inputValue.trim()}
 onClick={sendDemo}
 aria-label="Send"
 >
 <ArrowUp size={16} strokeWidth={1.75} />
 </motion.button>
 )}
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6} className="la-tooltip">
 {activeRunStart ? "Stop" : "Send message"}
 </TooltipContent>
 </Tooltip>
 </div>
 </div>
 </div>
 <div className="la-hint">{LUKA_EXTRAS ? "Type / for prompts" : "Luka can make mistakes. Always review what I present."}</div>
 </div>
 );
 return (
 <LukaComposer
 value={inputValue}
 onValueChange={handleInputValue}
 inputRef={inputRef}
 onKeyDown={handleInputKeyDown}
 onSend={() => sendDemo()}
 disabled={!!xeroGate}
 running={!!activeRunStart}
 onStop={stopDemo}
 context={{ client: selectedEngagement?.client, period: selectedEngagement?.yearEnd ? `FY ${selectedEngagement.yearEnd}` : undefined }}
 attachments={composerRefs}
 onRemoveAttachment={(ref) => { setComposerRefs((r) => r.filter((x) => x !== ref)); inputRef.current?.focus(); }}
 onAttach={() => setShowPlusTray((prev) => !prev)}
 attachOpen={showPlusTray}
 attachWrapRef={plusTrayRef}
 attachMenu={plusTray}
 >
 {promptWin}
 </LukaComposer>
 );
 })()}</div>
 )}
 </>
 ) : activeTab === "workspace" ? (
 <>
 {/* The open workspace stays as it was, hidden, until the card is answered */}
 {xeroCard && <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6"><div className="my-auto">{xeroCard}</div></div>}
 <div className={xeroCard ? "hidden" : "contents"}>
 {workspaceEngagement ? (
 <EngagementWorkspaceShell
 key={workspaceEngagement.code}
 engagement={workspaceEngagement}
 onNextEngagement={workspaces.add}
 />
 ) : (
 <WorkspaceEmptyState onAddEngagement={() => setShowAddEngagementModal(true)} />
 )}
 </div>
 <AddEngagementModal
 open={showAddEngagementModal}
 onClose={() => setShowAddEngagementModal(false)}
 onSelect={(eng) => {
 openWorkspace(eng);
 setShowAddEngagementModal(false);
 }}
 />
 </>
 ) : (
 <WorkspaceView postAutomationActive={true} />
 )}
 {!LUKA_EXTRAS && (
 <LukaSearchDialog
 open={searchOpen}
 onClose={() => setSearchOpen(false)}
 container={settingsHost}
 returnFocusRef={searchOpenerRef}
 items={searchItems}
 actions={SEARCH_ACTIONS}
 onOpenItem={openSearchItem}
 onAction={runSearchAction}
 onAsk={askLukaFromSearch}
 />
 )}
 {/* Delete thread: centred in Luka with the Settings backdrop; focus starts on Cancel and returns to the row */}
 <LukaDeleteDialog
 open={!!delTarget}
 title="Delete thread"
 container={LUKA_EXTRAS ? undefined : settingsHost}
 onCancel={() => setDelTarget(null)}
 onDelete={() => { if (delTarget) deleteThread(delTarget.id); }}
 onReturnFocus={() => {
 const row = delRowRef.current;
 if (row && row.isConnected) row.focus();
 else inputRef.current?.focus();
 }}
 >
 Are you sure you want to delete “{delTarget?.name}”?<br />This can't be undone.
 </LukaDeleteDialog>
 {/* Delete workspace: the same dialog */}
 <LukaDeleteDialog
 open={!!workspaceDelTarget}
 title="Delete workspace?"
 container={LUKA_EXTRAS ? undefined : settingsHost}
 onCancel={() => setWorkspaceDelTarget(null)}
 onDelete={() => {
 const code = workspaceDelTarget?.code;
 if (!code) return;
 workspaces.remove(code);
 if (code === workspaceEngagement?.code) setWorkspaceEngagement(null);
 setWorkspaceDelTarget(null);
 }}
 onReturnFocus={() => { if (delRowRef.current?.isConnected) delRowRef.current.focus(); }}
 >
 This removes {workspaceDelTarget?.code} from your workspaces. The engagement itself isn't deleted, so you can add it again later.
 </LukaDeleteDialog>
 <LukaSettingsOverlay
 variant={LUKA_EXTRAS ? "panel" : "dialog"}
 returnFocusRef={settingsOpenerRef}
 open={settingsOpen}
 onClose={() => {
 setSettingsOpen(false);
 }}
 container={LUKA_EXTRAS ? null : settingsHost}
 activeTab={activeTab}
 onOpenNewWindow={handleOpenNewWindow}
 onManageBilling={handleManageBilling}
 onFullscreen={handleFullscreen}
 onMinimize={handleMinimize}
 isFullscreen={isFullscreen}
 isMinimized={isMinimized}
 focus={settingsFocus}
 />
 </div>
 {/* File preview pane (demo) — slides in beside the chat */}
 {filePreview && !pbcViewingDoc && (
 <>
 {/* Draggable divider (split only) */}
 <div
 className={cn("la-split-div", previewView === "split" && "is-on", splitDragging && "is-dragging", splitLimit && "is-limit")}
 role="separator"
 aria-orientation="vertical"
 aria-label={splitLimit ? "Release to collapse the file panel" : "Resize file panel"}
 aria-valuemin={0}
 aria-valuemax={100}
 aria-valuenow={Math.round(splitChatPct)}
 tabIndex={previewView === "split" ? 0 : -1}
 onPointerDown={previewView === "split" ? startSplitDrag : undefined}
 onKeyDown={nudgeSplit}
 onDoubleClick={() => setSplitChatPct(defaultSplitPct())}
 />
 <section
 ref={filePaneRef}
 tabIndex={-1}
 className={cn("la-file-pane", `is-${previewView}`, splitLimit && "is-limit")}
 aria-label={`Document: ${filePreview.name}`}
 aria-hidden={previewView === "chat" || undefined}
 {...(previewView === "chat" ? { inert: "" } : {})}
 >
 {/* Collapsed: a slim tab on Luka's right edge; click to reopen the split */}
 {!LUKA_EXTRAS && (
 <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 className="la-doc-tab"
 aria-label={`Open document: ${filePreview.name}`}
 tabIndex={previewView === "tab" ? 0 : -1}
 aria-hidden={previewView !== "tab" || undefined}
 onClick={expandFromTab}
 >
 {/\.xlsx?$/i.test(filePreview.name) ? <FileSpreadsheet size={16} strokeWidth={1.5} aria-hidden="true" /> : <FileText size={16} strokeWidth={1.5} aria-hidden="true" />}
 <span className="la-doc-tab-name">{filePreview.name.replace(/\.(pdf|xlsx?)$/i, "")}</span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="left" sideOffset={6} className="la-tooltip"><p>{filePreview.name}</p></TooltipContent>
 </Tooltip>
 )}
 <div className="la-file-in" {...(previewView === "tab" ? { inert: "" } : {})}>
 {/* LUKA_EXTRAS: row 1 toolbar (view controls left; Luka's window controls float in on the right). Frame: the panel controls sit in the file header */}
 {LUKA_EXTRAS && <div className="la-file-bar">
 <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 className="la-icon-btn"
 aria-label={previewView === "focus" ? "Split view" : "Expand"}
 onClick={() => setPreviewView(previewView === "focus" ? "split" : "focus")}
 >
 {previewView === "focus" ? <Columns2 size={16} strokeWidth={1.5} /> : <PanelLeftClose size={16} strokeWidth={1.5} />}
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{previewView === "focus" ? "Split view" : "Expand"}</p></TooltipContent>
 </Tooltip>
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-icon-btn" onClick={closeFilePreview} aria-label="Close preview">
 <PanelRightClose size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Close preview</p></TooltipContent>
 </Tooltip>
 </div>}

 {/* File header: icon · name · version · Download · Save · panel controls */}
 <div className="la-file-head">
 <span className="la-file-ic" aria-hidden="true">{fpEditable ? <FileSpreadsheet size={18} strokeWidth={1.5} /> : <FileText size={18} strokeWidth={1.5} />}</span>
 <div className="la-file-id">
 <Tooltip>
 <TooltipTrigger asChild>
 <h3 className="la-file-title" tabIndex={0}>{filePreview.name}</h3>
 </TooltipTrigger>
 <TooltipContent side="bottom" align="start" sideOffset={6} className="la-tooltip"><p>{filePreview.name}</p></TooltipContent>
 </Tooltip>
 <div className="la-file-sub">
 <LukaMenu>
 <LukaMenuTrigger asChild>
 <button type="button" className="la-file-ver" aria-label={`Version: ${versionText(filePreview, filePreview.version)}. Choose version`}>
 {LUKA_EXTRAS ? versionText(filePreview, filePreview.version) : fpVersions[filePreview.version]?.replace(/^Version\s*/i, "v")}
 <ChevronDown size={14} strokeWidth={1.5} />
 </button>
 </LukaMenuTrigger>
 <LukaMenuContent align="start" className="la-ver-menu">
 {fpVersions.map((v, vi) => (
 <LukaMenuItem key={v} title={versionText(filePreview, vi)} checked={vi === filePreview.version} onSelect={() => setFilePreview((fp) => (fp ? { ...fp, version: vi } : fp))} />
 ))}
 {/* Frame: the thread's other files (uploaded and generated, newest first); picking one opens it */}
 {!LUKA_EXTRAS && threadFiles.some((f) => f.name !== filePreview.name) && (<>
 <LukaMenuSeparator />
 <LukaMenuLabel>Other files in this thread</LukaMenuLabel>
 {[...threadFiles].reverse().filter((f) => f.name !== filePreview.name).map((f) => (
 <LukaMenuItem key={f.name} icon={f.source === "luka" ? <FileSpreadsheet /> : <FileText />} title={f.name}
 sub={`${f.source === "luka" ? "Generated by Luka" : "Uploaded"} · ${versionsOf(f)[0]}`} onSelect={() => reopenFile(f)} />
 ))}
 </>)}
 </LukaMenuContent>
 </LukaMenu>
 {fpEditable ? (
 wpDirty && (
 <span className="la-file-dirty">
 <span className="la-dirty-dot" aria-hidden="true" />Unsaved changes
 <button type="button" className="la-file-save" onClick={wpSave}>Save</button>
 </span>
 )
 ) : (
 <Tooltip>
 <TooltipTrigger asChild>
 <span className="la-file-ro" tabIndex={0} aria-label="Source document, read only">
 <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
 <span className="la-ro-long" aria-hidden="true">Source document, read only</span>
 <span className="la-ro-short" aria-hidden="true">Read only</span>
 </span>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Source document, read only</p></TooltipContent>
 </Tooltip>
 )}
 <span className="la-file-facts">{filePreview.type} · {fpEditable ? `generated by Luka ${filePreview.uploaded}` : `${filePreview.pages} pages · uploaded ${filePreview.uploaded}`}</span>
 </div>
 </div>
 <div className="la-file-actions">
 <LukaMenu>
 <Tooltip>
 <TooltipTrigger asChild>
 <LukaMenuTrigger asChild>
 <button type="button" className="la-btn-sec" aria-label={LUKA_EXTRAS ? "Download" : "Download as PDF or Excel"}>
 <Download size={16} strokeWidth={1.5} /><span className="la-btn-txt">Download</span>
 <ChevronDown size={14} strokeWidth={1.5} className="la-btn-caret" />
 </button>
 </LukaMenuTrigger>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip la-tip-compact"><p>Download</p></TooltipContent>
 </Tooltip>
 <LukaMenuContent align="end">
 {([
 { label: "PDF", ext: "pdf", icon: FileText },
 { label: "Excel", ext: "xlsx", icon: FileSpreadsheet },
 ] as const).map(({ label, ext, icon: Icon }) => (
 <LukaMenuItem
 key={ext}
 icon={<Icon />}
 title={label}
 hint={`.${ext}`}
 onSelect={() => toast("Download started", { description: `${filePreview.name.replace(/\.(pdf|xlsx)$/i, "")}.${ext} · ${fpVersions[filePreview.version]}` })}
 />
 ))}
 </LukaMenuContent>
 </LukaMenu>
 {(() => {
 const saveKey = `${filePreview.name}|${fpVersions[filePreview.version]}`;
 const saved = !!savedFiles[saveKey];
 return (
 <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 className={cn("la-btn-pri", saved && "is-saved")}
 aria-label={saved ? `Saved to ${filePreview.engagement}` : "Save to engagement"}
 aria-disabled={saved || undefined}
 onClick={() => {
 if (saved) return;
 setSavedFiles((m) => ({ ...m, [saveKey]: true }));
 toast.success("Saved to engagement", { description: `${filePreview.name} · ${fpVersions[filePreview.version]} → ${filePreview.engagement}` });
 }}
 >
 {saved ? <Check size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={1.5} />}
 <span className="la-btn-txt">{saved ? "Saved" : "Save to engagement"}</span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{saved ? `Saved to ${filePreview.engagement}` : "Save to engagement"}</p></TooltipContent>
 </Tooltip>
 );
 })()}
 {/* Document panel controls: act on this panel only (Luka's window controls stay in the top bar) */}
 {!LUKA_EXTRAS && (
 <div className="la-doc-ctl" role="group" aria-label="Document panel">
 <Tooltip>
 <TooltipTrigger asChild>
 <button
 type="button"
 className={cn("la-doc-btn", previewView === "focus" && "is-on")}
 aria-label={previewView === "focus" ? "Restore document" : "Expand document"}
 aria-pressed={previewView === "focus"}
 onClick={() => setPreviewView(previewView === "focus" ? "split" : "focus")}
 >
 {previewView === "focus" ? <Shrink size={16} strokeWidth={1.5} /> : <Expand size={16} strokeWidth={1.5} />}
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>{previewView === "focus" ? "Restore document" : "Expand document"}</p></TooltipContent>
 </Tooltip>
 <Tooltip>
 <TooltipTrigger asChild>
 {/* The one collapse: the panel folds to the slim tab on Luka's right edge (the tab or a document card reopens it) */}
 <button type="button" className="la-doc-btn" aria-label="Collapse panel" onClick={collapsePreview}>
 <PanelRightClose size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Collapse panel</p></TooltipContent>
 </Tooltip>
 </div>
 )}
 </div>
 </div>
 {fpEditable && wpGrid ? (
 <>
 <div className="la-file-body la-wp-body">
 <div className="la-file-page la-wp-page">
 <div className="la-file-page-head">
 <div>
 <div className="la-file-page-title">{fpSheet.title}</div>
 <div className="la-file-page-sub">{LUKA_EXTRAS ? "Sheet 1 · click a cell to edit, drag or Shift-click to select a range" : "Sheet 1"}</div>
 </div>
 </div>
 {/* LUKA_EXTRAS: Excel editing. Off, the grid is display only (inert) */}
 <div style={{ display: "contents" }} {...(!LUKA_EXTRAS ? { inert: "" } : {})}>
 <WorkpaperGrid
 key={wpKey}
 grid={wpGrid}
 colW={fpSheet.colW}
 sel={wpSel}
 setSel={setWpSel}
 onCommit={wpCommit}
 onClear={() => wpFormat((c) => ({ ...c, v: null }))}
 />
 </div>
 </div>
 </div>
 {/* Quick edit bar: floats at the bottom centre of the preview. LUKA_EXTRAS: hidden when off */}
 {LUKA_EXTRAS && (
 <div className="la-qe-bar" role="toolbar" aria-label="Quick edit" onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) e.preventDefault(); }}>
 {([
 { label: "Bold", icon: Bold, on: wpAllBold, run: () => wpFormat((c) => ({ ...c, b: !wpAllBold })) },
 { label: "Italic", icon: Italic, on: wpAllItalic, run: () => wpFormat((c) => ({ ...c, i: !wpAllItalic })) },
 ] as const).map(({ label, icon: Icon, on, run }) => (
 <Tooltip key={label}>
 <TooltipTrigger asChild>
 <button type="button" className={cn("la-qe-btn", on && "is-on")} aria-label={label} aria-pressed={on} disabled={!wpSel} onClick={run}>
 <Icon size={16} strokeWidth={1.75} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={8} className="la-tooltip"><p>{label}</p></TooltipContent>
 </Tooltip>
 ))}
 {([
 {
 label: "Align", icon: AlignLeft,
 items: [
 { label: "Align left", icon: AlignLeft, run: () => wpFormat((c) => ({ ...c, align: "left" })) },
 { label: "Align centre", icon: AlignCenter, run: () => wpFormat((c) => ({ ...c, align: "center" })) },
 { label: "Align right", icon: AlignRight, run: () => wpFormat((c) => ({ ...c, align: "right" })) },
 ],
 },
 {
 label: "Number format", icon: Hash,
 items: [
 { label: "General", hint: "1234.5", run: () => wpFormat((c) => ({ ...c, fmt: "general" })) },
 { label: "Number", hint: "1,234.50", run: () => wpFormat((c) => ({ ...c, fmt: "number" })) },
 { label: "Currency", hint: "$1,234.50", run: () => wpFormat((c) => ({ ...c, fmt: "currency" })) },
 { label: "Percent", hint: "12.5%", run: () => wpFormat((c) => ({ ...c, fmt: "percent" })) },
 ],
 },
 {
 label: "Fill colour", icon: PaintBucket,
 items: [
 { label: "No fill", swatch: "transparent", run: () => wpFormat((c) => ({ ...c, fill: undefined })) },
 { label: "Yellow", swatch: "#fff4c2", run: () => wpFormat((c) => ({ ...c, fill: "#fff4c2" })) },
 { label: "Green", swatch: "#dcf3e4", run: () => wpFormat((c) => ({ ...c, fill: "#dcf3e4" })) },
 { label: "Blue", swatch: "#e2e9fb", run: () => wpFormat((c) => ({ ...c, fill: "#e2e9fb" })) },
 { label: "Grey", swatch: "#f1f1f4", run: () => wpFormat((c) => ({ ...c, fill: "#f1f1f4" })) },
 ],
 },
 {
 label: "Borders", icon: Grid2x2,
 items: [
 { label: "All borders", icon: Grid2x2, run: () => wpFormat((c) => ({ ...c, border: true })) },
 { label: "No borders", icon: SquareDashed, run: () => wpFormat((c) => ({ ...c, border: false })) },
 ],
 },
 ] as { label: string; icon: typeof Bold; items: { label: string; icon?: typeof Bold; hint?: string; swatch?: string; run: () => void }[] }[]).map((group) => (
 <LukaMenu key={group.label}>
 <Tooltip>
 <TooltipTrigger asChild>
 <LukaMenuTrigger asChild disabled={!wpSel}>
 <button type="button" className="la-qe-btn" aria-label={group.label} disabled={!wpSel}>
 <group.icon size={16} strokeWidth={1.75} />
 </button>
 </LukaMenuTrigger>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={8} className="la-tooltip"><p>{group.label}</p></TooltipContent>
 </Tooltip>
 <LukaMenuContent side="top" align="center" sideOffset={8} onCloseAutoFocus={(e) => e.preventDefault()}>
 {group.items.map((it) => (
 <LukaMenuItem key={it.label} icon={it.icon ? <it.icon /> : undefined}
 lead={!it.icon && it.swatch ? <span className="la-swatch" style={{ background: it.swatch }} aria-hidden="true" /> : undefined}
 title={it.label} hint={it.hint} onSelect={it.run} />
 ))}
 </LukaMenuContent>
 </LukaMenu>
 ))}
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-qe-btn" aria-label="Undo" disabled={!wpHistory[wpKey]?.length} onClick={wpUndo}>
 <Undo2 size={16} strokeWidth={1.75} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={8} className="la-tooltip"><p>Undo</p></TooltipContent>
 </Tooltip>
 <span className="la-qe-div" aria-hidden="true" />
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-qe-ask" aria-label="Ask Luka" onClick={askLukaFromPreview}>
 <Sparkles size={16} strokeWidth={1.75} /><span className="la-qe-ask-txt">Ask Luka</span>
 </button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={8} className="la-tooltip"><p>{wpSel ? `Ask about ${wpRangeLabel(wpSel)}` : "Ask about this file"}</p></TooltipContent>
 </Tooltip>
 </div>
 )}
 </>
 ) : (
 <StatementBody key={`${filePreview.name}-${filePreview.version}`} file={filePreview} version={filePreview.version} />
 )}
 </div>
 </section>
 </>
 )}
 {/* Thread Details: the same side slot as the preview; its width animates 0 ↔ 320px (200ms) */}
 {/* Details side panel (frame: every artifact, newest first, then the thread's info) */}
 {openThreadInfo && !pbcViewingDoc && (
 <aside
 id="la-details-sheet"
 className={cn("la-details", detailsOpen && "is-open")}
 aria-label="Thread details"
 aria-hidden={!detailsOpen || undefined}
 {...(!detailsOpen ? { inert: "" } : {})}
 >
 <div className="la-details-in">
 <div className="la-details-head">
 <span className="la-details-title">Details</span>
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-icon-btn" aria-label="Close details" onClick={closeDetails}>
 <PanelRightClose size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Close details</p></TooltipContent>
 </Tooltip>
 </div>
 {!LUKA_EXTRAS ? (
 <div className="la-details-body">
 <section className="la-details-group" aria-labelledby="la-details-art">
 <h3 id="la-details-art" className="la-details-label">Artifacts</h3>
 {threadFiles.length ? (
 <ul className="la-details-files">
 {[...threadFiles].reverse().map((file) => (
 <li key={file.name}>
 <button type="button" className="la-details-file" onClick={() => reopenFile(file)}>
 <span className="la-details-file-ic" aria-hidden="true">{file.source === "luka" ? <FileSpreadsheet size={16} strokeWidth={1.5} /> : <FileText size={16} strokeWidth={1.5} />}</span>
 <span className="la-details-file-txt">
 <span className="la-details-file-name">{file.name}</span>
 <span className="la-details-file-meta">{file.source === "luka" ? "Generated by Luka" : "Uploaded"} · {versionsOf(file)[0]}</span>
 </span>
 </button>
 </li>
 ))}
 </ul>
 ) : (
 <p className="la-details-empty">No files yet</p>
 )}
 </section>
 <section className="la-details-group" aria-labelledby="la-details-thread">
 <h3 id="la-details-thread" className="la-details-label">Thread</h3>
 <dl className="la-details-list">
 <dt>Client</dt><dd>{detailsEng?.client ?? selectedEngagement?.client ?? "Not set"}</dd>
 <dt>Engagement</dt><dd>{detailsEngId ?? "Not set"}</dd>
 <dt>Started</dt><dd>{fmtDateTime(railThread?.createdAt ?? openThreadInfo.lastActivityAt)}</dd>
 <dt>Last activity</dt><dd>{formatRelative(openThreadInfo.lastActivityAt)}</dd>
 </dl>
 </section>
 </div>
 ) : (
 <div className="la-details-body">
 <p className="la-details-name">{openThreadInfo.name}</p>
 <dl className="la-details-list">
 <dt>Client</dt><dd>{detailsEng?.client ?? selectedEngagement?.client ?? "Not set"}</dd>
 <dt>Engagement</dt><dd>{detailsEngId ?? "Not set"}</dd>
 <dt>Year end</dt><dd>{detailsEng?.yearEnd || selectedEngagement?.yearEnd || "Not set"}</dd>
 </dl>
 <div className="la-details-sec">
 <span className="la-details-label">Files in this thread</span>
 {threadFiles.length ? (
 <ul className="la-details-files">
 {threadFiles.map((file) => (
 <li key={file.name}>
 <button type="button" className="la-details-file" onClick={() => reopenFile(file)}>
 <span className="la-details-file-ic" aria-hidden="true">{file.source === "luka" ? <FileSpreadsheet size={16} strokeWidth={1.5} /> : <FileText size={16} strokeWidth={1.5} />}</span>
 <span className="la-details-file-txt">
 <span className="la-details-file-name">{file.name}</span>
 <span className="la-details-file-meta">{versionsOf(file)[0]} · {file.source === "luka" ? "generated by Luka" : "source document"}</span>
 </span>
 </button>
 </li>
 ))}
 </ul>
 ) : (
 <p className="la-details-empty">No files yet</p>
 )}
 </div>
 <dl className="la-details-list">
 <dt>Created by</dt><dd>{DEMO_USER_FIRST_NAME} (you)</dd>
 <dt>Created</dt><dd>{fmtDateTime(railThread?.createdAt ?? openThreadInfo.lastActivityAt)}</dd>
 <dt>Last activity</dt><dd>{formatRelative(openThreadInfo.lastActivityAt)}</dd>
 <dt>Model</dt><dd>{selectedModel}</dd>
 <dt>Credits used</dt><dd>{fmtCredits(thisThreadCredits ?? 0)}</dd>
 </dl>
 </div>
 )}
 </div>
 </aside>
 )}
 {/* Document viewer panel — workspace FinancialStatementPreview style */}
 {pbcViewingDoc && (
 <div className="flex-1 flex flex-col overflow-hidden" style={{ background: "hsl(220 30% 97%)", borderLeft: "1px solid hsl(220 20% 90%)" }}>
 {/* Header */}
 <div
 className="flex items-center justify-between px-4 py-2.5 shrink-0"
 style={{ background: "white", borderBottom: "1px solid hsl(220 20% 90%)" }}
 >
 <div className="flex items-center gap-2.5 min-w-0">
 <button
 onClick={() => { setPBCViewingDoc(null); setPBCEditing(false); setPBCEditDirty(false); }}
 className="shrink-0 p-1 rounded hover:bg-muted transition-colors"
 style={{ color: PBC_SUBTLE }}
 >
 <PanelLeftClose className="h-4 w-4" />
 </button>
 <span
 className="text-sm font-semibold truncate"
 style={{ color: PBC_HEAD, fontFamily: PBC_FONT }}
 >
 {pbcViewingDoc.templateLabel}
 </span>
 </div>
 {pbcEditing ? (
 <div className="flex items-center gap-2 shrink-0">
 <button
 onClick={() => { setPBCEditing(false); setPBCEditDirty(false); }}
 className="px-4 py-2 rounded-[10px] text-[13px] font-semibold transition-colors hover:bg-[hsl(220_20%_96%)]"
 style={{ border: "1px solid hsl(220 20% 60%)", background: "white", color: PBC_BODY, fontFamily: PBC_FONT }}
 >
 Cancel
 </button>
 <button
 onClick={() => {
 if (pbcEditRef.current) setPBCDocHtml(pbcEditRef.current.innerHTML);
 setPBCEditing(false);
 setPBCEditDirty(false);
 }}
 disabled={!pbcEditDirty}
 className="px-4 py-2 rounded-[10px] text-[13px] font-semibold transition-colors"
 style={{
 border: `1px solid ${pbcEditDirty ? PBC_HEAD : "hsl(220 20% 85%)"}`,
 background: pbcEditDirty ? PBC_HEAD : "hsl(220 20% 92%)",
 color: pbcEditDirty ? "white" : "hsl(220 15% 60%)",
 cursor: pbcEditDirty ? "pointer" : "not-allowed",
 fontFamily: PBC_FONT,
 }}
 >
 Save
 </button>
 </div>
 ) : (
 <div className="flex items-center gap-2 shrink-0">
 <button
 onClick={() => {
 const w = window.open("", "_blank");
 if (!w) return;
 const bodyHtml = pbcPreviewRef.current?.innerHTML ?? "";
 w.document.write(`<!DOCTYPE html><html><head><title>${pbcViewingDoc?.templateLabel ?? "Document"}</title><style>
 body{font-family:'DM Sans',Arial,sans-serif;font-size:13px;color:#1b2337;max-width:820px;margin:40px auto;padding:0 48px;line-height:1.7}
 h1{font-size:20px;font-weight:700;color:#193565;margin:0 0 12px}
 h2{font-size:15px;font-weight:700;color:#193565;margin:24px 0 8px;padding-bottom:5px;border-bottom:2px solid rgba(25,53,101,0.15)}
 h3{font-size:12px;font-weight:700;color:#193565;margin:16px 0 6px;text-transform:uppercase;letter-spacing:.05em}
 hr{border:none;border-top:1px solid #dde1ea;margin:18px 0}
 p,li{margin:4px 0}
 strong{font-weight:600}
 table{width:100%;border-collapse:collapse;margin:12px 0}
 th{padding:8px 12px;text-align:left;font-size:12px;font-weight:700;color:#193565;border-bottom:2px solid #e5e9f0;background:#f5f7fb}
 td{padding:8px 12px;font-size:13px;vertical-align:top;border-bottom:1px solid #e5e9f0}
 @media print{body{margin:20px auto}}
 </style></head><body>${bodyHtml}</body></html>`);
 w.document.close();
 setTimeout(() => { w.focus(); w.print(); }, 300);
 }}
 className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[13px] font-semibold transition-colors hover:bg-[hsl(220_20%_96%)]"
 style={{ border: "1px solid hsl(220 20% 85%)", background: "white", color: PBC_BODY, fontFamily: PBC_FONT }}
 >
 <Download className="h-3.5 w-3.5" /> Download PDF
 </button>
 <EditMenuDropdown
 onEditManually={() => {
 const html = pbcPreviewRef.current?.innerHTML ?? "";
 setPBCDocHtml(html);
 setPBCEditDirty(false);
 setPBCEditing(true);
 }}
 onTellLuka={() => {}}
 />
 </div>
 )}
 </div>
 {/* Scrollable document body */}
 <div className="flex-1 overflow-auto px-6 py-8">
 <div
 className="mx-auto"
 style={{
 width: "min(820px, 100%)",
 background: "white",
 borderRadius: 14,
 boxShadow: "0 8px 32px hsl(220 30% 30% / 0.08), 0 1px 8px hsl(220 20% 40% / 0.06)",
 border: pbcEditing ? "2px solid hsl(265 75% 60% / 0.35)" : "1px solid hsl(220 20% 90%)",
 overflow: "hidden",
 fontFamily: PBC_FONT,
 transition: "border-color 0.15s",
 }}
 >
 <div style={{ height: 6, background: PBC_HEAD }} />
 <div style={{ padding: "32px 48px", minHeight: 600 }}>
 {pbcEditing ? (
 <PBCEditableContent
 html={pbcDocHtml ?? ""}
 editRef={pbcEditRef}
 onDirty={() => setPBCEditDirty(true)}
 />
 ) : (
 <div ref={pbcPreviewRef}>
 {pbcDocHtml !== null ? (
 <div dangerouslySetInnerHTML={{ __html: pbcDocHtml }} />
 ) : (
 <PBCDocContent content={pbcDocContent} />
 )}
 </div>
 )}
 </div>
 <div style={{ height: 6, background: PBC_HEAD }} />
 </div>
 </div>
 </div>
 )}
 </div>
 </div>
 </motion.div>

 {/* Minimized tile: orb + "Luka", live thread counts; a line opens that thread */}
 <AnimatePresence>
 {/* LUKA_EXTRAS: bottom-right minimised tile. Frame: minimising shows a count on the header Luka button instead */}
 {LUKA_EXTRAS && isMinimized && !tileDismissed && (
 <motion.div
 key="la-mini"
 role="region"
 aria-label="Luka, minimized"
 className="luka-alive la-mini"
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 exit={{ opacity: 0, y: 12 }}
 transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
 >
 <div className="la-mini-head">
 <button type="button" className="la-mini-restore" onClick={() => setIsMinimized(false)} aria-label="Restore Luka">
 <span className={cn("la-mini-orb", tileWorking.length > 0 && "is-busy")} aria-hidden="true" />
 <span className="la-mini-name">Luka</span>
 </button>
 <Tooltip>
 <TooltipTrigger asChild>
 <button type="button" className="la-mini-x" onClick={() => setTileDismissed(true)} aria-label="Dismiss">
 <X size={16} strokeWidth={1.5} />
 </button>
 </TooltipTrigger>
 <TooltipContent side="top" sideOffset={6} className="la-tooltip"><p>Dismiss</p></TooltipContent>
 </Tooltip>
 </div>
 {(tileWorking.length > 0 || tileAttention.length > 0) && (
 <div className="la-mini-lines">
 {tileWorking.length > 0 && (
 <button type="button" className="la-mini-line is-working" onClick={() => openFromTile(tileWorking[0].id)} title={tileWorking[0].name}>
 <span className="la-mini-slot" aria-hidden="true"><span className="la-mini-ring" /></span>
 <span className="la-mini-lt">{tileWorking.length} in progress</span>
 </button>
 )}
 {tileAttention.length > 0 && (
 <button type="button" className="la-mini-line" onClick={() => openFromTile(tileAttention[0].id)} title={tileAttention[0].name}>
 <span className="la-mini-slot" aria-hidden="true"><span className="la-ri-dot" /></span>
 <span className="la-mini-lt">{tileAttention.length} need{tileAttention.length === 1 ? "s" : ""} attention</span>
 </button>
 )}
 </div>
 )}
 </motion.div>
 )}
 </AnimatePresence>
 </>
 )}
 </AnimatePresence>
 );
}

export default AskLukaOverlay;
