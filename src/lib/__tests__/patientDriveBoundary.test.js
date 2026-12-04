import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const patientRoute = read("../../../base44/functions/runClinicProblemSolver/entry.ts");
const driveRoute = read("../../../base44/functions/searchDriveKnowledge/entry.ts");
const candidateRoute = read("../../../base44/functions/createDriveSourceCandidate/entry.ts");
const preparationRoute = read("../../../base44/functions/prepareDriveEvidence/entry.ts");
const sourceManager = read("../../../src/pages/SourceFileManager.jsx");
const liveAgent = read("../agentLiveRun.js");
const patientAssistant = read("../../../src/pages/Assistant.jsx");
const chatMessage = read("../../../src/components/assistant/ChatMessage.jsx");

describe("patient-facing Google Drive boundary", () => {
  it("keeps the patient decision route on governed retrieval only", () => {
    expect(patientRoute).toContain('base44.functions.invoke("getGovernedKnowledge"');
    for (const forbidden of [
      "searchDriveCorpus",
      "searchDriveKnowledge",
      "driveKnowledgeSearch",
      "educationalReferences",
      "educationalReferenceReply",
      "educational_references",
    ]) {
      expect(patientRoute).not.toContain(forbidden);
    }
  });

  it("keeps shared Drive corpus search behind the authenticated admin gate", () => {
    const adminGate = driveRoute.indexOf('user?.role !== "admin"');
    const corpusSearch = driveRoute.indexOf("const outcome = await searchDriveCorpus");
    expect(adminGate).toBeGreaterThan(-1);
    expect(corpusSearch).toBeGreaterThan(adminGate);
  });

  it("keeps Drive source-candidate creation behind the admin gate", () => {
    const adminGate = candidateRoute.indexOf('user?.role !== "admin"');
    const privilegedWrite = candidateRoute.indexOf("KnowledgeSource.create");
    expect(adminGate).toBeGreaterThan(-1);
    expect(privilegedWrite).toBeGreaterThan(adminGate);
  });

  it("keeps Drive evidence preparation and file reads behind the admin gate", () => {
    const adminGate = preparationRoute.indexOf('user?.role !== "admin"');
    const driveConnection = preparationRoute.indexOf('connectors.getConnection("googledrive")');
    const evidenceWrite = preparationRoute.indexOf("EvidencePreparation.create");
    expect(adminGate).toBeGreaterThan(-1);
    expect(driveConnection).toBeGreaterThan(adminGate);
    expect(evidenceWrite).toBeGreaterThan(adminGate);
  });

  it("renders Drive source intake only after the administrator-only UI guard", () => {
    const adminGuard = sourceManager.indexOf("if (!isAdmin) {");
    const sourceIntake = sourceManager.indexOf("<DriveSourceIntake");
    expect(adminGuard).toBeGreaterThan(-1);
    expect(sourceIntake).toBeGreaterThan(adminGuard);
  });

  it("does not project Drive discovery calls into patient agent traces or chat", () => {
    expect(liveAgent).not.toContain('"searchDriveKnowledge"');
    expect(patientAssistant).not.toContain('"searchdriveknowledge"');
    expect(chatMessage).not.toContain('"searchdriveknowledge"');
  });

  it("renders evidence explainer cards as accessible interactive controls", () => {
    expect(patientAssistant).toContain("onClick={() => setActiveFeature((current) => current === id ? null : id)}");
    expect(patientAssistant).toContain("aria-expanded={activeFeature === id}");
    expect(patientAssistant).toContain('role="region"');
    expect(patientAssistant).toContain("{selectedFeature.description}");
    expect(patientAssistant).toContain('title: ar ? "مصدر وحالة مراجعة" : "Source & review status"');
    expect(patientAssistant).toContain("Unreviewed Google Drive content is not used in patient answers.");
  });
});
