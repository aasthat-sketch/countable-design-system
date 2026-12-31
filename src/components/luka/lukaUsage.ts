/**
 * Luka usage (demo data only). Matches the platform's Billing › AI Credits & Usage page (/settings/billing/ai):
 * one shared firm balance of thread credits, plus workspace autopilots; usage is counted "this month".
 * There is no renewing pool and no daily limit: firms start with a welcome allowance and top up pay-as-you-go.
 * The rail dial, the usage popover and Settings › Usage all read from here so the numbers never drift apart.
 */
import { CURRENT_USER } from "@/lib/useTimeEntries";

/** The platform's Luka billing page; "Manage billing" leaves Luka for it */
export const LUKA_BILLING_ROUTE = "/settings/billing/ai";

export type TeamUsage = { name: string; credits: number; runs: number; you?: boolean };

/** Team members' use this month (thread credits and workspace autopilot runs); sums to the firm's use */
const TEAM: TeamUsage[] = [
  { name: "Maya Thompson", credits: 86, runs: 1 },
  { name: CURRENT_USER.name, credits: 38, runs: 1, you: true },
  { name: "Daniel Okafor", credits: 54, runs: 0 },
  { name: "Sofia Martins", credits: 47, runs: 0 },
  { name: "Liam Ross", credits: 29, runs: 0 },
];

export type LukaUsage = {
  /** Thread credits left in the shared firm balance */
  creditsAvailable: number;
  /** Thread credits the firm used this month */
  creditsUsed: number;
  /** Share of this month's balance used (used ÷ (used + available)), 0–100: drives the dial and bar colour */
  pct: number;
  autopilotsAvailable: number;
  autopilotsUsed: number;
  me: TeamUsage;
  /** Sorted by thread credits, most first */
  team: TeamUsage[];
};

const BALANCE = 1000; // this month's starting balance (used + available)

/** Dev only: ?usagePct=25|70|92 previews the dial's low / approaching / near-limit levels */
const previewPct = (): number | null => {
  if (!import.meta.env.DEV || typeof window === "undefined") return null;
  const q = Number(new URLSearchParams(window.location.search).get("usagePct"));
  return Number.isFinite(q) && q > 0 ? Math.min(100, Math.round(q)) : null;
};

export const getLukaUsage = (): LukaUsage => {
  const teamUsed = TEAM.reduce((a, t) => a + t.credits, 0);
  const pv = previewPct();
  const creditsUsed = pv === null ? teamUsed : Math.round((BALANCE * pv) / 100);
  const creditsAvailable = BALANCE - creditsUsed;
  const team = [...TEAM].sort((a, b) => b.credits - a.credits);
  return {
    creditsAvailable,
    creditsUsed,
    pct: Math.round((creditsUsed / BALANCE) * 100),
    autopilotsAvailable: 3,
    autopilotsUsed: team.reduce((a, t) => a + t.runs, 0),
    me: TEAM.find((t) => t.you)!,
    team,
  };
};

/** One rule for the dial and every bar: Luka purple under 60%, warning 60–85%, red 85% and above */
export const usageLevelOf = (pct: number) => (pct >= 85 ? "is-high" : pct >= 60 ? "is-mid" : "is-low");

/** Whole numbers with thousands separators, as on the billing page (746, 1,000) */
export const fmtCount = (n: number) => n.toLocaleString("en-US");
export const plural = (n: number, one: string, many = `${one}s`) => `${fmtCount(n)} ${n === 1 ? one : many}`;
