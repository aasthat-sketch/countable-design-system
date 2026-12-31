import { createContext, useContext } from "react";

/** The Xero reauthorization being asked for in the open engagement. */
export interface EngagementXeroReauth {
  clientName: string;
  /** The page behind has had time to load, so the modal can come up. */
  visible: boolean;
}

/** Provided by EngagementEntryGate. */
export const EngagementXeroReauthContext = createContext<EngagementXeroReauth | null>(null);

/** The open engagement can't be used until Xero is reauthorized. null = nothing to ask: no engagement is open, or its Xero connection is fine. */
export const useEngagementXeroReauth = () => useContext(EngagementXeroReauthContext);
