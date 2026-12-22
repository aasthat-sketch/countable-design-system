import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import karbonLogo from "@/assets/karbon-logo.png";
import { accountingProviders } from "@/lib/accountingProviders";
import { connectClientSource, disconnectClientSource, getClientSourceIntegration, type AccountingProvider } from "@/lib/clientSource";
import { EXISTING_XERO_PERMISSIONS, NEW_XERO_PERMISSIONS, isXeroConnectionOutdated, markXeroPermissionsUpdated } from "@/lib/xeroPermissions";

// Local widening only: Karbon is offered in the Add Client flows, not part of the shared AccountingProvider type.
export type ModalProvider = "karbon" | AccountingProvider;
const KARBON = { name: "Karbon", buttonName: "Karbon", logo: karbonLogo };
const providerInfo = (id: ModalProvider): { name: string; buttonName: string; logo: string } => id === "karbon" ? KARBON : accountingProviders[id];
const DEFAULT_PROVIDERS = Object.keys(accountingProviders) as AccountingProvider[];
interface SourceConnectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName: string;
  connectionName?: string;
  engagementId?: string;
  onComplete?: () => void;
  /** "reauth" opens straight into Xero's permission consent, whatever initialProvider is. */
  initialStep?: "select" | "connected" | "reauth";
  initialProvider?: AccountingProvider | null;
  /** Called when the connected step is finished (modal closed from it), with the chosen provider. */
  onConnected?: (provider: ModalProvider) => void;
  /** Providers to offer, in order. Omit for the default list (QuickBooks, Xero, Sage). */
  providers?: ModalProvider[];
  /** Default true. When false, skip the connect/disconnect writes (the client doesn't exist yet). */
  persist?: boolean;
  /** Called once the new Xero permissions have been approved. The connection itself is unchanged. */
  onPermissionsUpdated?: () => void;
}

export function SourceConnectionModal({ open, onOpenChange, clientName, connectionName = clientName, engagementId, onComplete, initialStep, initialProvider, onConnected, persist = true, providers, onPermissionsUpdated }: SourceConnectionModalProps) {
  const [step, setStep] = useState<"select" | "loading" | "connected" | "consent" | "updating">("select");
  const [provider, setProvider] = useState<ModalProvider>("quickbooks");
  const [justDisconnected, setJustDisconnected] = useState(false);
  const [permissionsUpdated, setPermissionsUpdated] = useState(false);
  useEffect(() => {
    if (!open) return;
    setStep(initialStep === "reauth" ? "consent" : initialStep ?? "select");
    setJustDisconnected(false);
    setPermissionsUpdated(false);
    if (initialStep === "reauth") setProvider("xero");
    else if (initialProvider) setProvider(initialProvider);
  }, [open, initialStep, initialProvider]);
  useEffect(() => {
    if (!open || step !== "loading") return;
    const timer = window.setTimeout(() => setStep("connected"), 1000);
    return () => window.clearTimeout(timer);
  }, [open, step]);

  const finishUpdate = () => {
    markXeroPermissionsUpdated(clientName, connectionName);
    setPermissionsUpdated(true);
    setStep("connected");
    onPermissionsUpdated?.();
  };
  // Latest version via ref, so a parent re-render doesn't restart the timer.
  const finishUpdateRef = useRef(finishUpdate);
  useEffect(() => { finishUpdateRef.current = finishUpdate; });
  useEffect(() => {
    if (!open || step !== "updating") return;
    const timer = window.setTimeout(() => finishUpdateRef.current(), 1200);
    return () => window.clearTimeout(timer);
  }, [open, step]);

  const close = (nextOpen: boolean) => {
    if (!nextOpen && step === "connected") {
      if (persist && provider !== "karbon") {
        const isNewXeroConnection = provider === "xero" && getClientSourceIntegration(clientName) !== "xero";
        connectClientSource(connectionName, provider, engagementId);
        // Keep the client-level status consistent when entering from either page.
        connectClientSource(clientName, provider);
        if (connectionName !== clientName) connectClientSource(connectionName, provider);
        // New connections are made with the new permissions; only older ones need re-authorizing.
        if (isNewXeroConnection) markXeroPermissionsUpdated(clientName, connectionName);
      }
      onComplete?.();
      onConnected?.(provider);
    }
    onOpenChange(nextOpen);
  };
  const platform = providerInfo(provider);
  const list: ModalProvider[] = providers ?? DEFAULT_PROVIDERS;
  const showUpdated = step === "connected" && provider === "xero" && permissionsUpdated;
  const showUpdateCard = step === "connected" && provider === "xero" && persist && !permissionsUpdated && isXeroConnectionOutdated(clientName);
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent aria-describedby={undefined} className="max-w-4xl w-[calc(100%-2rem)] min-h-80 p-0 gap-0 rounded-[10px] bg-background">
        <DialogHeader className="px-6 pt-6 pb-5">
          <DialogTitle className="text-xl font-semibold leading-normal tracking-normal">Entity Name: {clientName}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6">
          {step === "select" && <>
            <h3 className="text-sm font-semibold mb-4">Accounting Software:</h3>
            <div className={`grid grid-cols-1 gap-5 ${list.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3"} border border-border rounded-[8px] px-5 py-8`}>
              {list.map(id => (
                <Button key={id} variant={id === "quickbooks" ? "accounting" : "outline"} className="h-10 w-full" onClick={() => { setProvider(id); setJustDisconnected(false); setStep("loading"); }}>
                  <img src={providerInfo(id).logo} alt="" className="h-6 w-7 object-contain shrink-0" />
                  Connect to {providerInfo(id).buttonName}
                </Button>
              ))}
            </div>
            {persist && justDisconnected && <div className="mt-5 flex items-start gap-2 rounded-[10px] border border-connection-warning/30 bg-connection-warning-surface p-3 text-connection-warning">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <p className="text-sm">Please go to Edit Engagement and change the data source for your engagements.</p>
            </div>}
          </>}
          {step === "loading" && <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-4">
            <img src={platform.logo} alt={platform.name} className="h-12 w-20 object-contain" />
            <span className="flex items-center gap-2 text-sm"><Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />Connecting to {platform.name}…</span>
          </div>}
          {step === "connected" && <>
            <h3 className="text-sm font-semibold mb-4">Connected to:</h3>
            <div className="flex flex-wrap items-center gap-4 border border-border rounded-[8px] px-5 py-5">
              <img src={platform.logo} alt={platform.name} className="h-8 w-12 object-contain shrink-0" />
              <span className="font-medium text-sm">{platform.name}</span>
              <span className="text-sm break-words">{clientName}</span>
              <Button variant="link" className="ml-auto px-0 h-auto whitespace-normal text-left" onClick={() => {
                if (persist && provider !== "karbon") {
                  disconnectClientSource(connectionName, engagementId);
                  disconnectClientSource(clientName);
                }
                setStep("select");
                setJustDisconnected(true);
                setPermissionsUpdated(false);
                onComplete?.();
              }}>Disconnect from {platform.name}</Button>
            </div>
            {showUpdateCard && <div className="mt-5 flex flex-wrap items-center gap-4 rounded-[10px] border border-primary/30 bg-primary/[0.04] p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 grow basis-52 sm:basis-64 space-y-1">
                <p className="text-sm font-semibold">Update your Xero permissions</p>
                <p className="text-sm text-muted-foreground">Countable needs a few more permissions to pull the general ledger. Your connection and engagements stay as they are.</p>
              </div>
              <Button size="sm" className="ml-auto shrink-0" onClick={() => setStep("consent")}>Update permissions</Button>
            </div>}
            {showUpdated && <div role="status" className="mt-5 flex items-start gap-2 rounded-[10px] border border-connection-success/30 bg-connection-success-surface p-3 text-connection-success">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-sm">Xero permissions updated. Countable can now pull the general ledger for {clientName}.</p>
            </div>}
            {/* Re-authorizing keeps the data source, so the warning doesn't apply while either box above shows. */}
            {persist && !showUpdateCard && !showUpdated && <div className="mt-5 flex items-start gap-2 rounded-[10px] border border-connection-warning/30 bg-connection-warning-surface p-3 text-connection-warning">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <p className="text-sm">Please go to Edit Engagement and change the data source for your engagements.</p>
            </div>}
          </>}
          {/* Prototype stand-in: in production this is Xero's own authorization page. */}
          {step === "consent" && <div className="overflow-hidden rounded-[10px] border border-border">
            <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted px-5 py-3">
              <img src={platform.logo} alt="" className="h-6 w-6 shrink-0 object-contain" />
              <span className="text-sm font-semibold">{platform.name}</span>
              <span className="ml-auto text-xs text-muted-foreground">Xero's authorization screen (shown here for the prototype flow)</span>
            </div>
            <div className="space-y-4 px-5 py-5">
              <p className="text-sm">Countable wants to access <span className="font-semibold">{clientName}</span>:</p>
              <ul className="space-y-2.5 text-sm">
                {EXISTING_XERO_PERMISSIONS.map(permission => (
                  <li key={permission} className="flex items-start gap-2 text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{permission}
                  </li>
                ))}
                {NEW_XERO_PERMISSIONS.map(permission => (
                  <li key={permission} className="flex items-start gap-2 font-medium">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-connection-success" aria-hidden="true" />{permission}
                    <Badge variant="outline" className="px-2 py-0 text-[10px]">NEW</Badge>
                  </li>
                ))}
              </ul>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep("connected")}>Cancel</Button>
                <Button className="bg-[#13B5EA] text-white hover:bg-[#13B5EA]/90 active:bg-[#13B5EA]/80 focus-visible:bg-[#13B5EA] dark:bg-[#13B5EA] dark:text-white dark:hover:bg-[#13B5EA]/90 dark:active:bg-[#13B5EA]/80 dark:focus-visible:bg-[#13B5EA]" onClick={() => setStep("updating")}>Allow access</Button>
              </div>
            </div>
          </div>}
          {step === "updating" && <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-4">
            <img src={platform.logo} alt={platform.name} className="h-12 w-20 object-contain" />
            <span className="flex items-center gap-2 text-sm"><Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />Updating Xero permissions…</span>
          </div>}
        </div>
        {step !== "consent" && step !== "updating" && <DialogFooter className="px-6 pb-6">
          <Button onClick={() => close(false)}>Close</Button>
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
