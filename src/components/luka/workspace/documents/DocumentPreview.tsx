import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, Check, Download, FileSpreadsheet, FileText, Image, PanelRightClose, Save } from "lucide-react";
import { LukaTip } from "@/components/luka/LukaTooltip";
import { cn } from "@/lib/utils";
import { ChecklistContent } from "../ChecklistPreviewPanel";
import { FS_SECTIONS, StatementPage } from "../FinancialStatementPreview";
import { noteLines } from "../NotesPreviewPanel";
import type { DocKind, WorkspaceDoc } from "./documents";
import { documentSheets, documentText, type EngagementFacts } from "./documentContent";
import { FLOOR_PLAN_RATIO, FloorPlan } from "./FloorPlan";
import { ImageViewer, PagesViewer, SheetViewer, TextPage } from "./viewers";

export const DOC_ICON: Record<DocKind, typeof FileText> = { PDF: FileText, DOCX: FileText, XLSX: FileSpreadsheet, JPEG: Image };

const renderContent = (doc: WorkspaceDoc, facts: EngagementFacts, width: number): ReactNode => {
  if (doc.kind === "XLSX") return <SheetViewer sheets={documentSheets(doc)} />;
  if (doc.kind === "JPEG") return <ImageViewer width={width} ratio={FLOOR_PLAN_RATIO}><FloorPlan /></ImageViewer>;
  const [group, title] = doc.content.split(":");
  if (group === "checklist") return <PagesViewer kind="word" width={width} minWidth={460} pages={[<><h3>{title}</h3><ChecklistContent title={title} /></>]} />;
  if (group === "statement") {
    const sections = title === "Financial Statements" ? FS_SECTIONS : [title];
    return <PagesViewer kind="word" width={width} minWidth={520} pages={sections.map((s) => <StatementPage key={s} section={s} />)} />;
  }
  const pages = group === "note" ? [noteLines(title)] : documentText(doc, facts) ?? [];
  return <PagesViewer kind={doc.kind === "PDF" ? "pdf" : "word"} width={width} pages={pages.map((lines, i) => <TextPage key={i} lines={lines} />)} />;
};

interface DocumentPreviewProps {
  doc: WorkspaceDoc;
  facts: EngagementFacts;
  /** The width the panel settles at, so pages don't reflow while it opens */
  width: number;
  saved: boolean;
  onBack: () => void;
  onClose: () => void;
  onSave: () => void;
  onDownload: () => void;
}

/** A document in the Workspaces right panel, with the Threads preview's header and buttons. */
export const DocumentPreview = ({ doc, facts, width, saved, onBack, onClose, onSave, onDownload }: DocumentPreviewProps) => {
  const pane = useRef<HTMLElement>(null);
  const Icon = DOC_ICON[doc.kind];

  // Screen readers hear "Document: name", and Escape closes the document (never Luka)
  useEffect(() => { pane.current?.focus({ preventScroll: true }); }, [doc.id]);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector('[role="menu"][data-state="open"], [role="dialog"][data-state="open"], .la-engp, .la-peek.is-open')) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section ref={pane} tabIndex={-1} className="la-file-pane la-doc-pane" aria-label={`Document: ${doc.name}`}>
      <div className="la-file-in" style={{ width }}>
        <div className="la-file-head">
          <LukaTip label="Back to Documents">
            <button type="button" className="la-doc-btn" aria-label="Back to Documents" onClick={onBack}><ArrowLeft size={16} strokeWidth={1.5} /></button>
          </LukaTip>
          <span className="la-file-ic sm" aria-hidden="true"><Icon size={16} strokeWidth={1.5} /></span>
          <div className="la-file-id"><h3 className="la-file-title" title={doc.name}>{doc.name}</h3></div>
          <div className="la-file-actions">
            {doc.origin === "luka" && (
              <LukaTip label={saved ? "Saved to engagement" : "Save to engagement"}>
                <button type="button" className={cn("la-btn-pri", saved && "is-saved")} aria-label={saved ? "Saved to engagement" : "Save to engagement"} aria-disabled={saved || undefined} onClick={onSave}>
                  {saved ? <Check size={16} strokeWidth={2} /> : <Save size={16} strokeWidth={1.5} />}
                </button>
              </LukaTip>
            )}
            <LukaTip label="Download">
              <button type="button" className="la-btn-sec" aria-label="Download" onClick={onDownload}><Download size={16} strokeWidth={1.5} /></button>
            </LukaTip>
            <div className="la-doc-ctl">
              <LukaTip label="Close document">
                <button type="button" className="la-doc-btn" aria-label="Close document" onClick={onClose}><PanelRightClose size={16} strokeWidth={1.5} /></button>
              </LukaTip>
            </div>
          </div>
        </div>
        <div key={doc.id} className="la-doc-view">{renderContent(doc, facts, width)}</div>
      </div>
    </section>
  );
};
