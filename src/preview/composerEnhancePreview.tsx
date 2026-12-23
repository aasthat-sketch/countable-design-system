/**
 * TEMPORARY design-review page for the Enhance prompt composer (Phase 1).
 * Dev server only: http://localhost:5174/preview/composer-enhance.html
 * Not part of the app routes; the live composer is untouched.
 *
 * Query params: ?w=<px> chat column width (default 500, Luka's default window at 1440px)
 *               ?draft=<text> starting draft · ?files=0 no attachment · ?fail=1 the mock rewrite fails
 */
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LukaComposer } from "@/components/luka/composer/LukaComposer";
import { enhancePrompt } from "@/components/luka/composer/enhancePrompt";
import { loadEngagements } from "@/store/engagementsStore";
import "@/index.css";
import "@/components/luka/luka-alive.css";

const q = new URLSearchParams(location.search);
const ENG_ID = "AUD-NPM-Dec312025";
const eng = loadEngagements().find((e) => e.id === ENG_ID);
const context = { client: eng?.client, period: eng?.yearEnd ? `FY ${eng.yearEnd}` : undefined };
const width = Number(q.get("w")) || 500;
const failing = q.get("fail") === "1";

function Preview() {
  const [files, setFiles] = useState<string[]>(q.get("files") === "0" ? [] : ["Bank statement – October 2026.pdf"]);
  return (
    <TooltipProvider delayDuration={200}>
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "end center", padding: 24, background: "#eef0f3" }}>
        <div className="luka-alive la-frame" style={{ position: "relative", width, height: 560, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
          <LukaComposer
            context={context}
            attachments={files}
            onRemoveAttachment={(f) => setFiles((l) => l.filter((x) => x !== f))}
            initialDraft={q.get("draft") ?? ""}
            enhance={failing ? async (d, c, o) => { await enhancePrompt(d, c, o); throw new Error("mock failure"); } : enhancePrompt}
          />
        </div>
      </div>
    </TooltipProvider>
  );
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><Preview /></React.StrictMode>);
