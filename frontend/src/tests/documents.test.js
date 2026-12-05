// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DOC_TYPES, checkFile, docTypeLabel, documentBody, documentFileUrl, downloadName, fileSizeLabel, filterByType, thumbnailUrl,
} from "../lib/documents.js";

const MB = 1024 * 1024;

test("the seven document types in the spec's order", () => {
  assert.deepEqual(
    DOC_TYPES.map((t) => t.value),
    ["LAB", "IMAGING", "REPORT", "PRESCRIPTION", "VACCINE_CERT", "INSURANCE", "OTHER"],
  );
  assert.equal(docTypeLabel("VACCINE_CERT"), "Vaccination certificate");
  assert.equal(docTypeLabel("SOMETHING_NEW"), "Other");
});

test("file sizes read naturally", () => {
  assert.equal(fileSizeLabel(900), "900 B");
  assert.equal(fileSizeLabel(248113), "242 KB");
  assert.equal(fileSizeLabel(1258291), "1.2 MB");
});

test("a picked file is checked before upload with the server's messages", () => {
  assert.equal(checkFile({ type: "text/plain", size: 10 }), "Upload a PDF, or a JPEG, PNG or WebP photo.");
  assert.equal(checkFile({ type: "application/pdf", size: 10 * MB + 1 }), "The file must be 10 MB or smaller.");
  assert.equal(checkFile({ type: "image/png", size: MB }), null);
  assert.equal(checkFile({ type: "application/pdf", size: 10 * MB }), null);
  assert.equal(checkFile(null), "Choose a PDF or a photo of the document.");
});

test("the upload body trims text and only carries a file when there is one", () => {
  const file = { name: "scan.pdf" };
  const body = documentBody({ name: "  Blood test ", doc_type: "LAB", document_date: "2026-03-14", notes: " fasting " }, file);
  assert.equal(body.get("name"), "Blood test");
  assert.equal(body.get("notes"), "fasting");
  assert.equal(body.get("doc_type"), "LAB");
  assert.equal(body.get("document_date"), "2026-03-14");
  assert.ok(body.has("file"));
  assert.equal(documentBody({ name: "x", doc_type: "OTHER", document_date: "2026-01-01", notes: "" }, null).has("file"), false);
});

test("filtering by type, or ALL for everything", () => {
  const docs = [{ id: 1, doc_type: "LAB" }, { id: 2, doc_type: "IMAGING" }];
  assert.deepEqual(filterByType(docs, "LAB").map((d) => d.id), [1]);
  assert.deepEqual(filterByType(docs, "ALL").map((d) => d.id), [1, 2]);
});

test("a downloaded file is named after the document, without path separators", () => {
  assert.equal(downloadName({ name: "Blood test", kind: "PDF" }), "Blood test.pdf");
  assert.equal(downloadName({ name: "X-ray 03/2026", kind: "IMAGE" }), "X-ray 03-2026.jpg");
});

test("the protected file address, inline or as a download", () => {
  assert.equal(documentFileUrl(3, 9), "/pets/3/documents/9/file/");
  assert.equal(documentFileUrl(3, 9, true), "/pets/3/documents/9/file/?download=1");
});

test("a thumbnail loads only for photos, and only once the Documents section has been opened", () => {
  const photo = { id: 9, kind: "IMAGE" };
  assert.equal(thumbnailUrl(3, photo, true), "/pets/3/documents/9/file/");
  assert.equal(thumbnailUrl(3, photo, false), null);
  assert.equal(thumbnailUrl(3, { id: 4, kind: "PDF" }, true), null);
});
