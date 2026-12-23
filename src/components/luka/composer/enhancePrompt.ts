/**
 * Enhance prompt: rewrites a draft for clarity and specificity using the selected client and period.
 *
 * MOCK. Fixed examples and a ~1.2s delay, no AI call. Swap the body for the real API later;
 * keep the signature and the result shape so LukaComposer does not change.
 */
export type EnhanceContext = {
  /** Selected client, e.g. "Northline Precision Manufacturing Inc." */
  client?: string;
  /** Selected period, e.g. "FY Dec 31, 2025" */
  period?: string;
  /** Names of files attached to the draft */
  files?: string[];
};

export type EnhanceResult =
  | { kind: "rewrite"; text: string }
  /** The draft is too vague to rewrite without guessing: ask one short question instead */
  | { kind: "question"; question: string };

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); reject(new DOMException("Aborted", "AbortError")); }, { once: true });
  });

const VAGUE = /^(please\s+)?(check|look at|review|fix|do|help with|go over)(\s+(this|it|that|these))?[.!?]*$/i;

export async function enhancePrompt(
  draft: string,
  context: EnhanceContext,
  opts: { signal?: AbortSignal; attempt?: number } = {},
): Promise<EnhanceResult> {
  await wait(1200, opts.signal);
  // Test switch for the failed state (design review): window.__lukaEnhanceFail = true
  if (typeof window !== "undefined" && (window as unknown as { __lukaEnhanceFail?: boolean }).__lukaEnhanceFail) throw new Error("Enhance unavailable");
  const text = draft.trim();
  const client = context.client ?? "the client";
  const period = context.period ?? "the current period";
  const file = context.files?.[0];

  if (VAGUE.test(text)) {
    return { kind: "question", question: file ? `What should I check in ${file}?` : "What should I check?" };
  }
  if (/aged|receivable|\bar\b|allowance/i.test(text)) {
    return {
      kind: "rewrite",
      text: opts.attempt && opts.attempt > 1
        ? `For ${client}, ${period}: split receivables over 90 days into disputed and slow-paying, compare each with Dec 31, 2024, and say whether the allowance for doubtful accounts covers them. Propose an adjusting entry if it does not.`
        : `Review aged receivables for ${client}, ${period}.\n1. List customers over 90 days, split into disputed and slow-paying.\n2. Compare each bucket with Dec 31, 2024.\n3. Assess whether the allowance for doubtful accounts is sufficient and propose an adjusting entry if not.`,
    };
  }
  if (/reconcil|bank/i.test(text)) {
    return {
      kind: "rewrite",
      text: `Reconcile the October 2026 bank statement${file ? ` (${file})` : ""} to GL 1010 for ${client}, ${period}. List each reconciling item with its amount and flag anything over $5,000.`,
    };
  }
  return { kind: "rewrite", text: `${text.replace(/[.?!]*$/, "")} for ${client}, ${period}. Name the accounts, amounts and dates involved.` };
}
