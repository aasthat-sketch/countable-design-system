import { Check, Download, Eye, Save } from "lucide-react";
import { LukaTip } from "@/components/luka/LukaTooltip";
import { cn } from "@/lib/utils";
import { DOC_ICON } from "./documents/DocumentPreview";
import { LUKA_DOCS, USER_UPLOADS, type DocKind, type WorkspaceDoc } from "./documents/documents";
import { PANEL_ROW, PANEL_ROW_TEXT, PanelSection } from "./PanelSection";

const KIND_COLOR: Record<DocKind, string> = { PDF: "hsl(var(--destructive))", XLSX: "var(--la-success)", DOCX: "var(--la-accent)", JPEG: "var(--la-accent)" };

interface DocumentsTabProps {
  /** Id of the document open in the preview */
  openId?: string;
  savedIds: ReadonlySet<string>;
  onOpen: (doc: WorkspaceDoc) => void;
  onSave: (doc: WorkspaceDoc) => void;
  onDownload: (doc: WorkspaceDoc) => void;
}

/** The right panel's document list. A row opens the preview; its buttons show on hover and focus. */
const DocumentsTab = ({ openId, savedIds, onOpen, onSave, onDownload }: DocumentsTabProps) => {
  const renderRow = (doc: WorkspaceDoc) => {
    const Icon = DOC_ICON[doc.kind];
    const saved = savedIds.has(doc.id);
    const saveLabel = saved ? "Saved to engagement" : "Save to engagement";
    return (
      <div key={doc.id} className={cn(PANEL_ROW, "la-docrow", doc.id === openId && "is-open", saved && "is-saved")}>
        <Icon size={15} className="shrink-0" style={{ color: KIND_COLOR[doc.kind] }} aria-hidden="true" />
        <button type="button" className={cn(PANEL_ROW_TEXT, "la-docrow-open text-left")} style={{ color: "var(--la-text-2)" }} aria-current={doc.id === openId || undefined} title={doc.name} onClick={() => onOpen(doc)}>
          {doc.name}
        </button>
        <span className="la-acts">
          <LukaTip label="View"><button type="button" className="la-act" aria-label="View" onClick={() => onOpen(doc)}><Eye size={16} strokeWidth={1.5} /></button></LukaTip>
          {doc.origin === "luka" && (
            <LukaTip label={saveLabel}>
              <button type="button" className={cn("la-act", saved && "is-saved")} aria-label={saveLabel} aria-disabled={saved || undefined} onClick={() => onSave(doc)}>
                {saved ? <Check size={16} strokeWidth={1.5} /> : <Save size={16} strokeWidth={1.5} />}
              </button>
            </LukaTip>
          )}
          <LukaTip label="Download"><button type="button" className="la-act" aria-label="Download" onClick={() => onDownload(doc)}><Download size={16} strokeWidth={1.5} /></button></LukaTip>
        </span>
      </div>
    );
  };

  return (
    <div className="px-3 pb-6">
      <PanelSection title="User uploads">{USER_UPLOADS.map(renderRow)}</PanelSection>
      <PanelSection title="Luka AI preparer documents">{LUKA_DOCS.map(renderRow)}</PanelSection>
    </div>
  );
};

export default DocumentsTab;
