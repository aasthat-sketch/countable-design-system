import { useId } from "react";
import { Sparkles } from "lucide-react";
import { LUKA_STARS } from "@/components/LukaIcon";
import { cn } from "@/lib/utils";
import { LUKA_FEATURES } from "./featureFlags";

/** 28px in the empty-state greeting, 16px everywhere else */
export const LUKA_MARK_SIZE = { default: 16, greeting: 28 };

type Place = "button" | "greeting" | "status" | "avatar" | "tile" | "workspace";
interface LukaMarkProps {
  place?: Place;
  working?: boolean;
  className?: string;
}

/** The original Luka sparkle, flat: one colour from the theme (--la-mark-from/to), or the text colour with `plain` */
export function LukaSparkle({ size = LUKA_MARK_SIZE.default, plain = false, className }: { size?: number; plain?: boolean; className?: string }) {
  const id = useId();
  return (
    <svg className={cn("la-mark", className)} width={size} height={size} viewBox="0 0 20 20" fill={plain ? "currentColor" : `url(#${id})`} aria-hidden="true">
      {!plain && (
        <linearGradient id={id}>
          <stop offset="0" className="la-mark-from" />
          <stop offset="1" className="la-mark-to" />
        </linearGradient>
      )}
      <path d={LUKA_STARS.join(" ")} />
    </svg>
  );
}

/** Luka's mark, wherever it appears. Still at rest; it pulses only on the Ask Luka button and the status line, while Luka works. */
export function LukaMark({ place = "workspace", working = false, className }: LukaMarkProps) {
  if (LUKA_FEATURES.lukaMark === "orb") return <LukaOrb place={place} working={working} className={className} />;
  switch (place) {
    case "button":
    case "status":
      return <LukaSparkle plain={place === "button"} className={cn(working && "is-working", className)} />;
    case "greeting":
      return <div className={cn("la-hero is-mark", className)} aria-hidden="true"><LukaSparkle size={LUKA_MARK_SIZE.greeting} /></div>;
    // The avatar keeps its slot, so the text beside it doesn't move
    case "avatar":
    case "tile":
      return <span className={cn("la-avatar", className)} aria-hidden="true"><LukaSparkle /></span>;
    case "workspace":
      return <span role="img" aria-label="Luka" className={cn("la-mark-ws", className)}><LukaSparkle /></span>;
  }
}

/** Hidden for now: the orb, as it was (featureFlags.ts, lukaMark: "orb"). The Ask Luka button had the Lucide sparkle then. */
function LukaOrb({ place, working, className }: Required<Pick<LukaMarkProps, "place" | "working">> & { className?: string }) {
  switch (place) {
    case "button":
      return <Sparkles className={cn("luka-pill-orb", className)} aria-hidden="true" />;
    case "greeting":
      return (
        <div className={cn("la-hero", working && "is-working", className)} aria-hidden="true">
          <span className="la-hero-halo" />
          <span className="la-hero-orb"><span className="la-hero-shine" /></span>
          <span className="la-hero-p p1" />
          <span className="la-hero-p p2" />
          <span className="la-hero-p p3" />
          <span className="la-hero-p p4" />
        </div>
      );
    case "status":
      return <span className={cn("la-status-orb", className)} aria-hidden="true" />;
    case "avatar":
      return <span className={cn("la-avatar la-avatar-luka", working && "is-busy", className)} aria-hidden="true" />;
    case "tile":
      return <span className={cn("la-mini-orb", working && "is-busy", className)} aria-hidden="true" />;
    case "workspace":
      return <span role="img" aria-label="Luka" className={cn("la-ws-orb", working && "is-working", className)} />;
  }
}
