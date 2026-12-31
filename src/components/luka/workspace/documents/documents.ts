/* Demo data only: the documents in the Workspaces right panel and the ones Luka generates in the middle panel. */

export type DocKind = "PDF" | "XLSX" | "DOCX" | "JPEG";

export interface WorkspaceDoc {
  id: string;
  name: string;
  kind: DocKind;
  /** Luka documents can be saved to the engagement; the client's uploads are already theirs */
  origin: "upload" | "luka";
  /** What the preview shows (see documentContent) */
  content: string;
}

const upload = (name: string, kind: DocKind, content: string): WorkspaceDoc => ({ id: `upload:${name}`, name, kind, origin: "upload", content });
const luka = (name: string, kind: DocKind, content: string): WorkspaceDoc => ({ id: `luka:${name}`, name, kind, origin: "luka", content });

export const USER_UPLOADS: WorkspaceDoc[] = [
  upload("Rental Agreements.pdf", "PDF", "rental"),
  upload("Trial Balance_2024.xlsx", "XLSX", "trial-balance"),
  upload("Knowledge of business_2024.docx", "DOCX", "business"),
  upload("Shareholders agreement.pdf", "PDF", "shareholders"),
  upload("Office Floor Plan.jpeg", "JPEG", "floor-plan"),
  upload("Certificate of Incorporation.pdf", "PDF", "certificate"),
  upload("Bylaws (Restated).docx", "DOCX", "bylaws"),
  upload("Operating Account Terms.pdf", "PDF", "account-terms"),
];

export const LUKA_DOCS: WorkspaceDoc[] = [
  luka("Rental Agreements.pdf", "PDF", "rental"),
  luka("Trial Balance_2024.xlsx", "XLSX", "trial-balance"),
  luka("Knowledge of business_2024.docx", "DOCX", "business"),
  luka("Shareholders agreement.pdf", "PDF", "shareholders"),
];

export type GeneratedGroup = "letter" | "checklist" | "note" | "statement" | "workpaper";

/** A document Luka generated in the middle panel. The same card always gives the same id, so every place that lists it agrees. */
export const generatedDoc = (group: GeneratedGroup, title: string): WorkspaceDoc => {
  const kind: DocKind = group === "workpaper" ? "XLSX" : "DOCX";
  return { id: `${group}:${title}`, name: `${title}.${kind.toLowerCase()}`, kind, origin: "luka", content: `${group}:${title}` };
};

/** The card of the open document, in every middle-panel list */
export const OPEN_CARD = { background: "var(--la-accent-soft)", border: "1px solid var(--la-accent)" };
