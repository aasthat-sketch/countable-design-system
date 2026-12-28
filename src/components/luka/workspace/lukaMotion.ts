/** Scroll behaviour for Luka's own scrolling: instant when the person asked for reduced motion. */
export const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
