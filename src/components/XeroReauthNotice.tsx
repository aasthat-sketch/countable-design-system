import { useState } from "react";
import { X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { pageBannerVariants } from "@/components/ui/page-banner-variants";
import { loadClients } from "@/data/clientsData";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { SHOW_MULTI_OFFICE } from "@/lib/featureFlags";
import { cn } from "@/lib/utils";
import { getXeroConnectionState, isXeroNoticeDone, markXeroNoticeDone } from "@/lib/xeroPermissions";

const { icon, classes, iconClass } = pageBannerVariants.warning;

/**
 * Dashboard notice, shown while the firm has a Xero client that needs reauthorizing.
 * Closing it lasts until the dashboard is opened again; "Mark as done" is permanent for this user.
 */
export function XeroReauthNotice({ region, className }: { region: "ca" | "us"; className?: string }) {
  useSourceConnectionUpdates();
  const [hidden, setHidden] = useState(isXeroNoticeDone);
  if (hidden) return null;

  const hasOutdatedClient = loadClients()
    // Offices are region-based, as on the Clients page
    .filter(client => !SHOW_MULTI_OFFICE || client.clientCountry === region)
    .some(client => getXeroConnectionState(client.entityName) === "outdated");
  if (!hasOutdatedClient) return null;

  const markAsDone = () => {
    markXeroNoticeDone();
    setHidden(true);
  };

  return (
    <section aria-label="Xero connections" className={cn("relative rounded-lg border text-sm", classes, className)}>
      <Accordion type="single" collapsible>
        <AccordionItem value="xero-reauth" className="border-b-0">
          {/* Right padding leaves room for the close button, which can't sit inside the trigger */}
          <AccordionTrigger className="gap-3 rounded-lg py-3 pl-4 pr-12 text-left text-sm font-semibold leading-snug hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current">
            <span className={iconClass}>{icon}</span>
            <span className="min-w-0 flex-1">Xero connections need to be reauthorized</span>
          </AccordionTrigger>
          <AccordionContent className="pb-3 pl-11 pr-12">
            <p className="leading-snug opacity-80">
              Permissions in Xero have changed. When you open an engagement for a Xero client, click Reauthorize to keep the
              connection active. It's a one-time step per client.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={markAsDone}>
              Mark as done
            </Button>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <button
        type="button"
        onClick={() => setHidden(true)}
        className="absolute right-4 top-3.5 rounded p-0.5 opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        aria-label="Close"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </section>
  );
}
