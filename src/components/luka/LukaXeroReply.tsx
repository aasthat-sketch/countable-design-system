import { TriangleAlert } from "lucide-react";
import { LukaSparkle } from "./LukaMark";

const STEPS = [
  "Click the Engagements icon in the left menu.",
  "Open this engagement and click Reauthorize in the popup.",
  "Come back here and continue.",
];

/**
 * Tells the user, as a normal reply in Threads, to reauthorize Xero in the engagement itself (see getXeroConnectionState).
 * No buttons or links, and it doesn't name the engagement. Workspaces has its own card, LukaXeroActionRequired.
 * Luka's panel is light in dark mode too, so the colours are fixed.
 */
export function LukaXeroReply({ time }: { time: React.ReactNode }) {
  return (
    <div className="flex w-full items-start gap-3 text-left text-[15px] font-normal leading-[1.45] text-[hsl(213_50%_15%)]">
      <LukaSparkle size={28} />
      <div className="min-w-0 flex-1">
        <p>Xero permissions for this engagement have changed. I can't work on it until it's reauthorized.</p>
        <div className="mt-3 overflow-hidden rounded-[8px] border border-[hsl(218_13%_88%)]">
          <div className="flex items-center gap-2 bg-[hsl(210_40%_96%)] px-3 py-2.5 text-[14px] font-semibold text-[hsl(28_97%_44%)]">
            <TriangleAlert className="h-4 w-4 shrink-0 text-[hsl(38_92%_50%)]" aria-hidden="true" />
            Action required
          </div>
          <ol>
            {STEPS.map((step, i) => (
              <li key={step} className="flex border-t border-[hsl(218_13%_88%)] px-3 py-2.5">
                <span className="w-7 shrink-0 tabular-nums" aria-hidden="true">{i + 1}</span>
                <span className="min-w-0">{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-2">{time}</div>
      </div>
    </div>
  );
}
