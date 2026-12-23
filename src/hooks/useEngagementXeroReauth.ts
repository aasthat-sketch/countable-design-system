import { useEffect, useMemo, useRef } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { findEngagementClientName } from "@/lib/engagementClient";
import { getXeroConnectionState } from "@/lib/xeroPermissions";
import { useEngagements } from "@/store/EngagementsContext";

// React 18 only passes inert through as an attribute, so it needs a string rather than true
const LOCKED_PROPS = { inert: "", "aria-disabled": true } as const;

/**
 * Whether the engagement in the URL is locked until its client's Xero connection is reauthorized.
 * Follows the client's connection live, including changes made in the Xero popup or another tab.
 * Outside an engagement it is never locked.
 */
export function useEngagementXeroReauth() {
  useSourceConnectionUpdates();
  const { engagementId } = useParams();
  const { engagements } = useEngagements();
  const clientName = useMemo(() => findEngagementClientName(engagementId, engagements), [engagementId, engagements]);
  const state = clientName ? getXeroConnectionState(clientName) : "none";

  const last = useRef({ clientName, state });
  useEffect(() => {
    const previous = last.current;
    last.current = { clientName, state };
    // Moving to another client's engagement is not a reauthorization
    if (previous.clientName === clientName && previous.state === "outdated" && state === "connected") {
      toast.success("Xero connection reauthorized");
    }
  }, [clientName, state]);

  const locked = state === "outdated";
  return { clientName: clientName ?? "", locked, lockedProps: locked ? LOCKED_PROPS : {} };
}
