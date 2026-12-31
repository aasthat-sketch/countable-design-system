import { LukaMark } from "@/components/luka/LukaMark";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, Loader2, Circle, Activity } from "lucide-react";

export interface ActivityEntry {
 id: string;
 text: string;
 timestamp: string;
 status: "done" | "processing" | "pending";
 highlight?: boolean; // a key step (shown with emphasis, not colour)
}

interface LukaActivityPanelProps {
 entries: ActivityEntry[];
 isProcessing: boolean;
 minimized: boolean;
 onToggleMinimize: () => void;
}

const LukaActivityPanel = ({ entries, isProcessing, minimized, onToggleMinimize }: LukaActivityPanelProps) => {
 const activityScrollRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
 const t = setTimeout(() => {
 if (activityScrollRef.current) {
 activityScrollRef.current.scrollTo({ top: activityScrollRef.current.scrollHeight, behavior: "smooth" });
 }
 }, 80);
 return () => clearTimeout(t);
 }, [entries]);

 return (
 <>
 {/* Minimized: quiet chip in the context bar */}
 <AnimatePresence>
 {minimized && (
 <motion.button
 type="button"
 initial={{ opacity: 0, scale: 0.96 }}
 animate={{ opacity: 1, scale: 1 }}
 exit={{ opacity: 0, scale: 0.96 }}
 transition={{ duration: 0.15 }}
 onClick={onToggleMinimize}
 className="la-act-chip"
 aria-label={isProcessing ? "Show activity, Luka is working" : "Show activity"}
 >
 <Activity size={16} aria-hidden="true" />
 <span>Activity</span>
 {isProcessing && <span className="la-act-live" aria-hidden="true" />}
 </motion.button>
 )}
 </AnimatePresence>

 {/* Expanded: Luka card floating over the right of the thread */}
 <AnimatePresence>
 {!minimized && (
 <motion.div
 initial={{ opacity: 0, x: 12 }}
 animate={{ opacity: 1, x: 0 }}
 exit={{ opacity: 0, x: 12 }}
 transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
 className="la-act-panel"
 role="region"
 aria-label="Luka activity"
 >
 <div className="la-act-head">
 <LukaMark place="avatar" working={isProcessing} />
 <div className="la-act-head-txt">
 <h4>Activity</h4>
 <p>{isProcessing ? "Luka is working" : "Reconciliation engine"}</p>
 </div>
 <button type="button" className="la-icon-btn" onClick={onToggleMinimize} aria-label="Hide activity">
 <X size={18} aria-hidden="true" />
 </button>
 </div>

 <div ref={activityScrollRef} className="la-act-list">
 {entries.length === 0 ? (
 <p className="la-act-empty">No activity yet</p>
 ) : (
 entries.map((entry, i) => (
 <motion.div
 key={entry.id}
 initial={{ opacity: 0, y: 4 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.2 }}
 className={`la-act-row st-${entry.status}${entry.highlight ? " is-key" : ""}`}
 >
 <span className="la-act-ic" aria-hidden="true">
 {entry.status === "done" ? (
 <CheckCircle2 size={16} />
 ) : entry.status === "processing" ? (
 <Loader2 size={16} className="la-spin" />
 ) : (
 <Circle size={16} />
 )}
 </span>
 <div className="la-act-txt">
 <p>{entry.text}</p>
 <time>{entry.timestamp}</time>
 </div>
 </motion.div>
 ))
 )}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </>
 );
};

export default LukaActivityPanel;
