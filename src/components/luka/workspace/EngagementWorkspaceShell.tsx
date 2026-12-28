import { useState, useEffect } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { FileText, Inbox, Lock, UserPlus, X, Check } from "lucide-react";
import quickbooksLogo from "@/assets/quickbooks-intuit-logo.png";
import xeroLogo from "@/assets/xero-logo.png";
import EngagementVerificationMessage from "./EngagementVerificationMessage";
import EngagementAutomationView from "./EngagementAutomationView";
import type { WorkspaceEngagement } from "./useWorkspaces";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";

/** The engagement that joins Recents once an automation completes; its data comes from uploads. */
const UPLOAD_ENGAGEMENT: WorkspaceEngagement = { name: "Maple Grove Accounting", code: "COM-MGA-Dec312024" };

interface EngagementWorkspaceShellProps {
 engagement: WorkspaceEngagement;
 /** An automation finished and brought up the next engagement */
 onNextEngagement: (engagement: WorkspaceEngagement) => void;
}

/** One engagement's workspace. Render it with key={engagement.code}, so each engagement starts from the beginning. */
const EngagementWorkspaceShell = ({ engagement, onNextEngagement }: EngagementWorkspaceShellProps) => {
 const [phase, setPhase] = useState<"verification" | "automation">("verification");
 const [automationComplete, setAutomationComplete] = useState(false);
 const [teamOpen, setTeamOpen] = useState(false);
 const variant = engagement.code === UPLOAD_ENGAGEMENT.code ? "upload" : "default";

 const teamMembers = [
 { id: "es", initials: "ES", name: "Elena Sokolova", email: "elena.sokolova@luka.co", role: "Partner", bg: "var(--la-pill)", roleBg: "var(--la-pill)", roleColor: "var(--la-text-2)", roleBorder: "var(--la-line)" },
 { id: "pr", initials: "PR", name: "Priya Raman", email: "priya.raman@luka.co", role: "Staff", bg: "var(--la-pill)", roleBg: "var(--la-pill)", roleColor: "var(--la-text-2)", roleBorder: "var(--la-line)" },
 { id: "mc", initials: "MC", name: "Marcus Chen", email: "marcus.chen@luka.co", role: "CMS", bg: "var(--la-pill)", roleBg: "var(--la-pill)", roleColor: "var(--la-text-2)", roleBorder: "var(--la-line)" },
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

 return (
 <MotionConfig reducedMotion="user">
 <div className="la-ws flex-1 flex overflow-hidden">
 {/* Main area */}
 <div className="flex-1 flex flex-col min-w-0">
 {/* Top breadcrumb row */}
 <div
 className="flex items-center gap-2 px-5 py-3"
 style={{ borderBottom: "1px solid var(--la-line)" }}
 >
 <div
 className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px]"
 style={{ background: "var(--la-white)", border: "1px solid var(--la-line)" }}
 >
 <FileText size={13} style={{ color: "var(--la-text-2)" }} />
 <span
 className="text-[12px] font-medium"
 style={{ color: "var(--la-text)" }}
 >
 {engagement.name}
 </span>
 </div>

 <div
 className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px]"
 style={{ background: "var(--la-white)", border: "1px solid var(--la-line)" }}
 >
 <Inbox size={13} style={{ color: "var(--la-text-2)" }} />
 <span
 className="text-[12px] font-medium"
 style={{
 color: "var(--la-text)",
 fontFamily: "inherit",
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
 className="ml-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] text-[12px] font-medium"
 style={{
 background: "hsl(var(--destructive) / 0.1)",
 border: "1px solid hsl(var(--destructive) / 0.3)",
 color: "hsl(var(--destructive))",
 }}
 >
 <Lock size={12} strokeWidth={1.5} />
 File Locked
 </motion.div>
 )}
 </AnimatePresence>

 <div className={`${phase === "automation" && !automationComplete ? "" : "ml-auto"} flex items-center gap-2.5`}>
 {/* Team members */}
 <div className="relative">
 <motion.button
 onClick={() => setTeamOpen((v) => !v)}
 className="flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full transition-shadow"
 style={{
 background: "var(--la-white)",
 border: `1px solid ${teamOpen ? "var(--la-accent)" : "var(--la-line)"}`,
 boxShadow: teamOpen ? "none" : "none",
 }}
 title="Engagement team"
 >
 <div className="flex -space-x-2">
 {teamMembers.map((m, i) => (
 <div
 key={i}
 className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-medium"
 style={{ background: "var(--la-field-line)", color: "var(--la-text)", border: "2px solid var(--la-white)" }}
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
 className="absolute right-0 top-full mt-2 z-50 w-[340px] rounded-[12px] overflow-hidden"
 style={{
 background: "var(--la-white)",
 border: "1px solid var(--la-field-line)",
 boxShadow: "var(--la-menu-shadow)",
 }}
 >
 <div className="px-5 pt-4 pb-3" style={{ borderBottom: "1px solid var(--la-line)" }}>
 <div
 className="text-[11px] uppercase mb-0.5"
 style={{ color: "var(--la-text-2)", fontFamily: "inherit", fontWeight: 500 }}
 >
 Engagement Team
 </div>
 <div
 className="text-[18px] font-medium"
 style={{ color: "var(--la-text)", fontFamily: "inherit", letterSpacing: "-0.01em" }}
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
 className="grid grid-cols-2 gap-2 mb-2 p-2 rounded-[12px]"
 style={{ background: "var(--la-rail-bg)", border: "1px solid var(--la-line)" }}
 >
 {[
 { label: "Preparer", member: preparer, accent: "var(--la-accent)" },
 { label: "Reviewer", member: reviewer, accent: "var(--la-accent)" },
 ].map((slot) => (
 <div key={slot.label} className="flex flex-col gap-1">
 <div
 className="text-[11px] uppercase font-medium"
 style={{ color: slot.accent, fontFamily: "inherit" }}
 >
 {slot.label}
 </div>
 {slot.member ? (
 <div
 className="flex items-center gap-1.5 px-1.5 py-1 rounded-[8px]"
 style={{ background: "var(--la-white)", border: `1px solid var(--la-border-accent)` }}
 >
 <div
 className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-medium shrink-0"
 style={{ background: slot.member.bg }}
 >
 {slot.member.initials}
 </div>
 <div className="text-[11px] font-medium truncate flex-1" style={{ color: "var(--la-text)" }}>
 {slot.member.name.split(" ")[0]}
 </div>
 <button
 onClick={() => unassignMember(slot.member!.id)}
 className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-[hsl(var(--destructive)/0.1)] transition-colors"
 title={`Unassign ${slot.label}`}
 >
 <X size={10} style={{ color: "hsl(var(--destructive))" }} />
 </button>
 </div>
 ) : (
 <div
 className="flex items-center gap-1.5 px-2 py-1 rounded-[8px] text-[11px]"
 style={{ background: "var(--la-white)", border: "1px dashed var(--la-field-line)", color: "var(--la-text-2)" }}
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
 className="flex items-center gap-3 p-2 rounded-[12px] transition-colors"
 style={{ background: assigned ? "var(--la-panel-bg)" : "transparent", border: `1px solid ${assigned ? "var(--la-line)" : "transparent"}` }}
 >
 <div
 className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-medium shrink-0"
 style={{ background: m.bg }}
 >
 {m.initials}
 </div>
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-1.5">
 <div className="text-[13px] font-medium truncate" style={{ color: "var(--la-text)", fontFamily: "inherit" }}>
 {m.name}
 </div>
 <span
 className="px-1.5 py-px rounded-full text-[11px] font-medium shrink-0"
 style={{ background: m.roleBg, color: m.roleColor, border: `1px solid ${m.roleBorder}` }}
 >
 {m.role}
 </span>
 </div>
 <div className="flex items-center gap-1 mt-1">
 {(["Preparer", "Reviewer"] as AssignmentRole[]).map((role) => {
 const isActive = assigned === role;
 const accent = role === "Preparer" ? "var(--la-accent)" : "var(--la-accent)";
 return (
 <button
 key={role}
 onClick={() => (isActive ? unassignMember(m.id) : assignMember(m.id, role))}
 className="flex items-center gap-1 px-2 py-0.5 rounded-[8px] text-[11px] font-medium transition-all"
 style={
 isActive
 ? { background: accent, color: "var(--la-white)", border: `1px solid ${accent}` }
 : { background: "var(--la-white)", color: accent, border: `1px solid var(--la-field-line)` }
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
 style={{ background: "var(--la-white)", border: "1px solid var(--la-line)" }}
 title="Credit usage"
 >
 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
 <defs>
 <linearGradient id="credit-link-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
 <stop offset="0" style={{ stopColor: "var(--la-accent)" }} />
 <stop offset="1" style={{ stopColor: "var(--la-accent)" }} />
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
 <div className="relative w-16 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--la-pill)" }}>
 <div
 className="absolute inset-y-0 left-0 rounded-full"
 style={{
 width: "20%",
 background: "var(--la-accent)",
 }}
 />
 </div>
 <span
 className="text-[12px] font-medium tabular-nums"
 style={{ color: "var(--la-text)", fontFamily: "inherit" }}
 >
 10<span style={{ color: "var(--la-text-2)" }}>/50</span>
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
 </MotionConfig>
 );
};

export default EngagementWorkspaceShell;
