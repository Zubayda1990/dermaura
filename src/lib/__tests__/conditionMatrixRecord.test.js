import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("ConditionMatrixRecord governance boundary", () => {
  const schema = JSON.parse(read("../../../base44/entities/ConditionMatrixRecord.jsonc"));
  const clinicalRetrieval = read("../../../base44/functions/getClinicalEvidence/entry.ts");
  const analysis = read("../../../src/lib/generateAnalysis.js");

  it("restricts every matrix operation to administrators", () => {
    for (const operation of ["read", "create", "update", "delete"]) {
      expect(schema.rls[operation].user_condition.role).toBe("admin");
    }
  });

  it("keeps source-declared retrieval flags separate from runtime eligibility", () => {
    expect(schema.properties.source_declared_rag_eligible).toBeDefined();
    expect(schema.properties.rag_eligible.default).toBe(false);
    expect(schema.properties.patient_release_enabled.default).toBe(false);
    expect(schema.properties.source_identity_verified.default).toBe(false);
    expect(schema.properties.evidence_locator_verified.default).toBe(false);
  });

  it("preserves medical and safety data in separate matrix fields", () => {
    expect(schema.properties.medical_treatments_physician_only.type).toBe("array");
    expect(schema.properties.cosmetic_actives_allowed.type).toBe("array");
    expect(schema.properties.quarantined_original_fields.type).toBe("object");
    expect(schema.properties.duplicate_group.type).toBe("array");
    expect(schema.properties.raw_matrix_record_json.type).toBe("string");
  });

  it("does not expose the new matrix table or legacy KnowledgeEntry through patient-facing clinical retrieval", () => {
    expect(clinicalRetrieval).not.toContain("ConditionMatrixRecord");
    expect(clinicalRetrieval).not.toContain("KnowledgeEntry.list");
    expect(clinicalRetrieval).toContain("ClinicalEntry.list");
    expect(clinicalRetrieval).toContain('decision: "NO_GOVERNED_CLINICAL_ROW"');
    expect(analysis).toContain("No reviewed clinical evidence is available for this selection.");
  });
});
