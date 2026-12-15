import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const syncRoute = read("../../../base44/functions/syncDriveKnowledgeLibrary/entry.ts");
const documentSchemaText = read("../../../base44/entities/DriveKnowledgeDocument.jsonc");
const syncSchemaText = read("../../../base44/entities/DriveKnowledgeSync.jsonc");
const sourceCandidate = read("../../../base44/functions/createDriveSourceCandidate/entry.ts");
const patientRoute = read("../../../base44/functions/runClinicProblemSolver/entry.ts");
const libraryPage = read("../../../src/pages/KnowledgeLibrary.jsx");
const settingsPage = read("../../../src/pages/Settings.jsx");

describe("Google Drive knowledge-library inventory boundary", () => {
  it("requires an authenticated administrator before accessing the Drive connector", () => {
    const authGate = syncRoute.indexOf('user.role !== "admin"');
    const connectorAccess = syncRoute.indexOf('connectors.getConnection("googledrive")');
    expect(authGate).toBeGreaterThan(-1);
    expect(connectorAccess).toBeGreaterThan(authGate);
  });

  it("stores only Drive metadata during the inventory phase", () => {
    expect(syncRoute).toContain("files(id,name,mimeType,modifiedTime,size,webViewLink,md5Checksum,description)");
    expect(syncRoute).toContain("document_contents_not_extracted: true");
    expect(syncRoute).not.toContain("quoted_evidence");
    expect(syncRoute).not.toContain("KnowledgeClaim.create");
    expect(syncRoute).not.toContain("KnowledgeClaim.update");
  });

  it("uses the current Base44 paginated entity SDK contract", () => {
    expect(syncRoute).toContain('filter({ drive_file_id: { $in: ids } }, { limit: ids.length })');
    expect(libraryPage).toContain('list({ sort: "-last_seen_at", limit: 500 })');
    expect(libraryPage).toContain("response?.items");
  });

  it("refuses to report an incomplete all-drives search as a complete inventory", () => {
    expect(syncRoute).toContain("payload?.incompleteSearch === true");
    expect(syncRoute).toContain("if (page.incompleteSearch)");
  });

  it("persists server-side pagination state for resumable inventory", () => {
    expect(syncRoute).toContain("next_page_token");
    expect(syncRoute).toContain('action !== "start" && action !== "continue"');
    expect(syncRoute).toContain('if (syncRecord.status !== "running")');
    expect(syncRoute).toContain("page.nextPageToken");
    expect(syncRoute).toContain("has_more: Boolean(nextToken)");
  });

  it("keeps the new index and sync history administrator-only", () => {
    const documentSchema = JSON.parse(documentSchemaText);
    const syncSchema = JSON.parse(syncSchemaText);
    for (const schema of [documentSchema, syncSchema]) {
      expect(schema.rls.read.user_condition.role).toBe("admin");
      expect(schema.rls.create.user_condition.role).toBe("admin");
      expect(schema.rls.update.user_condition.role).toBe("admin");
      expect(schema.rls.delete.user_condition.role).toBe("admin");
    }
  });

  it("links an imported Drive source candidate to its index record without approval", () => {
    expect(sourceCandidate).toContain("DriveKnowledgeDocument.filter");
    expect(sourceCandidate).toContain('source_status: "linked"');
    expect(sourceCandidate).toContain("document_linked: documentLinked");
    expect(sourceCandidate).toContain("No claim was created, approved, conditionally approved, rejected, or promoted");
  });

  it("keeps raw Drive inventory out of patient-facing retrieval", () => {
    expect(patientRoute).toContain('base44.functions.invoke("getGovernedKnowledge"');
    expect(patientRoute).not.toContain("DriveKnowledgeDocument");
    expect(patientRoute).not.toContain("DriveKnowledgeSync");
    expect(patientRoute).not.toContain("searchDriveCorpus");
  });

  it("exposes the library page only through the admin settings section", () => {
    expect(settingsPage).toContain("{isAdmin && (");
    expect(settingsPage).toContain('to="/knowledge-library"');
    expect(libraryPage).toContain('user?.role === "admin"');
    expect(libraryPage).toContain('functions.invoke("syncDriveKnowledgeLibrary"');
    expect(libraryPage).toContain('action === "continue"');
  });
});