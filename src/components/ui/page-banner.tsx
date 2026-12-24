import * as React from "react";
import { X } from "lucide-react";
import { pageBannerVariants, type PageBannerVariant } from "@/components/ui/page-banner-variants";
import { cn } from "@/lib/utils";

export type { PageBannerVariant };

interface PageBannerProps {
 variant: PageBannerVariant;
 title: string;
 description?: string;
 /** Shown on the right, before the dismiss button (e.g. a small button). */
 action?: React.ReactNode;
 onDismiss?: () => void;
 /** "alert" interrupts screen readers; use "status" for notices that can wait. */
 role?: "alert" | "status";
 className?: string;
}

export function PageBanner({ variant, title, description, action, onDismiss, role = "alert", className }: PageBannerProps) {
 const { icon, classes, iconClass } = pageBannerVariants[variant];
 return (
  <div role={role} className={cn("flex items-start gap-3 rounded-lg border px-4 py-3 text-sm", classes, className)}>
   <span className={cn("mt-0.5", iconClass)}>{icon}</span>
   <div className="flex-1 min-w-0">
    <p className="font-semibold leading-snug">{title}</p>
    {description && <p className="mt-0.5 opacity-80 leading-snug">{description}</p>}
   </div>
   {action && <div className="shrink-0 self-center">{action}</div>}
   {onDismiss && (
    <button
     onClick={onDismiss}
     className="ml-1 mt-0.5 rounded p-0.5 opacity-60 hover:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
     aria-label="Dismiss"
    >
     <X className="h-3.5 w-3.5" />
    </button>
   )}
  </div>
 );
}
