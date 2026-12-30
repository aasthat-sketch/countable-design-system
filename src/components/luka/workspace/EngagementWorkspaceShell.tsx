import { useState, useEffect } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import EngagementVerificationMessage from "./EngagementVerificationMessage";
import EngagementAutomationView from "./EngagementAutomationView";
import { WorkspaceXeroLocked } from "./WorkspaceXeroLocked";
import type { WorkspaceEngagement } from "./useWorkspaces";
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

 // The steps start by themselves when they are first shown, which is once Xero is reauthorized
 useSourceConnectionUpdates();
 if (getXeroConnectionState(engagement.name) === "outdated") return <WorkspaceXeroLocked engagementId={engagement.code} />;

 return (
 <MotionConfig reducedMotion="user">
 <div className="la-ws flex-1 flex overflow-hidden">
 {/* Main area */}
 <div className="flex-1 flex flex-col min-w-0">
 {/* Canvas */}
 <div className="flex-1 overflow-hidden flex">
 <AnimatePresence mode="wait">
 {phase === "verification" ? (
 <motion.div
 key="verify"
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.3 }}
 className="flex-1 overflow-y-auto"
 >
 <EngagementVerificationMessage
 variant={variant}
 onInitialize={() => {
 setPhase("automation");
 setAutomationComplete(false);
 }}
 />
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
 </div>
 </div>
 </MotionConfig>
 );
};

export default EngagementWorkspaceShell;
