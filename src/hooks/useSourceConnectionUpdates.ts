import { useEffect, useState } from "react";
import { CLIENT_CONNECTION_EVENT } from "@/lib/clientSource";
import { XERO_PERMISSIONS_EVENT } from "@/lib/xeroPermissions";

/** Re-renders when a client connection or its Xero permissions change, in this window or the connection popup. */
export function useSourceConnectionUpdates() {
  const [, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion(v => v + 1);
    window.addEventListener(CLIENT_CONNECTION_EVENT, bump);
    window.addEventListener(XERO_PERMISSIONS_EVENT, bump);
    return () => {
      window.removeEventListener(CLIENT_CONNECTION_EVENT, bump);
      window.removeEventListener(XERO_PERMISSIONS_EVENT, bump);
    };
  }, []);
}
