import { useCallback, useEffect, useRef, useState } from "react";
import { Routes, matchPath, useLocation, useNavigate, type Location } from "react-router-dom";
import { toast } from "sonner";
import { XeroReauthDialog } from "@/components/XeroReauthDialog";
import { EntryGateOpenContext } from "@/hooks/useEntryGateOpen";
import { findEngagement } from "@/lib/engagementClient";
import { getXeroConnectionState, isXeroReauthSkipped, skipXeroReauth } from "@/lib/xeroPermissions";
import { useEngagements } from "@/store/EngagementsContext";

const engagementIdOf = (location: Location | undefined) =>
  location && matchPath("/engagements/:engagementId/*", location.pathname)?.params.engagementId;

/** Position in the tab's history, as recorded by React Router. */
const historyIndex = () => (window.history.state as { idx?: number } | null)?.idx;

interface Entry {
  engagementId: string;
  clientName: string;
  status: string;
  target: Location;
}

/**
 * The app's routes, with a stop in front of every engagement whose client has to reauthorize Xero.
 * The user goes back to the page they came from (or to Engagements, on a direct link) and is asked there.
 * Only entering is checked: moving around inside an engagement that is already open isn't.
 */
export function EngagementEntryGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { engagements } = useEngagements();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [asking, setAsking] = useState(false);

  const lastPage = useRef<{ location: Location; index?: number }>();
  const stopped = useRef<Location>();
  const returning = useRef(false);

  const engagementId = engagementIdOf(location);
  const engagement = engagementId ? findEngagement(engagementId, engagements) : null;
  const clientName = engagement?.client;
  const status = engagement?.status;
  const blocked =
    !!engagementId && !!clientName &&
    engagementId !== engagementIdOf(lastPage.current?.location) &&
    getXeroConnectionState(clientName) === "outdated" &&
    !isXeroReauthSkipped(engagementId);

  useEffect(() => {
    if (!blocked || !engagementId || !clientName) {
      lastPage.current = { location, index: historyIndex() };
      // Any other navigation, such as the browser's Back button, means the user moved on
      if (!returning.current) setAsking(false);
      returning.current = false;
      return;
    }
    if (stopped.current === location) return;
    stopped.current = location;
    returning.current = true;
    setEntry({ engagementId, clientName, status: status ?? "", target: location });
    setAsking(true);

    const from = lastPage.current;
    if (!from) {
      navigate("/engagements", { replace: true });
      return;
    }
    // Step back over the blocked entry, or put the previous page in its place when it replaced that page
    const index = historyIndex();
    const steps = from.index !== undefined && index !== undefined ? from.index - index : 0;
    if (steps) navigate(steps);
    else navigate(from.location, { replace: true, state: from.location.state });
  }, [blocked, location, engagementId, clientName, status, navigate]);

  const enter = useCallback(() => {
    setAsking(false);
    if (entry) navigate(entry.target, { state: entry.target.state });
  }, [entry, navigate]);

  const handleReauthorized = useCallback(() => {
    toast.success("Xero connection reauthorized");
    enter();
  }, [enter]);

  const page = blocked ? lastPage.current?.location : location;

  return (
    <EntryGateOpenContext.Provider value={asking}>
      {/* Always given a location, so the page behind the dialog isn't remounted */}
      {page && <Routes location={page}>{children}</Routes>}
      <XeroReauthDialog
        open={asking}
        clientName={entry?.clientName ?? ""}
        engagementStatus={entry?.status ?? ""}
        onReauthorized={handleReauthorized}
        onCancel={() => setAsking(false)}
        onSkip={() => {
          if (entry) skipXeroReauth(entry.engagementId);
          enter();
        }}
      />
    </EntryGateOpenContext.Provider>
  );
}
