import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Info, Link2, Loader2, TriangleAlert } from "lucide-react";
import { CountableLogo } from "@/components/icons/CountableLogo";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { findIntegrationClient, XERO_CONSENT_PATH } from "@/lib/accountingIntegration";
import { accountingProviders } from "@/lib/accountingProviders";
import {
  connectClientSource,
  disconnectClientSource,
  getClientSourceIntegration,
  getSourceEntityName,
  getSourceVerification,
  isClientSourceBroken,
  repairClientSource,
  setSourceVerification,
  type AccountingProvider,
} from "@/lib/clientSource";
import { DEMO_USER_INITIALS } from "@/lib/demoUser";
import { getXeroConnectionState, getXeroPermissionsUpdatedAt } from "@/lib/xeroPermissions";
import { cn } from "@/lib/utils";

// Provider brand colors, as on the platform's buttons
const PROVIDER_TEXT: Record<AccountingProvider, string> = {
  quickbooks: "text-[#2CA01C] dark:text-[#2CA01C]",
  xero: "text-[#13B5EA] dark:text-[#13B5EA]",
  sage: "text-[#00811F] dark:text-[#00D639]",
};

const navyButton = "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 focus-visible:bg-primary";

function ProviderLogo({ provider }: { provider: AccountingProvider }) {
  // The platform shows Sage as a black "S" tile rather than its wordmark
  if (provider === "sage") {
    return <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] bg-black text-xs font-bold text-[#00D639]">S</span>;
  }
  return <img src={accountingProviders[provider].logo} alt="" className="h-5 w-5 shrink-0" />;
}

// "Dec 22, 2026 06:47 PM"
const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  return `${day} ${date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;
};

/** The platform's accounting-integration window: opened as a popup, so it has no app Layout. */
export default function AccountingIntegration() {
  useSourceConnectionUpdates();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const clientParam = params.get("client") ?? "";
  const clientName = findIntegrationClient(clientParam)?.entityName ?? clientParam;

  const provider = getClientSourceIntegration(clientName);
  const verification = getSourceVerification(clientName);
  const broken = isClientSourceBroken(clientName);
  const needsVerifying = verification === "pending" && !broken;
  const verified = verification === "pending" ? null : verification;
  const sourceName = verified?.entityName ?? getSourceEntityName(clientName);
  const xeroState = getXeroConnectionState(clientName);

  // Shown once: dropping ?updated from the URL keeps a reload from showing the success box again
  const [returnedFromUpdate] = useState(params.get("updated") === "true");
  useEffect(() => {
    if (returnedFromUpdate) navigate(`?${new URLSearchParams({ client: clientParam })}`, { replace: true });
  }, [returnedFromUpdate, clientParam, navigate]);
  const updatedAt = returnedFromUpdate && xeroState === "connected" ? getXeroPermissionsUpdatedAt(clientName) : null;

  const [connecting, setConnecting] = useState<AccountingProvider | null>(null);
  useEffect(() => {
    if (!connecting) return;
    const timer = window.setTimeout(() => {
      // Only Xero has the Verify Entity step; the other providers are recorded as verified on connecting
      const verifiedNow = { entityName: getSourceEntityName(clientName), initials: DEMO_USER_INITIALS, verifiedAt: new Date().toISOString() };
      if (isClientSourceBroken(clientName)) {
        repairClientSource(clientName, verifiedNow);
      } else {
        connectClientSource(clientName, connecting);
        setSourceVerification(clientName, verifiedNow);
      }
      setConnecting(null);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [connecting, clientName]);

  const goToConsent = (reauth: boolean) =>
    navigate(`${XERO_CONSENT_PATH}?${new URLSearchParams({ client: clientParam, ...(reauth && { reauth: "true" }) })}`);

  const showStart = () => navigate(`?${new URLSearchParams({ client: clientParam })}`, { replace: true });

  const disconnect = () => {
    disconnectClientSource(clientName);
    showStart();
  };

  const verifyEntity = () => {
    setSourceVerification(clientName, { entityName: sourceName, initials: DEMO_USER_INITIALS, verifiedAt: new Date().toISOString() });
    showStart();
  };

  const closeWindow = () => {
    // Browsers only let a script close a window that a script opened; a directly visited tab goes to Clients instead
    if (window.opener) window.close();
    else navigate("/clients");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-9 shrink-0 items-center bg-[#0C2D55] px-5">
        <CountableLogo />
      </header>
      <main className="flex flex-1 flex-col">
        <h1 className="border-b border-border px-6 py-4 text-lg font-bold leading-6 tracking-normal">Entity Name: {clientName}</h1>

        <div className="space-y-5 px-6 pt-6">
          {connecting && (
            <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-4">
              <img src={accountingProviders[connecting].logo} alt="" className="h-12 w-20 object-contain" />
              <span className="flex items-center gap-2 text-sm">
                <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Connecting to {accountingProviders[connecting].name}…
              </span>
            </div>
          )}

          {!connecting && !provider && (
            <section>
              <h2 className="mb-3 text-sm font-semibold leading-6 tracking-normal">Accounting Software:</h2>
              <div className="flex flex-wrap items-center justify-evenly gap-4 rounded-[8px] border border-border px-6 py-8">
                <Button size="sm" className="bg-[#2CA01C] text-white hover:bg-[#2CA01C]/90 active:bg-[#2CA01C]/80 focus-visible:bg-[#2CA01C] dark:bg-[#2CA01C] dark:text-white dark:hover:bg-[#2CA01C]/90 dark:active:bg-[#2CA01C]/80 dark:focus-visible:bg-[#2CA01C]" onClick={() => setConnecting("quickbooks")}>
                  Connect to QuickBooks
                </Button>
                <Button size="sm" variant="secondary" className={cn("border-transparent", PROVIDER_TEXT.xero)} onClick={() => goToConsent(false)}>
                  <ProviderLogo provider="xero" />
                  Connect to Xero
                </Button>
                <Button size="sm" variant="secondary" className={PROVIDER_TEXT.sage} onClick={() => setConnecting("sage")}>
                  <ProviderLogo provider="sage" />
                  Connect to Sage
                </Button>
              </div>
            </section>
          )}

          {!connecting && provider && broken && (
            <section className="rounded-[8px] border border-border">
              <h2 className="border-b border-border px-5 py-3 text-sm font-bold leading-6 tracking-normal">Was Connected to:</h2>
              <div className="space-y-4 px-5 py-4 text-sm">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                  <span className="flex items-center gap-2">
                    <ProviderLogo provider={provider} />
                    {accountingProviders[provider].name}
                  </span>
                  <s className="text-center text-muted-foreground/70">{sourceName}</s>
                  <Button size="sm" variant="secondary" className={cn("justify-self-end", PROVIDER_TEXT[provider])} onClick={() => provider === "xero" ? goToConsent(false) : setConnecting(provider)}>
                    <ProviderLogo provider={provider} />
                    Connect to {accountingProviders[provider].name}
                  </Button>
                </div>
                <p role="alert" className="font-bold text-destructive">Connection is broken, please authorize Countable to your client again.</p>
              </div>
            </section>
          )}

          {!connecting && provider && !broken && (
            <>
              <section className="rounded-[8px] border border-border">
                <h2 className="border-b border-border px-5 py-3 text-sm font-bold leading-6 tracking-normal">Connected to:</h2>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-4 text-sm">
                  <span className="flex items-center gap-2">
                    <ProviderLogo provider={provider} />
                    {accountingProviders[provider].name}
                  </span>
                  <span className="text-center font-bold">{sourceName}</span>
                  <Button size="sm" variant="secondary" className={cn("justify-self-end", PROVIDER_TEXT[provider])} onClick={disconnect}>
                    <ProviderLogo provider={provider} />
                    Disconnect from {accountingProviders[provider].name}
                  </Button>
                </div>
              </section>

              {xeroState === "outdated" && (
                <div role="status" className="flex items-center gap-3 rounded-[8px] border border-amber-400 bg-amber-50 px-5 py-4 text-sm dark:border-amber-700 dark:bg-amber-950/30">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 self-start text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">Update your Xero permissions</p>
                    <p>Countable needs access to your general ledger. Your connection and engagements stay the same.</p>
                  </div>
                  <Button size="sm" variant="secondary" className={PROVIDER_TEXT.xero} onClick={() => goToConsent(true)}>
                    <ProviderLogo provider="xero" />
                    Update permissions
                  </Button>
                </div>
              )}

              {updatedAt && (
                <div role="status" className="flex items-center gap-3 rounded-[8px] border border-connection-success/40 bg-connection-success-surface px-5 py-4 text-sm text-connection-success">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <p className="font-bold">Xero permissions updated on {formatDateTime(updatedAt)}</p>
                </div>
              )}

              {verified && (
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-foreground/60 bg-muted px-5 py-4 text-sm">
                  <p className="flex items-center gap-3 font-bold">
                    <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
                    Source entity name: {verified.entityName}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{verified.initials}</span>
                    <p>Verified on:<span className="block font-bold">{formatDateTime(verified.verifiedAt)}</span></p>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <div className="mt-auto flex justify-end p-6">
          <Button className={navyButton} onClick={closeWindow}>Close</Button>
        </div>
      </main>

      {/* No cancel: the user has to verify or disconnect, as on the platform */}
      <AlertDialog open={needsVerifying}>
        <AlertDialogContent overlayClassName="bg-gray-500/60" className="max-w-[500px] gap-5 rounded-[10px] p-6 sm:rounded-[10px]">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <TriangleAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <AlertDialogTitle className="text-lg font-bold leading-6 tracking-normal">Verify Entity</AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-muted-foreground">You are connecting to different source/entity.</AlertDialogDescription>
            </div>
          </div>
          <div className="space-y-3 rounded-[8px] border border-orange-400 bg-orange-50 p-4 text-sm dark:bg-orange-950/40">
            <p className="flex items-center gap-2 font-bold text-orange-800 dark:text-orange-300">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Please review and confirm the entity name.
            </p>
            <p className="flex items-center justify-between gap-4">
              <span>Source Entity:</span>
              <span className="text-right font-bold">{sourceName}</span>
            </p>
          </div>
          <p className="text-sm">Please verify or disconnect source.</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="destructive" onClick={disconnect}><Link2 aria-hidden="true" />Disconnect from Source</Button>
            <Button className={navyButton} onClick={verifyEntity}><Link2 aria-hidden="true" />Verify Entity</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
