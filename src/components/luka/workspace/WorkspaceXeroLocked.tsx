import { useState } from "react";
import { LukaXeroActionRequired } from "../LukaXeroActionRequired";
import { MESSAGE_TIME_CLASS, WorkspaceMessage, messageTime } from "./WorkspaceMessage";

/** A workspace whose client has to reauthorize Xero first: nothing starts until then (see getXeroConnectionState). */
export function WorkspaceXeroLocked({ engagementId }: { engagementId: string }) {
  const [time] = useState(messageTime);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto" role="status">
      <WorkspaceMessage>
        <LukaXeroActionRequired engagementId={engagementId} />
        <div className={MESSAGE_TIME_CLASS}>{time}</div>
      </WorkspaceMessage>
    </div>
  );
}
