import { TriangleAlert } from "lucide-react";
import { LukaSparkle } from "./LukaMark";

const STEPS = [
  "Click the Engagements icon in the left menu.",
  "Open the engagement and click Reauthorize in the popup.",
  "Return to Luka to continue.",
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
        <p>Xero permissions for this engagement have changed. Luka cannot work on this engagement until it is reauthorized.</p>
        <div className="mt-3 rounded-[8px] border border-[hsl(218_13%_88%)] p-4">
          {/* The Warning banner's icon and title colours */}
          <div className="flex items-center gap-2 font-semibold text-amber-900">
            <TriangleAlert className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            Action required
          </div>
          {/* In line with the title, not the icon */}
          <ol className="mt-2 space-y-1 pl-6">
            {STEPS.map((step, i) => (
              <li key={step} className="flex">
                <span className="w-5 shrink-0 tabular-nums" aria-hidden="true">{i + 1}.</span>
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
