// PET-7: medical document labels, file checks and the upload body (pure, tested in documents.test.js).

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

/** The accept attribute for the file picker. */
export const ACCEPT = ACCEPTED_TYPES.join(",");

export const DOC_TYPES = [
  { value: "LAB", label: "Lab result" },
  { value: "IMAGING", label: "Imaging" },
  { value: "REPORT", label: "Vet report" },
  { value: "PRESCRIPTION", label: "Prescription" },
  { value: "VACCINE_CERT", label: "Vaccination certificate" },
  { value: "INSURANCE", label: "Insurance" },
  { value: "OTHER", label: "Other" },
];

/** "Lab result" for LAB; anything unknown reads as "Other". */
export function docTypeLabel(value) {
  return DOC_TYPES.find((t) => t.value === value)?.label ?? "Other";
}

/** "900 B", "242 KB", "1.2 MB". */
export function fileSizeLabel(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** The same check the server makes, before a 10 MB upload starts: null when the file is fine, else the message. */
export function checkFile(file) {
  if (!file) return "Choose a PDF or a photo of the document.";
  if (!ACCEPTED_TYPES.includes(file.type)) return "Upload a PDF, or a JPEG, PNG or WebP photo.";
  if (file.size > MAX_DOCUMENT_BYTES) return "The file must be 10 MB or smaller.";
  return null;
}

/** The multipart body for an upload (or an edit, without a file). */
export function documentBody(form, file) {
  const body = new FormData();
  body.append("name", form.name.trim());
  body.append("doc_type", form.doc_type);
  body.append("document_date", form.document_date);
  body.append("notes", form.notes.trim());
  if (file) body.append("file", file);
  return body;
}

/** Documents of one type, or all of them for "ALL". */
export function filterByType(docs, type) {
  return type === "ALL" ? docs : docs.filter((d) => d.doc_type === type);
}

/** The saved file's name, matching the server's: "Blood test.pdf", "X-ray 03-2026.jpg". */
export function downloadName(doc) {
  return doc.name.replace(/[/\\]/g, "-") + (doc.kind === "PDF" ? ".pdf" : ".jpg");
}

/** The protected address of a document's file (the token goes in a header, so links can't point at it directly). */
export function documentFileUrl(petId, docId, download = false) {
  return `/pets/${petId}/documents/${docId}/file/${download ? "?download=1" : ""}`;
}

/**
 * Where a card's thumbnail comes from: photos only (a PDF shows a drawn sheet), and only once the
 * Documents section has been opened, so other tabs never download full-size scans.
 */
export function thumbnailUrl(petId, doc, sectionOpened) {
  return sectionOpened && doc.kind === "IMAGE" ? documentFileUrl(petId, doc.id) : null;
}
