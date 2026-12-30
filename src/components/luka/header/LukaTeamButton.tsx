import { useEffect, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, UserPlus, X } from "lucide-react";
import { LukaPopoverContent } from "@/components/luka/LukaMenu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { readJsonFromLocalStorage, writeJsonToLocalStorage } from "@/lib/safeJson";

/** The engagement team in Luka's header: avatars that open the Preparer and Reviewer assignments. */
export function LukaTeamButton({ clientName, disabled }: { clientName: string; disabled?: boolean }) {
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
 <PopoverPrimitive.Root>
 <Tooltip>
 <TooltipTrigger asChild>
 <PopoverPrimitive.Trigger asChild>
 <button type="button" className="la-hdr-team disabled:cursor-not-allowed disabled:opacity-50" disabled={disabled} aria-label={`Engagement team, ${teamMembers.length} people`}>
 {teamMembers.map((m) => <span key={m.id} className="la-hdr-av" aria-hidden="true">{m.initials}</span>)}
 <span className="la-hdr-av-more" aria-hidden="true">+{teamMembers.length - 1}</span>
 </button>
 </PopoverPrimitive.Trigger>
 </TooltipTrigger>
 <TooltipContent side="bottom" sideOffset={6} className="la-tooltip"><p>Engagement team</p></TooltipContent>
 </Tooltip>
 <LukaPopoverContent align="end" className="la-team-pop" aria-label="Engagement team">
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
 {clientName}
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
 </LukaPopoverContent>
 </PopoverPrimitive.Root>
 );
}
