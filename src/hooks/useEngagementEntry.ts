import { createContext, useContext } from "react";

/** The Xero reauthorization being asked for in the open engagement. */
export interface EngagementXeroReauth {
  clientName: string;
  /** Lets the user into the engagement as it is. Missing when they have to reauthorize first. */
  dismiss?: () => void;
  /** The page behind has had time to load, so the modal can come up. */
  visible: boolean;
}

/** Provided by EngagementEntryGate. */
export const EngagementXeroReauthContext = createContext<EngagementXeroReauth | null>(null);

/** null = nothing to ask: no engagement is open, its Xero connection is fine, or the user chose to continue. */
export const useEngagementXeroReauth = () => useContext(EngagementXeroReauthContext);

/** The open engagement can't be used until Xero is reauthorized: asked for, with no way to continue without it. */
export const useEngagementBlocked = () => {
  const reauth = useEngagementXeroReauth();
  return !!reauth && !reauth.dismiss;
};
