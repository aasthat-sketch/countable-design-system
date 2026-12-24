import { AlertTriangle, Lock, Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageBannerVariants } from "@/components/ui/page-banner-variants";
import { cn } from "@/lib/utils";

const amber = pageBannerVariants.warning;

// Centre of each pill, from the centre of the circles
const STEPS = [
  { label: "Verify Engagement", x: 0, y: -124, classes: "bg-[#1C63A6] text-white" },
  { label: "Luka to Prepare", x: 128, y: -8, classes: "bg-[#EDE7F6] text-[#6B46C1]" },
  { label: "Review the file", x: 0, y: 118, classes: "bg-[#E8F0FE] text-[#1C63A6]" },
  { label: "Complete", x: -141, y: -8, classes: "bg-[#0C2D55] text-white" },
];

/** The four automation steps around Luka's bolt. Blocked: stopped before "Verify Engagement". */
function CycleDiagram({ blocked = false }: { blocked?: boolean }) {
  return (
    <div className="relative h-[272px] w-[400px] max-w-full shrink-0" role="img" aria-label={`${blocked ? "Automation is blocked before it starts. " : ""}Steps: ${STEPS.map(s => s.label).join(", ")}`}>
      {[260, 213, 170].map(size => (
        <span key={size} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border/50" style={{ width: size, height: size }} />
      ))}
      <span
        data-cycle-icon
        className={cn(
          "absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border",
          blocked ? amber.classes : "border-transparent bg-[#0C2D55] text-white",
        )}
      >
        {blocked ? <AlertTriangle className={cn("h-6 w-6", amber.iconClass)} /> : <Zap className="h-5 w-5" fill="currentColor" />}
      </span>
      {STEPS.map((step, i) => {
        const isStop = blocked && i === 0;
        return (
          <span
            key={step.label}
            className={cn(
              "absolute left-1/2 top-1/2 inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-[12px] font-semibold",
              isStop ? amber.classes : cn("border-transparent", blocked ? "bg-muted text-foreground/45" : step.classes),
            )}
            style={{ transform: `translate(calc(-50% + ${step.x}px), calc(-50% + ${step.y}px))` }}
          >
            {isStop && <Lock className={cn("h-3 w-3", amber.iconClass)} />}
            {step.label}
          </span>
        );
      })}
    </div>
  );
}

function CycleScreen({ blocked, chip, title, body, children }: { blocked?: boolean; chip?: React.ReactNode; title: string; body?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white px-8 py-10">
      <div className="m-auto flex w-full max-w-[480px] flex-col items-center text-center" role={blocked ? "status" : undefined}>
        <CycleDiagram blocked={blocked} />
        {chip && <div className="mt-6">{chip}</div>}
        <h2 className={cn("max-w-[410px] text-[18px] font-semibold leading-[23px] text-foreground", chip ? "mt-4" : "mt-3")}>{title}</h2>
        {body && <p className="mt-2 text-balance text-[14px] leading-5 text-muted-foreground">{body}</p>}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{children}</div>
      </div>
    </div>
  );
}

/** Workspaces with no engagement added. */
export function WorkspaceEmptyState({ onAddEngagement }: { onAddEngagement: () => void }) {
  return (
    <CycleScreen title="Add an engagement to the workspace to start automation">
      <Button onClick={onAddEngagement}><Plus aria-hidden="true" />Engagement</Button>
    </CycleScreen>
  );
}

interface WorkspaceBlockedStateProps {
  clientName: string;
  engagementId: string;
  onGoToEngagement: () => void;
  onChooseAnother: () => void;
}

/** The engagement's client has to reauthorize Xero before anything starts (see getXeroConnectionState). */
export function WorkspaceBlockedState({ clientName, engagementId, onGoToEngagement, onChooseAnother }: WorkspaceBlockedStateProps) {
  return (
    <CycleScreen
      blocked
      chip={
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium", amber.classes)}>
          <AlertTriangle className={cn("h-3.5 w-3.5 shrink-0", amber.iconClass)} aria-hidden="true" />
          {engagementId} · Xero needs reauthorization
        </span>
      }
      title="Reauthorize Xero to start this workspace"
      body={<>Permissions in Xero have changed for <strong className="font-semibold text-foreground">{clientName}</strong>. Open the engagement and click Reauthorize, then come back to continue.</>}
    >
      <Button onClick={onGoToEngagement}>Go to engagement</Button>
      <Button variant="outline" onClick={onChooseAnother}>Choose another engagement</Button>
    </CycleScreen>
  );
}

/** Shown once a blocked workspace's client is reauthorized: nothing starts until the user says so. */
export function WorkspaceReadyState({ engagementId, onStart }: { engagementId: string; onStart: () => void }) {
  return (
    <CycleScreen
      chip={<span className="inline-flex items-center rounded-full border border-border px-3 py-1 text-[12px] font-medium text-foreground">{engagementId}</span>}
      title="This workspace is ready to start"
    >
      <Button onClick={onStart}>Verify Engagement</Button>
    </CycleScreen>
  );
}
