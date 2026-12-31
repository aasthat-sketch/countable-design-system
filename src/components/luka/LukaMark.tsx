import { useId } from "react";
import { Sparkles } from "lucide-react";
import { LUKA_STARS } from "@/components/LukaIcon";
import { cn } from "@/lib/utils";
import { LUKA_FEATURES } from "./featureFlags";

/** 28px in the empty-state greeting, 16px everywhere else */
export const LUKA_MARK_SIZE = { default: 16, greeting: 28 };

/** The custom stars are one path, so they pulse where the Lucide icon twinkles */
export const LUKA_WORKING_MOTION = LUKA_FEATURES.lukaMark === "custom" && LUKA_FEATURES.lukaWorkingMotion === "twinkle" ? "pulse" : LUKA_FEATURES.lukaWorkingMotion;

type Place = "button" | "greeting" | "status" | "avatar" | "tile" | "workspace";
interface LukaMarkProps {
  place?: Place;
  working?: boolean;
  className?: string;
}

/** Luka's sparkle, flat: the accent (the theme's two ends, --la-mark-from/to), or the text colour with `plain`.
 *  The Lucide icon from the first Ask Luka button, or the custom three stars (featureFlags.ts, lukaMark). */
export function LukaSparkle({ size = LUKA_MARK_SIZE.default, plain = false, className }: { size?: number; plain?: boolean; className?: string }) {
  const id = useId();
  const custom = LUKA_FEATURES.lukaMark === "custom";
  const paint = plain ? "currentColor" : `url(#${id})`;
  const cls = cn("la-mark", !plain && "is-accent", className);
  // Across the icon's box, not each path's: a straight line has no box of its own to paint
  const gradient = !plain && (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={2} x2={custom ? 18 : 22} y1={0} y2={0}>
      <stop offset="0" className="la-mark-from" />
      <stop offset="1" className="la-mark-to" />
    </linearGradient>
  );
  if (custom) {
    return <svg className={cls} width={size} height={size} viewBox="0 0 20 20" fill={paint} aria-hidden="true">{gradient}<path d={LUKA_STARS.join(" ")} /></svg>;
  }
  return <Sparkles className={cls} size={size} strokeWidth={1.5} stroke={paint} aria-hidden="true">{gradient}</Sparkles>;
}

/** Luka's mark, wherever it appears. Still at rest; it moves only on the Ask Luka button and the status line, while Luka works. */
export function LukaMark({ place = "workspace", working = false, className }: LukaMarkProps) {
  if (LUKA_FEATURES.lukaMark === "orb") return <LukaOrb place={place} working={working} className={className} />;
  switch (place) {
    case "button":
    case "status":
      return <LukaSparkle plain={place === "button"} className={cn(working && `is-${LUKA_WORKING_MOTION}`, className)} />;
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
