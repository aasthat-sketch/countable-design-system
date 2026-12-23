/**
 * Luka's one tooltip (reference: Claude's tooltips). Drop-in for "@/components/ui/tooltip" inside Luka, the review
 * controls and the Ask Luka button, so every Luka tooltip looks and behaves the same:
 * - 12px regular / 16px, white on Luka's dark neutral (#181b1f, --la-text), padding 4px 8px, radius 6px, no arrow,
 *   max width 240px (wraps after that). Shortcuts sit after the label in muted white, 6px apart (.la-tip-kbd).
 * - 6px from the trigger, preferring below (the collapsed thread-list strip keeps "right"); flips to stay inside the
 *   viewport and, for triggers inside Luka, inside Luka's bounds.
 * - Opens after 400ms of hover, instantly when moving to the next icon while one is showing; hides at once on leave.
 *   Fades in over 100ms, instantly under reduced motion. Keyboard focus opens it too (Radix).
 * Styles: .la-tooltip in luka-alive.css.
 */
import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

export const LUKA_TIP_DELAY = 400;
export const LUKA_TIP_SKIP = 300;
export const LUKA_TIP_OFFSET = 6;

// The trigger element, so the content can keep inside Luka when the trigger is in Luka
const TriggerCtx = React.createContext<React.MutableRefObject<HTMLElement | null> | null>(null);

export const TooltipProvider = ({ children }: { children: React.ReactNode; delayDuration?: number; skipDelayDuration?: number }) => (
  <TooltipPrimitive.Provider delayDuration={LUKA_TIP_DELAY} skipDelayDuration={LUKA_TIP_SKIP}>{children}</TooltipPrimitive.Provider>
);

export const Tooltip = ({ children, delayDuration: _ignored, ...props }: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>) => {
  const trigger = React.useRef<HTMLElement | null>(null);
  return (
    <TriggerCtx.Provider value={trigger}>
      <TooltipPrimitive.Root delayDuration={LUKA_TIP_DELAY} disableHoverableContent {...props}>{children}</TooltipPrimitive.Root>
    </TriggerCtx.Provider>
  );
};

export const TooltipTrigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger>>((props, ref) => {
  const trigger = React.useContext(TriggerCtx);
  const setRef = (el: HTMLButtonElement | null) => {
    if (trigger) trigger.current = el;
    if (typeof ref === "function") ref(el); else if (ref) ref.current = el;
  };
  return <TooltipPrimitive.Trigger ref={setRef} {...props} />;
});
TooltipTrigger.displayName = "LukaTooltipTrigger";

export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, side, sideOffset: _offset, children, ...props }, ref) => {
  const trigger = React.useContext(TriggerCtx);
  const luka = trigger?.current?.closest(".luka-alive") ?? null;
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={ref}
        side={side === "right" ? "right" : "bottom"}
        sideOffset={LUKA_TIP_OFFSET}
        collisionPadding={4}
        collisionBoundary={luka ?? undefined}
        className={cn("la-tooltip", className)}
        {...props}
      >
        {children}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
});
TooltipContent.displayName = "LukaTooltipContent";

/** Shorthand: <LukaTip label="Search" shortcut="⌘K"><button …/></LukaTip> */
export const LukaTip = ({ label, shortcut, side, children }: { label: string; shortcut?: string; side?: "bottom" | "right"; children: React.ReactElement }) => (
  <Tooltip>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    <TooltipContent side={side}>{label}{shortcut && <span className="la-tip-kbd">{shortcut}</span>}</TooltipContent>
  </Tooltip>
);
