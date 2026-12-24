import { createContext, useContext } from "react";

/** Whether the engagement entry gate is asking to reauthorize Xero. Provided by EngagementEntryGate. */
export const EntryGateOpenContext = createContext(false);

export const useEntryGateOpen = () => useContext(EntryGateOpenContext);
