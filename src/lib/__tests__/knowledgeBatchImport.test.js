import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalizeKnowledgeBatchFiles } from "../../../base44/shared/knowledgeBatchNormalizer.ts";

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

function file(file_name, value) {
  return { file_name, content: JSON.stringify(value) };
}

describe("governed knowledge batch normalization", () => {
  it("keeps sources unverified and creates review-only claim candidates", () => {
    const base = {
      metadata: { knowledge_base_id: "DSC-KB-V1.0.0" },
      source_documents: [
        { source_doc_id: "SRC-KO-2-1", file_name: "lecture.pdf", language: "ko", copyright_license: "proprietary_internal_only" },
        { source_doc_id: "SRC-EN-KDERM", file_name: "report.pdf", author: "Unattributed", copyright_license: "unattributed" },
      ],
      scientific_research: [
        { research_id: "RES-TEST-001", title: "A review", authors: "A. Author", study_design: "clinical_review", doi: "10.0000/test" },
      ],
      skin_anatomy_and_physiology: [
        {
          record_id: "KO-MC-001",
          source_doc_id: "SRC-KO-2-1",
          page_or_slide_ref: "Slides 1-17",
          topic: "Skin barrier",
          summary_en: "A scoped skin-barrier summary.",
          summary_ar: "ملخص محدد عن حاجز الجلد.",
          reliability_bucket: "A_established",
          ebm_classification: "strongly_supported",
          research_ids: ["RES-TEST-001"],
          is_rag_eligible: true,
        },
      ],
      cosmetic_ingredients_and_mfds: {
        verified_active_monographs: [
          {
            claim_code: "EV-ACTIVE-001",
            inci_name: "Test Active",
            names: { en: "Test Active", ar: "مكوّن اختباري" },
            source_doc_id: "SRC-KO-2-1",
            page_or_slide_ref: "Slide 5",
            verified_summary_en: "A test active summary.",
            verified_summary_ar: "ملخص المكوّن الاختباري.",
            ebm_classification: "moderately_supported",
            is_rag_eligible: true,
          },
        ],
        whitening_functional_notified_table: {
          source_doc_id: "SRC-KO-2-1",
          page_or_slide_ref: "Slide 14",
          ingredients: [{ name: "Example" }],
        },
        anti_wrinkle_functional_notified_table: {
          source_doc_id: "SRC-KO-2-1",
          page_or_slide_ref: "Slide 13",
          ingredients: [{ name: "Example" }],
        },
        uv_filters_notified_table: {
          source_doc_id: "SRC-KO-2-1",
          page_or_slide_ref: "Slide 13",
          ingredients: [{ name: "Example" }],
        },
      },
      lifestyle_and_emerging_aesthetics: [
        {
          claim_code: "EV-LIFE-001",
          source_doc_id: "SRC-EN-KDERM",
          page_or_slide_ref: "Section 2",
          verified_summary_en: "A physician-only referral context.",
          verified_summary_ar: "سياق يتطلب إحالة للطبيب.",
          requires_licensed_physician: true,
          is_invasive: true,
          is_rag_eligible: true,
        },
      ],
      safety_and_red_flags: [
        { safety_id: "SAFE-001", target: "Test", severity_level: "caution", action_ar: "تنبيه", action_en: "Caution" },
      ],
      quarantined_and_myth_debunk: [
        { claim_code: "EV-Q-001", original_claim: "Unsafe claim", scientific_refutation_ar: "مرفوض", scientific_refutation_en: "Refuted" },
      ],
    };

    const botanicals = {
      patch_metadata: { patch_id: "DSC-KB-PATCH-V1.1.0-BOTANICALS" },
      source_documents: [
        { source_doc_id: "SRC-KO-6-1", file_name: "botanicals.pdf", language: "ko", copyright_license: "proprietary_internal_only" },
      ],
      scientific_research: [
        { research_id: "RES-BOT-001", title: "Botanical review", study_design: "review" },
      ],
      botanical_extracts_verified: [
        {
          claim_code: "EV-BOT-01",
          inci_name: "GLYCYRRHIZA GLABRA",
          names: { en: "Licorice Root Extract", ar: "مستخلص عرق السوس", ko: "감초추출물" },
          source_doc_id: "SRC-KO-6-1",
          page_or_slide_ref: "Slides 6-7",
          verified_summary_en: "A botanical cosmetic summary.",
          verified_summary_ar: "ملخص تجميلي نباتي.",
          research_ids: ["RES-BOT-001"],
          conflict_or_limitation: "Evidence limitation.",
          ebm_classification: "moderately_supported",
          is_rag_eligible: true,
        },
      ],
      safety_and_red_flags: [
        { safety_id: "SAFE-BOT-001", target: "Botanicals", severity_level: "caution", action_ar: "اختبار رقعة", action_en: "Patch test" },
      ],
      quarantined_and_myth_debunk: [
        { claim_code: "EV-BOT-Q1", original_claim: "Folk cure", scientific_refutation_ar: "غير مثبت", scientific_refutation_en: "Unsupported" },
      ],
    };

    const diagnostics = {
      patch_metadata: {
        patch_id: "DSC-KB-PATCH-V1.2.0-DIAGNOSTICS",
        excluded_duplicates: ["duplicate.pdf"],
      },
      source_documents: [
        { source_doc_id: "SRC-KO-7-1", file_name: "devices.pdf", language: "ko", copyright_license: "proprietary_internal_only" },
      ],
      scientific_research: [
        { research_id: "RES-DEV-001", title: "Device validation", study_design: "validation_study" },
      ],
      diagnostic_devices_verified: [
        {
          claim_code: "EV-DEV-01",
          names: { en: "Sebumeter", ar: "جهاز قياس الزهم", ko: "피지측정기" },
          source_doc_ids: ["SRC-KO-7-1"],
          source_doc_id: "SRC-KO-7-1",
          page_or_slide_ref: "Slides 30-33",
          verified_summary_en: "A device summary.",
          verified_summary_ar: "ملخص جهاز.",
          research_ids: ["RES-DEV-001"],
          conflict_or_limitation: "Protocol requires verification.",
          ebm_classification: "strongly_supported",
          is_rag_eligible: true,
        },
      ],
      safety_and_red_flags: [
        { safety_id: "SAFE-DEV-001", target: "Analyzers", severity_level: "caution", action_ar: "غير تشخيصي", action_en: "Non-diagnostic" },
      ],
      quarantined_and_myth_debunk: [
        { claim_code: "EV-DEV-Q1", original_claim: "Incorrect 10x measurement", scientific_refutation_ar: "خطأ", scientific_refutation_en: "10x error" },
      ],
    };

    const result = normalizeKnowledgeBatchFiles([
      file("base.json", base),
      file("botanicals.json", botanicals),
      file("diagnostics.json", diagnostics),
    ]);

    expect(result.batch_ids).toEqual([
      "DSC-KB-V1.0.0",
      "DSC-KB-PATCH-V1.1.0-BOTANICALS",
      "DSC-KB-PATCH-V1.2.0-DIAGNOSTICS",
    ]);
    expect(result.sources).toHaveLength(7);
    expect(result.claims).toHaveLength(5);
    expect(result.safety_controls).toHaveLength(3);
    expect(result.quarantined).toHaveLength(3);
    expect(result.reference_tables).toHaveLength(3);
    expect(result.warnings[0]).toContain("duplicate.pdf");

    for (const source of result.sources) {
      expect(source.verification_status).toBe("requires_access");
      expect(source.identity_verification_status).toBe("requires_access");
    }
    for (const claim of result.claims) {
      expect(claim.evidence_tier).toBe("L6");
      expect(claim.requires_primary_verification).toBe(true);
      expect(claim).not.toHaveProperty("status");
      expect(claim).not.toHaveProperty("quoted_evidence");
      expect(claim).not.toHaveProperty("locator_verification_status");
      expect(claim).not.toHaveProperty("evidence_status");
    }
    expect(result.claims.find((item) => item.claim_id === "EV-LIFE-001")?.scope_detail)
      .toBe("referral_only");
    expect(result.quarantined.every((item) => item.is_rag_eligible === false)).toBe(true);
    expect(result.governance.patient_facing_release).toBe(false);
  });

  it("rejects malformed or excessive JSON uploads", () => {
    expect(() => normalizeKnowledgeBatchFiles([])).toThrow();
    expect(() => normalizeKnowledgeBatchFiles([{ file_name: "bad.json", content: "{" }])).toThrow();
    expect(() => normalizeKnowledgeBatchFiles([{ file_name: "bad.txt", content: "{}" }])).toThrow();
    expect(() => normalizeKnowledgeBatchFiles([
      { file_name: "1.json", content: "{}" },
      { file_name: "2.json", content: "{}" },
      { file_name: "3.json", content: "{}" },
      { file_name: "4.json", content: "{}" },
    ])).toThrow();
  });
});


describe("knowledge batch import security boundary", () => {
  const importer = read("../../../base44/functions/importKnowledgeBatch/entry.ts");
  const patientRoute = read("../../../base44/functions/runClinicProblemSolver/entry.ts");
  const adminPage = read("../../../src/pages/KnowledgeBatchImport.jsx");

  it("checks authenticated admin access before parsing or writing batch content", () => {
    const adminGate = importer.indexOf('user?.role !== "admin"');
    const parseBatch = importer.indexOf("normalizeKnowledgeBatchFiles(files.map");
    const createRecords = importer.indexOf("createMissing(service.entities");
    expect(adminGate).toBeGreaterThan(-1);
    expect(parseBatch).toBeGreaterThan(adminGate);
    expect(createRecords).toBeGreaterThan(parseBatch);
  });

  it("does not auto-approve claims or set reviewer evidence fields during import", () => {
    expect(importer).not.toContain('status: "approved"');
    expect(importer).not.toContain("quoted_evidence:");
    expect(importer).not.toContain("locator_verification_status:");
    expect(importer).not.toContain("evidence_status:");
    expect(importer).toContain("reviewer_decisions_created: false");
    expect(importer).toContain("patient_facing_release: false");
  });

  it("keeps quarantined and safety-control entities outside patient retrieval", () => {
    expect(patientRoute).toContain('base44.functions.invoke("getGovernedKnowledge"');
    expect(patientRoute).not.toContain("KnowledgeQuarantine");
    expect(patientRoute).not.toContain("KnowledgeSafetyControl");
    expect(patientRoute).not.toContain("KnowledgeReferenceTable");
  });

  it("shows the import screen only to administrators and invokes the protected backend function", () => {
    expect(adminPage).toContain('user?.role === "admin"');
    expect(adminPage).toContain('functions.invoke("importKnowledgeBatch"');
    expect(adminPage).toContain("No claim was approved");
  });
});
