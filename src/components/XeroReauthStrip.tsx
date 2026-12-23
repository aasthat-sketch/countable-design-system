import { Button } from "@/components/ui/button";
import { PageBanner } from "@/components/ui/page-banner";
import { openAccountingIntegration } from "@/lib/accountingIntegration";
import { cn } from "@/lib/utils";

/** Shown above a locked engagement (see useEngagementXeroReauth). It can't be dismissed: only reauthorizing removes it. */
export function XeroReauthStrip({ clientName, className }: { clientName: string; className?: string }) {
  return (
    // Solid background, because the banner is see-through in dark mode
    <div className={cn("shrink-0 rounded-lg bg-background", className)}>
      <PageBanner
        variant="warning"
        title="Reauthorize your Xero connection"
        description="Permissions in Xero have changed. To keep this connection active and continue pulling your data, Countable needs you to reauthorize it."
        action={
          <Button
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 focus-visible:bg-primary"
            onClick={() => openAccountingIntegration(clientName, { reauth: true })}
          >
            Reauthorize
          </Button>
        }
      />
    </div>
  );
}
