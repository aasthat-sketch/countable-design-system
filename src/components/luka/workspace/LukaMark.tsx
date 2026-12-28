import { cn } from "@/lib/utils";

/** Luka's mark beside its messages: the orb Threads uses. It moves only while Luka works. */
export function LukaMark({ working = false }: { working?: boolean }) {
  return <span role="img" aria-label="Luka" className={cn("la-ws-orb", working && "is-working")} />;
}
