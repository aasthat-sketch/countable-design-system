import { Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Centre of each pill, from the centre of the circles
const STEPS = [
  { label: "Verify Engagement", x: 0, y: -124, classes: "bg-[#1C63A6] text-white" },
  { label: "Luka to Prepare", x: 128, y: -8, classes: "bg-[#EDE7F6] text-[#6B46C1]" },
  { label: "Review the file", x: 0, y: 118, classes: "bg-[#E8F0FE] text-[#1C63A6]" },
  { label: "Complete", x: -141, y: -8, classes: "bg-[#0C2D55] text-white" },
];

/** The four automation steps around Luka's bolt. */
function CycleDiagram() {
  return (
    <div className="relative h-[272px] w-[400px] max-w-full shrink-0" role="img" aria-label={`Steps: ${STEPS.map(s => s.label).join(", ")}`}>
      {[260, 213, 170].map(size => (
        <span key={size} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border/50" style={{ width: size, height: size }} />
      ))}
      <span className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border border-transparent bg-[#0C2D55] text-white">
        <Zap className="h-5 w-5" fill="currentColor" />
      </span>
      {STEPS.map(step => (
        <span
          key={step.label}
          className={cn("absolute left-1/2 top-1/2 inline-flex h-6 items-center whitespace-nowrap rounded-full border border-transparent px-3 text-[12px] font-semibold", step.classes)}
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
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white px-8 py-10">
      <div className="m-auto flex w-full max-w-[480px] flex-col items-center text-center">
        <CycleDiagram />
        <h2 className="mt-3 max-w-[410px] text-[18px] font-semibold leading-[23px] text-foreground">Add an engagement to the workspace to start automation</h2>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={onAddEngagement}><Plus aria-hidden="true" />Engagement</Button>
        </div>
      </div>
    </div>
  );
}
