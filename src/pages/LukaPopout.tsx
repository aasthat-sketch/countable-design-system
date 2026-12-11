import { useEffect } from "react";
import AskLukaOverlay from "@/components/AskLukaOverlay";

/** Luka on its own in a popped-out browser window: no platform top bar or left menu. */
export default function LukaPopout() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Luka";
    return () => { document.title = prev; };
  }, []);
  return (
    <div className="h-screen w-screen overflow-hidden bg-background">
      <AskLukaOverlay open onOpenChange={(o) => { if (!o) window.close(); }} />
    </div>
  );
}
