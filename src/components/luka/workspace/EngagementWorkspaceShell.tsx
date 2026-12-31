import { useState, useEffect } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import EngagementVerificationMessage from "./EngagementVerificationMessage";
import EngagementAutomationView from "./EngagementAutomationView";
import BottomPrompter from "./BottomPrompter";
import { WorkspaceColumn } from "./WorkspaceMessage";
import { getXeroAskedAt, saveXeroAskedAt, type WorkspaceEngagement } from "./useWorkspaces";
import { LukaXeroReply } from "../LukaXeroReply";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { getXeroConnectionState } from "@/lib/xeroPermissions";

/** The engagement that joins Recents once an automation completes; its data comes from uploads. */
const UPLOAD_ENGAGEMENT: WorkspaceEngagement = { name: "Maple Grove Accounting", code: "COM-MGA-Dec312024" };

interface EngagementWorkspaceShellProps {
 engagement: WorkspaceEngagement;
 /** An automation finished and brought up the next engagement */
 onNextEngagement: (engagement: WorkspaceEngagement) => void;
 /** The file is locked while Luka prepares it; the header shows it */
 onLockedChange: (locked: boolean) => void;
}

/** One engagement's workspace. Render it with key={engagement.code}, so each engagement starts from the beginning. */
const EngagementWorkspaceShell = ({ engagement, onNextEngagement, onLockedChange }: EngagementWorkspaceShellProps) => {
 const [phase, setPhase] = useState<"verification" | "automation">("verification");
 const [automationComplete, setAutomationComplete] = useState(false);
 const variant = engagement.code === UPLOAD_ENGAGEMENT.code ? "upload" : "default";

 const locked = phase === "automation" && !automationComplete;
 useEffect(() => {
 onLockedChange(locked);
 return () => onLockedChange(false);
 }, [locked, onLockedChange]);

 // Nothing starts until Xero is reauthorized. Then the steps start by themselves, under the message asking for it
 useSourceConnectionUpdates();
 const xeroOutdated = getXeroConnectionState(engagement.name) === "outdated";
 const [xeroAskedAt, setXeroAskedAt] = useState(() => getXeroAskedAt(engagement.code));
 useEffect(() => {
 if (!xeroOutdated || xeroAskedAt) return;
 const now = Date.now();
 setXeroAskedAt(now);
 saveXeroAskedAt(engagement.code, now);
 }, [xeroOutdated, xeroAskedAt, engagement.code]);
 const verifying = xeroOutdated || phase === "verification";

 return (
 <MotionConfig reducedMotion="user">
 <div className="la-ws flex-1 flex overflow-hidden">
 {/* Main area */}
 <div className="flex-1 flex flex-col min-w-0">
 {/* Canvas */}
 <div className="flex-1 overflow-hidden flex">
 <AnimatePresence mode="wait">
 {verifying ? (
 <motion.div
 key="verify"
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.3 }}
 className="flex-1 overflow-y-auto"
 >
 {xeroAskedAt && (
 <WorkspaceColumn className={xeroOutdated ? undefined : "pb-0"}>
 <div role="status"><LukaXeroReply at={xeroAskedAt} /></div>
 </WorkspaceColumn>
 )}
 {!xeroOutdated && (
 <EngagementVerificationMessage
 variant={variant}
 onInitialize={() => {
 setPhase("automation");
 setAutomationComplete(false);
 }}
 />
 )}
 </motion.div>
 ) : (
 <motion.div
 key="auto"
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.3 }}
 className="flex-1 flex min-w-0"
 >
 <EngagementAutomationView
 engagement={engagement}
 variant={variant}
 onRerun={() => setPhase("verification")}
 onComplete={() => {
 setAutomationComplete(true);
 onNextEngagement(UPLOAD_ENGAGEMENT);
 }}
 />
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 {verifying && xeroAskedAt && <BottomPrompter lockedReason={xeroOutdated ? "Reauthorize Xero to continue" : undefined} />}
 </div>
 </div>
 </MotionConfig>
 );
};

export default EngagementWorkspaceShell;
