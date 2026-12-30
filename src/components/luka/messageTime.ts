/** When a message was sent, e.g. "Dec 30, 3:22 PM". */
export const fmtMsgTime = (t: number) => {
  const d = new Date(t);
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
};
