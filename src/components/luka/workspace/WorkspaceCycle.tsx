import { Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LukaXeroActionRequired } from "@/components/luka/LukaXeroActionRequired";

// Centre of each pill, from the centre of the circles
const STEPS = [
  { label: "Verify Engagement", x: 0, y: -124 },
  { label: "Luka to Prepare", x: 128, y: -8 },
  { label: "Review the file", x: 0, y: 118 },
  { label: "Complete", x: -141, y: -8 },
];

/** The four automation steps around Luka's bolt. */
function CycleDiagram() {
  return (
    <div className="relative h-[272px] w-[400px] max-w-full shrink-0" role="img" aria-label={`Steps: ${STEPS.map(s => s.label).join(", ")}`}>
      {[260, 213, 170].map(size => (
        <span key={size} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--la-field-line)]" style={{ width: size, height: size }} />
      ))}
      <span className="absolute left-1/2 top-1/2 la-ws-mark -translate-x-1/2 -translate-y-1/2">
        <Zap size={20} strokeWidth={1.5} aria-hidden="true" />
      </span>
      {STEPS.map(step => (
        <span
          key={step.label}
          className="la-ws-step absolute left-1/2 top-1/2"
          style={{ transform: `translate(calc(-50% + ${step.x}px), calc(-50% + ${step.y}px))` }}
        >
          {step.label}
        </span>
      ))}
    </div>
  );
}

/** Workspaces with no engagement added. */
export function WorkspaceEmptyState({ onAddEngagement }: { onAddEngagement: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-8 py-10">
      <div className="m-auto flex w-full max-w-[480px] flex-col items-center text-center">
        <CycleDiagram />
        <h2 className="la-ws-empty-title mt-3 max-w-[410px]">Add an engagement to the workspace to start automation</h2>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button className="la-new-c la-ws-cta" onClick={onAddEngagement}><Plus aria-hidden="true" />Engagement</Button>
        </div>
      </div>
    </div>
  );
}

/** A workspace whose client has to reauthorize Xero first: nothing starts until then (see getXeroConnectionState). */
export function WorkspaceXeroLocked({ engagementId }: { engagementId: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-8 py-10">
      <div className="m-auto flex w-full justify-center" role="status">
        <LukaXeroActionRequired engagementId={engagementId} />
      </div>
    </div>
  );
}
