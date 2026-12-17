/**
 * One menu surface for every Luka dropdown, menu and popover, modelled on the "Choose client" dropdown.
 * Container, rows, icon tiles, dividers, labels, search fields and motion all come from `.la-menu`
 * in luka-alive.css, so the menus can't drift apart. Built on the Radix primitives directly
 * (not the platform wrappers), so no platform menu styles leak in.
 */
import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* Framer-motion props for the menus Luka draws itself (Choose client, Attach): fade + 4px, 150ms */
export const lukaMenuMotion = (reduceMotion: boolean | null, from: "above" | "below" = "above") => {
  const y = from === "above" ? -4 : 4;
  return {
    initial: { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y },
    transition: { duration: reduceMotion ? 0 : 0.15, ease: [0.2, 0, 0, 1] as const },
  };
};

export const LukaMenu = DropdownMenuPrimitive.Root;
export const LukaMenuTrigger = DropdownMenuPrimitive.Trigger;
export const LukaMenuSub = DropdownMenuPrimitive.Sub;

export const LukaMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 6, collisionPadding = 16, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content ref={ref} sideOffset={sideOffset} collisionPadding={collisionPadding} className={cn("la-menu", className)} {...props} />
  </DropdownMenuPrimitive.Portal>
));
LukaMenuContent.displayName = "LukaMenuContent";

/* Submenu: 4px from the parent menu (8px padding + 1px border + 4px), its first row level with the parent row */
export const LukaMenuSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, sideOffset = 13, alignOffset = -9, collisionPadding = 16, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.SubContent ref={ref} sideOffset={sideOffset} alignOffset={alignOffset} collisionPadding={collisionPadding} className={cn("la-menu", className)} {...props} />
  </DropdownMenuPrimitive.Portal>
));
LukaMenuSubContent.displayName = "LukaMenuSubContent";

type RowProps = {
  /** Leading icon, drawn in the neutral 28px tile */
  icon?: React.ReactNode;
  /** Leading element drawn as is (e.g. a colour swatch), in place of the tile */
  lead?: React.ReactNode;
  title: React.ReactNode;
  /** Optional second line in secondary text; makes the row 48px */
  sub?: React.ReactNode;
  /** Short trailing text on the same line (e.g. ".pdf", a version) */
  hint?: React.ReactNode;
  /** Trailing check for the current choice */
  checked?: boolean;
  /** Trailing inline action (e.g. a small "Connect" button) */
  action?: React.ReactNode;
  danger?: boolean;
};

export const LukaMenuRowBody = ({ icon, lead, title, sub, hint, checked, action }: RowProps) => (
  <>
    {icon ? <span className="la-menu-ic" aria-hidden="true">{icon}</span> : lead}
    <span className="la-menu-txt">
      <span className="la-menu-title">{title}</span>
      {sub && <span className="la-menu-sub">{sub}</span>}
    </span>
    {hint && <span className="la-menu-hint">{hint}</span>}
    {action}
    {checked && <Check size={14} strokeWidth={2} className="la-menu-check" aria-label="Selected" />}
  </>
);

export const rowClass = ({ sub, danger, checked }: Pick<RowProps, "sub" | "danger" | "checked">, className?: string) =>
  cn("la-menu-row", sub && "is-two", danger && "is-danger", checked && "is-current", className);

export const LukaMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item>, "title"> & RowProps
>(({ className, icon, lead, title, sub, hint, checked, action, danger, ...props }, ref) => (
  <DropdownMenuPrimitive.Item ref={ref} className={rowClass({ sub, danger, checked }, className)} {...props}>
    <LukaMenuRowBody icon={icon} lead={lead} title={title} sub={sub} hint={hint} checked={checked} action={action} />
  </DropdownMenuPrimitive.Item>
));
LukaMenuItem.displayName = "LukaMenuItem";

export const LukaMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger>, "title"> & Pick<RowProps, "icon" | "title" | "sub">
>(({ className, icon, title, sub, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger ref={ref} className={rowClass({ sub }, className)} {...props}>
    <LukaMenuRowBody icon={icon} title={title} sub={sub} />
    <ChevronRight size={16} strokeWidth={1.5} className="la-menu-chev" aria-hidden="true" />
  </DropdownMenuPrimitive.SubTrigger>
));
LukaMenuSubTrigger.displayName = "LukaMenuSubTrigger";

export const LukaMenuSeparator = () => <DropdownMenuPrimitive.Separator className="la-menu-div" />;

/* Section label: sentence case, 12px, muted; an optional count in a neutral badge */
export const LukaMenuLabel = ({ children, count }: { children: React.ReactNode; count?: number }) => (
  <DropdownMenuPrimitive.Label className="la-menu-label">
    <span>{children}</span>
    {count !== undefined && <span className="la-menu-count">{count}</span>}
  </DropdownMenuPrimitive.Label>
);

/* Popovers (usage, share, report, feedback note): the same surface and motion */
export const LukaPopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, sideOffset = 6, collisionPadding = 16, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content ref={ref} sideOffset={sideOffset} collisionPadding={collisionPadding} className={cn("la-menu la-pop", className)} {...props} />
  </PopoverPrimitive.Portal>
));
LukaPopoverContent.displayName = "LukaPopoverContent";
