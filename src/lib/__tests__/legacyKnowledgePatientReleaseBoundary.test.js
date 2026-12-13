import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("legacy knowledge patient-release boundary", () => {
  const reviewedKnowledge = read("../../../base44/functions/getReviewedKnowledge/entry.ts");
  const clinicalEvidence = read("../../../base44/functions/getClinicalEvidence/entry.ts");
  const governedKnowledge = read("../../../base44/functions/getGovernedKnowledge/entry.ts");
  const analysis = read("../../../src/lib/generateAnalysis.js");

  it("never loads legacy KnowledgeEntry records for patient release", () => {
    expect(reviewedKnowledge).not.toContain("KnowledgeEntry.list");
    expect(clinicalEvidence).not.toContain("KnowledgeEntry.list");
    expect(reviewedKnowledge).toContain("entries: []");
    expect(clinicalEvidence).toContain("entries: []");
  });

  it("keeps ClinicalEntry limited to selector labels", () => {
    expect(clinicalEvidence).toContain("ClinicalEntry.list");
    expect(clinicalEvidence).toContain("buildClinicalMetadataOptions(legacyEntries as any[])");
    expect(clinicalEvidence).toContain("legacy_clinical_entries_used_for_selector_labels_only: true");
    expect(clinicalEvidence).toContain('decision: "NO_GOVERNED_CLINICAL_ROW"');
  });

  it("keeps approved KnowledgeClaim release behind the formal governance gate", () => {
    expect(governedKnowledge).toContain("hasCurrentVerifiedApproval(");
    expect(governedKnowledge).toContain("hasTraceableClaim(claim, source)");
    expect(governedKnowledge).toContain('record_type: "knowledge_claim"');
  });

  it("stops personalized analysis before the LLM without reviewed clinical rows", () => {
    expect(analysis).toContain("No reviewed clinical evidence is available for this selection.");
    expect(analysis).toContain('kind: "insufficient_evidence"');
  });
});
