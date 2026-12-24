import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Inbox, Lock, UserPlus, X, Check } from "lucide-react";
import quickbooksLogo from "@/assets/quickbooks-intuit-logo.png";
import xeroLogo from "@/assets/xero-logo.png";
import EngagementVerificationMessage from "./EngagementVerificationMessage";
import EngagementAutomationView from "./EngagementAutomationView";
import { WorkspaceBlockedState, WorkspaceReadyState } from "./WorkspaceCycle";
import type { WorkspaceEngagement } from "./useWorkspaces";
import { useSourceConnectionUpdates } from "@/hooks/useSourceConnectionUpdates";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";
import { getXeroConnectionState } from "@/lib/xeroPermissions";

/** The engagement that joins Recents once an automation completes; its data comes from uploads. */
const UPLOAD_ENGAGEMENT: WorkspaceEngagement = { name: "Maple Grove Accounting", code: "COM-MGA-Dec312024" };

interface EngagementWorkspaceShellProps {
 engagement: WorkspaceEngagement;
 /** Opens the engagement picker */
 onChooseAnother: () => void;
 /** Opens the engagement's page, where its Xero connection can be reauthorized */
 onGoToEngagement: (engagementId: string) => void;
 /** An automation finished and brought up the next engagement */
 onNextEngagement: (engagement: WorkspaceEngagement) => void;
}

/** One engagement's workspace. Render it with key={engagement.code}, so each engagement starts from the beginning. */
const EngagementWorkspaceShell = ({ engagement, onChooseAnother, onGoToEngagement, onNextEngagement }: EngagementWorkspaceShellProps) => {
 const [phase, setPhase] = useState<"verification" | "automation">("verification");
 const [automationComplete, setAutomationComplete] = useState(false);
 const [teamOpen, setTeamOpen] = useState(false);
 const variant = engagement.code === UPLOAD_ENGAGEMENT.code ? "upload" : "default";

 // Nothing starts until the client's Xero connection is reauthorized. After that the user starts it.
 useSourceConnectionUpdates();
 const xeroLocked = getXeroConnectionState(engagement.name) === "outdated";
 const [started, setStarted] = useState(!xeroLocked);
 if (xeroLocked && started) setStarted(false);

 const teamMembers = [
 { id: "es", initials: "ES", name: "Elena Sokolova", email: "elena.sokolova@luka.co", role: "Partner", bg: "linear-gradient(135deg,#C792EA,#9B62C7)", roleBg: "hsl(265 60% 96%)", roleColor: "hsl(265 55% 40%)", roleBorder: "hsl(265 55% 85%)" },
 { id: "pr", initials: "PR", name: "Priya Raman", email: "priya.raman@luka.co", role: "Staff", bg: "linear-gradient(135deg,#F5907A,#E36A4E)", roleBg: "hsl(25 90% 96%)", roleColor: "hsl(20 75% 42%)", roleBorder: "hsl(25 75% 85%)" },
 { id: "mc", initials: "MC", name: "Marcus Chen", email: "marcus.chen@luka.co", role: "CMS", bg: "linear-gradient(135deg,#3FC9C2,#1FA8A0)", roleBg: "hsl(175 60% 94%)", roleColor: "hsl(178 60% 28%)", roleBorder: "hsl(175 50% 80%)" },
 ];

 type AssignmentRole = "Preparer" | "Reviewer";
 const [assignments, setAssignments] = useState<Record<string, AssignmentRole | null>>(() =>
 readJsonFromLocalStorage("luka_workspace_assignments", { es: null, pr: null, mc: null }));
 useEffect(() => {
 writeJsonToLocalStorage("luka_workspace_assignments", assignments);
 }, [assignments]);

 const assignMember = (memberId: string, role: AssignmentRole) => {
 setAssignments((prev) => {
 const next: Record<string, AssignmentRole | null> = {...prev };
 // Only one of each role at a time — clear anyone else holding it
 Object.keys(next).forEach((k) => { if (next[k] === role) next[k] = null; });
 next[memberId] = role;
 return next;
 });
 };
 const unassignMember = (memberId: string) => {
 setAssignments((prev) => ({...prev, [memberId]: null }));
 };
 if (xeroLocked) {
 return (
 <WorkspaceBlockedState
 clientName={engagement.name}
 engagementId={engagement.code}
 onGoToEngagement={() => onGoToEngagement(engagement.code)}
 onChooseAnother={onChooseAnother}
 />
 );
 }
 if (!started) return <WorkspaceReadyState engagementId={engagement.code} onStart={() => setStarted(true)} />;

 return (
 <div className="flex-1 flex bg-white overflow-hidden">
 {/* Main area */}
 <div className="flex-1 flex flex-col min-w-0">
 {/* Top breadcrumb row */}
 <div
 className="flex items-center gap-2 px-5 py-3"
 style={{ borderBottom: "1px solid hsl(220 20% 92%)" }}
 >
 <div
 className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px]"
 style={{ background: "hsl(0 0% 100%)", border: "1px solid hsl(220 20% 90%)" }}
 >
 <FileText size={13} style={{ color: "hsl(222 30% 25%)" }} />
 <span
 className="text-[12px] font-semibold"
 style={{ color: "hsl(222 30% 18%)" }}
 >
 {engagement.name}
 </span>
 </div>

 <div
 className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px]"
 style={{ background: "hsl(0 0% 100%)", border: "1px solid hsl(220 20% 90%)" }}
 >
 <Inbox size={13} style={{ color: "hsl(222 30% 25%)" }} />
 <span
 className="text-[12px] font-semibold"
 style={{
 color: "hsl(222 30% 18%)",
 fontFamily: "'Share Tech Mono', monospace",
 }}
 >
 {engagement.code}
 </span>
 </div>

 {engagement.source && (
 <img
 src={engagement.source === "quickbooks" ? quickbooksLogo : xeroLogo}
 alt={engagement.source}
 className="w-auto object-contain"
 style={{ height: 24 }}
 />
 )}

 <AnimatePresence>
 {phase === "automation" && !automationComplete && (
 <motion.div
 initial={{ opacity: 0, x: 6 }}
 animate={{ opacity: 1, x: 0 }}
 exit={{ opacity: 0, x: 6 }}
 className="ml-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12px] font-semibold"
 style={{
 background: "hsl(0 90% 97%)",
 border: "1px solid hsl(0 80% 82%)",
 color: "hsl(0 70% 45%)",
 }}
 >
 <Lock size={12} strokeWidth={2.4} />
 File Locked
 </motion.div>
 )}
 </AnimatePresence>

 <div className={`${phase === "automation" && !automationComplete ? "" : "ml-auto"} flex items-center gap-2.5`}>
 {/* Team members */}
 <div className="relative">
 <motion.button
 whileHover={{ y: -1 }}
 whileTap={{ scale: 0.97 }}
 onClick={() => setTeamOpen((v) => !v)}
 className="flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full transition-shadow"
 style={{
 background: "hsl(0 0% 100%)",
 border: `1px solid ${teamOpen ? "hsl(265 60% 55%)" : "hsl(220 20% 90%)"}`,
 boxShadow: teamOpen ? "0 4px 14px -4px hsl(265 60% 55% / 0.25)" : "none",
 }}
 title="Engagement team"
 >
 <div className="flex -space-x-2">
 {teamMembers.map((m, i) => (
 <div
 key={i}
 className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
 style={{ background: m.bg, border: "2px solid hsl(0 0% 100%)" }}
 >
 {m.initials}
 </div>
 ))}
 </div>
 </motion.button>

 <AnimatePresence>
 {teamOpen && (
 <>
 <div
 className="fixed inset-0 z-40"
 onClick={() => setTeamOpen(false)}
 />
 <motion.div
 initial={{ opacity: 0, y: -6, scale: 0.97 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: -6, scale: 0.97 }}
 transition={{ type: "spring", stiffness: 380, damping: 28 }}
 className="absolute right-0 top-full mt-2 z-50 w-[340px] rounded-2xl overflow-hidden"
 style={{
 background: "hsl(0 0% 100%)",
 border: "1px solid hsl(220 35% 78%)",
 boxShadow: "0 20px 50px -12px hsl(222 40% 20% / 0.18), 0 4px 14px -4px hsl(222 40% 20% / 0.08)",
 }}
 >
 <div className="px-5 pt-4 pb-3" style={{ borderBottom: "1px solid hsl(220 20% 92%)" }}>
 <div
 className="text-[11px] uppercase tracking-[0.14em] mb-0.5"
 style={{ color: "hsl(222 15% 50%)", fontFamily: "'Rajdhani', sans-serif", fontWeight: 500 }}
 >
 Engagement Team
 </div>
 <div
 className="text-[18px] font-bold"
 style={{ color: "hsl(222 35% 14%)", fontFamily: "'DM Sans', sans-serif", letterSpacing: "-0.01em" }}
 >
 {engagement.name}
 </div>
 </div>
 <div className="px-5 py-3 space-y-2">
 {(() => {
 const preparer = teamMembers.find((m) => assignments[m.id] === "Preparer");
 const reviewer = teamMembers.find((m) => assignments[m.id] === "Reviewer");
 return (
 <div
 className="grid grid-cols-2 gap-2 mb-2 p-2 rounded-xl"
 style={{ background: "hsl(220 30% 97%)", border: "1px solid hsl(220 25% 92%)" }}
 >
 {[
 { label: "Preparer", member: preparer, accent: "hsl(220 70% 50%)" },
 { label: "Reviewer", member: reviewer, accent: "hsl(265 60% 55%)" },
 ].map((slot) => (
 <div key={slot.label} className="flex flex-col gap-1">
 <div
 className="text-[9px] uppercase tracking-[0.14em] font-semibold"
 style={{ color: slot.accent, fontFamily: "'Rajdhani', sans-serif" }}
 >
 {slot.label}
 </div>
 {slot.member ? (
 <div
 className="flex items-center gap-1.5 px-1.5 py-1 rounded-lg"
 style={{ background: "hsl(0 0% 100%)", border: `1px solid ${slot.accent}40` }}
 >
 <div
 className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0"
 style={{ background: slot.member.bg }}
 >
 {slot.member.initials}
 </div>
 <div className="text-[11px] font-semibold truncate flex-1" style={{ color: "hsl(222 35% 14%)" }}>
 {slot.member.name.split(" ")[0]}
 </div>
 <button
 onClick={() => unassignMember(slot.member!.id)}
 className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-[hsl(0_70%_95%)] transition-colors"
 title={`Unassign ${slot.label}`}
 >
 <X size={10} style={{ color: "hsl(0 65% 50%)" }} />
 </button>
 </div>
 ) : (
 <div
 className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px]"
 style={{ background: "hsl(0 0% 100%)", border: "1px dashed hsl(220 20% 80%)", color: "hsl(222 15% 55%)" }}
 >
 <UserPlus size={11} />
 Unassigned
 </div>
 )}
 </div>
 ))}
 </div>
 );
 })()}

 {teamMembers.map((m) => {
 const assigned = assignments[m.id];
 return (
 <div
 key={m.id}
 className="flex items-center gap-3 p-2 rounded-xl transition-colors"
 style={{ background: assigned ? "hsl(220 30% 98%)" : "transparent", border: `1px solid ${assigned ? "hsl(220 25% 92%)" : "transparent"}` }}
 >
 <div
 className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
 style={{ background: m.bg }}
 >
 {m.initials}
 </div>
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-1.5">
 <div className="text-[13px] font-bold truncate" style={{ color: "hsl(222 35% 14%)", fontFamily: "'DM Sans', sans-serif" }}>
 {m.name}
 </div>
 <span
 className="px-1.5 py-px rounded-full text-[9px] font-semibold shrink-0"
 style={{ background: m.roleBg, color: m.roleColor, border: `1px solid ${m.roleBorder}` }}
 >
 {m.role}
 </span>
 </div>
 <div className="flex items-center gap-1 mt-1">
 {(["Preparer", "Reviewer"] as AssignmentRole[]).map((role) => {
 const isActive = assigned === role;
 const accent = role === "Preparer" ? "hsl(220 70% 50%)" : "hsl(265 60% 55%)";
 return (
 <button
 key={role}
 onClick={() => (isActive ? unassignMember(m.id) : assignMember(m.id, role))}
 className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all"
 style={
 isActive
 ? { background: accent, color: "white", border: `1px solid ${accent}` }
 : { background: "hsl(0 0% 100%)", color: accent, border: `1px solid ${accent}55` }
 }
 >
 {isActive ? <Check size={9} /> : <UserPlus size={9} />}
 {isActive ? role : `Assign ${role}`}
 </button>
 );
 })}
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </motion.div>
 </>
 )}
 </AnimatePresence>
 </div>

 {/* Credit usage */}
 <div
 className="flex items-center gap-2 px-2.5 py-1.5 rounded-full"
 style={{ background: "hsl(0 0% 100%)", border: "1px solid hsl(220 20% 90%)" }}
 title="Credit usage"
 >
 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
 <defs>
 <linearGradient id="credit-link-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
 <stop offset="0" stopColor="#9747FF" />
 <stop offset="1" stopColor="#115697" />
 </linearGradient>
 </defs>
 <path
 d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 1 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 1 0 5.66 5.66l1-1"
 stroke="url(#credit-link-grad)"
 strokeWidth="2"
 strokeLinecap="round"
 strokeLinejoin="round"
 />
 </svg>
 <div className="relative w-16 h-1.5 rounded-full overflow-hidden" style={{ background: "hsl(220 20% 92%)" }}>
 <div
 className="absolute inset-y-0 left-0 rounded-full"
 style={{
 width: "20%",
 background: "linear-gradient(90deg,#9747FF,#115697)",
 }}
 />
 </div>
 <span
 className="text-[12px] font-bold tabular-nums"
 style={{ color: "hsl(222 35% 14%)", fontFamily: "'Share Tech Mono', monospace" }}
 >
 10<span style={{ color: "hsl(222 15% 55%)" }}>/50</span>
 </span>
 </div>
 </div>
 </div>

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
 );
};

export default EngagementWorkspaceShell;
