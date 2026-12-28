import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** The right panel's rows, the same in the File and Documents tabs. */
export const PANEL_ROW = "group flex items-center gap-2 px-3 min-h-10 py-2 rounded-[8px] min-w-0";
export const PANEL_ROW_TEXT = "flex-1 min-w-0 truncate text-[14.5px] leading-snug";

/** A section in the right panel, the same in both tabs: the heading only opens and closes it. */
export const PanelSection = ({ title, badge, children }: { title: string; badge?: ReactNode; children: ReactNode }) => {
  const [open, setOpen] = useState(true);
  return (
    <section className="mt-2" aria-label={title}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between px-3 py-2" style={{ borderTop: "1px solid var(--la-line)" }}>
        <span className="flex items-center gap-1.5">
          <span className="text-[13px] font-medium uppercase text-left" style={{ color: "var(--la-text)" }}>{title}</span>
          {badge}
        </span>
        <ChevronDown size={13} aria-hidden="true" className={cn("shrink-0 transition-transform motion-reduce:transition-none", !open && "-rotate-90")} style={{ color: "var(--la-text-2)" }} />
      </button>
      {open && <div className="flex flex-col">{children}</div>}
    </section>
  );
};
