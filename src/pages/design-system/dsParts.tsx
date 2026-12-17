/* Shared layout pieces for /design-system (used by the Countable platform tab and the Luka tab) */
import React from "react";

export function SpecRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-1.5 border-b border-border/50 last:border-0">
      <span className="text-label-sm font-medium text-muted-foreground w-32 shrink-0">{label}</span>
      <span className="text-body-sm flex-1">{value}</span>
    </div>
  );
}

export function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-title-md text-foreground">{title}</h3>
        {description && <p className="text-body-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function SampleCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h4 className="text-title-sm text-foreground">{title}</h4>
      {children}
    </div>
  );
}
