import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LukaMark } from "../LukaMark";

/** The column a workspace's messages are in, starting at the top. */
export function WorkspaceColumn({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("w-full max-w-full md:max-w-[92%] lg:max-w-[960px] mx-auto px-6 py-8 transition-all duration-500 ease-out", className)}>{children}</div>;
}

/** Luka's message in a workspace: the mark on the left, the message beside it, starting at the top left. */
export function WorkspaceMessage({ working = false, children }: { working?: boolean; children: ReactNode }) {
  return (
    <WorkspaceColumn>
      <div className="flex items-start gap-4">
        <div className="shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
          <LukaMark working={working} />
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </WorkspaceColumn>
  );
}

/** The time under a message, e.g. "10:52 PM". */
export const messageTime = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export const MESSAGE_TIME_CLASS = "mt-4 text-[12px] text-[color:var(--la-text-2)]";
