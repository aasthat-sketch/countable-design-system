import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * Tells the user to reauthorize Xero in the engagement itself (see getXeroConnectionState). Luka never asks for it here,
 * so this has no buttons or links. It is a message from Luka: put her mark on its left. It fills the message column.
 */
export function LukaXeroActionRequired({ engagementId }: { engagementId: string }) {
  return (
    <div className="flex w-full items-start gap-3 rounded-[10px] border border-amber-200 bg-amber-50 p-4 text-left dark:border-amber-800 dark:bg-amber-950">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
      {/* 0.875rem rather than text-sm, which index.css forces to 1rem */}
      <div className="min-w-0 flex-1 text-[0.875rem] leading-5 text-foreground">
        <Badge variant="warning" className="bg-white dark:border-amber-800 dark:bg-transparent dark:text-amber-400">Action required</Badge>
        <p className="mt-2.5 text-[1rem] font-bold leading-6">Reauthorization required</p>
        <p className="mt-1">
          Xero permissions for {engagementId} have changed. Luka can't work on this engagement until it's reauthorized.
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          <li>Open {engagementId} from Engagements.</li>
          <li>Click Reauthorize.</li>
          <li>Come back here and continue.</li>
        </ol>
      </div>
    </div>
  );
}
