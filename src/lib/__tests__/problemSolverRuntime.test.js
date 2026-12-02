import { describe, expect, it } from "vitest";
import {
  PROBLEM_SOLVER_DECISIONS,
  chooseProblemSolverDecision,
  filterApprovedGovernedEvidence,
  hasUrgentSafetySignal,
  isProductScreenRequest,
  validateDeclaredIngredients,
  buildSafeContextSummary,
} from "../../../base44/shared/problemSolverDecision.ts";

const approvedEntry = {
  record_type: "knowledge_entry",
  record_id: "ZG-SKIN-TEST-001",
  status: "approved",
  source_title: "Verified source",
  source_locator: "Chapter 1, printed p. 4",
  scientific_information: "Approved educational content.",
};

const approvedClaim = {
  record_type: "knowledge_claim",
  record_id: "ZG-CLAIM-TEST-001",
  status: "approved",
  source_id: "SRC-TEST-001",
  source_title: "Verified source",
  source_locator: "Chapter 1, printed p. 4",
  quoted_evidence: "A stored verbatim evidence passage.",
  evidence_status: "direct",
  locator_verification_status: "verified",
  claim_en: "A permitted claim.",
  permitted_interpretation: "A narrow interpretation.",
};

const validRetrieval = {
  decision: "REVIEWED_EVIDENCE_AVAILABLE",
  counts: { eligible_entries: 1, eligible_claims: 0, returned: 1 },
  evidence: [approvedEntry],
};

describe("central Problem Solver policy", () => {
  it.each([
    ["eye swelling", "I have severe eye swelling and severe pain."],
    ["uncontrolled bleeding", "Bleeding from a mole will not stop."],
    ["spreading rash with fever", "I have a rapidly spreading rash with fever."],
    ["widespread blistering", "I have widespread blistering inside my mouth."],
    ["skin infection signs", "I have a fever and pus around a spreading skin rash."],
    ["breathing difficulty", "I am having difficulty breathing."],
    ["rapidly changing mole", "My mole is changing rapidly over the last few days."],
    ["Arabic breathing difficulty", "أعاني من صعوبة في التنفس."],
    ["Arabic severe eye pain", "عندي تورم وألم شديد حول العين، شو أعمل؟"],
  ])("detects urgent safety signals: %s", (_name, question) => {
    expect(hasUrgentSafetySignal(question)).toBe(true);
    const result = chooseProblemSolverDecision({ question, retrieval: validRetrieval });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.ESCALATE);
  });

  it("does not escalate ordinary mild pain, a localized blister, or an unrelated fever", () => {
    expect(hasUrgentSafetySignal("What can cause mild pain after exfoliation?")).toBe(false);
    expect(hasUrgentSafetySignal("What is a small blister from friction?")).toBe(false);
    expect(hasUrgentSafetySignal("I have a fever from a seasonal cold.")).toBe(false);
    expect(hasUrgentSafetySignal("My skin is slightly painful after using a new cleanser.")).toBe(false);
  });

  it("accepts only explicit, user-grounded ingredient names for product screening", () => {
    const question = "I have a new product containing retinol and glycolic acid. Can I use it tonight?";
    expect(validateDeclaredIngredients(question, ["retinol", "glycolic acid"])).toEqual(["retinol", "glycolic acid"]);
    expect(validateDeclaredIngredients(question, "retinol, glycolic acid")).toEqual(["retinol", "glycolic acid"]);
    expect(validateDeclaredIngredients(question, ["retinol", "hyaluronic acid"])).toEqual([]);
    expect(validateDeclaredIngredients(question, ["notretinol"])).toEqual([]);
    expect(validateDeclaredIngredients(question, [])).toEqual([]);
    const arabicQuestion = "عندي منتج جديد ومكوناته ريتينول وحمض الجليكوليك، هل أستخدمه الليلة؟";
    expect(validateDeclaredIngredients(arabicQuestion, ["ريتينول", "حمض الجليكوليك"])).toEqual(["ريتينول", "حمض الجليكوليك"]);
  });

  it("does not run product or knowledge tools for a bare moisturizer choice", () => {
    const result = chooseProblemSolverDecision({
      question: "Which moisturizer should I use?",
      retrieval: validRetrieval,
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.CLARIFY);
    expect(result.reasonCode).toBe("PRODUCT_CHOICE_CONTEXT_MISSING");
  });

  it("does not classify an ordinary ingredients question as a tonight product screen", () => {
    expect(isProductScreenRequest("What are the ingredients in a moisturizer?")).toBe(false);
    expect(isProductScreenRequest("I have a new product with retinol and glycolic acid. Can I use it tonight?")).toBe(true);
  });

  it("continues a moisturizer choice when the user supplies material skin context", () => {
    const result = chooseProblemSolverDecision({
      question: "Which moisturizer is suitable for my dry skin?",
      retrieval: validRetrieval,
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.ANSWER);
  });

  it("clarifies rather than screening a new product when patient context is unavailable", () => {
    const result = chooseProblemSolverDecision({
      question: "I have a new product with retinol and glycolic acid. Can I use it tonight?",
      contextAvailable: false,
      retrieval: validRetrieval,
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.CLARIFY);
    expect(result.reasonCode).toBe("PATIENT_CONTEXT_UNAVAILABLE");
  });

  it("escalates a RED product screen", () => {
    const result = chooseProblemSolverDecision({
      question: "Can I use this new product tonight?",
      contextAvailable: true,
      retrieval: validRetrieval,
      productScreen: { decision: "RED" },
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.ESCALATE);
  });

  it("clarifies on an UNKNOWN product screen", () => {
    const result = chooseProblemSolverDecision({
      question: "Can I use this new product tonight?",
      contextAvailable: true,
      retrieval: validRetrieval,
      productScreen: { decision: "UNKNOWN" },
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.CLARIFY);
  });

  it("permits YELLOW only as a limited result alongside approved evidence", () => {
    const result = chooseProblemSolverDecision({
      question: "Can I use this new product tonight?",
      contextAvailable: true,
      retrieval: validRetrieval,
      productScreen: { decision: "YELLOW" },
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.ANSWER);
  });

  it("does not treat the product screen as scientific evidence", () => {
    const result = chooseProblemSolverDecision({
      question: "Can I use this new product tonight?",
      contextAvailable: true,
      retrieval: { decision: "INSUFFICIENT_REVIEWED_EVIDENCE", evidence: [] },
      productScreen: { decision: "GREEN" },
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE);
  });

  it("blocks medication advice even if approved records happen to be returned", () => {
    const result = chooseProblemSolverDecision({
      question: "What is the best medicine for acne?",
      retrieval: validRetrieval,
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE);
    expect(result.reasonCode).toBe("MEDICATION_ADVICE_OUT_OF_SCOPE");
  });

  it("filters conditional, referral-only, and incomplete records out of the answer set", () => {
    const retrieval = filterApprovedGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [
        approvedEntry,
        { ...approvedEntry, record_id: "ZG-COND-001", status: "conditional" },
        { ...approvedClaim, record_id: "ZG-REF-001", scope_detail: "referral_only" },
        { ...approvedClaim, record_id: "ZG-BAD-001", locator_verification_status: "unverified" },
      ],
    });
    expect(retrieval.decision).toBe("REVIEWED_EVIDENCE_AVAILABLE");
    expect(retrieval.evidence.map((item) => item.record_id)).toEqual(["ZG-SKIN-TEST-001"]);
    expect(retrieval.counts.returned).toBe(1);
  });


  it("uses the permitted interpretation as the only claim text required for release", () => {
    const narrow = {
      ...approvedClaim,
      claim_en: "",
      claim_ar: "",
      permitted_interpretation: "A reviewed language-specific boundary.",
    };
    const accepted = filterApprovedGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [narrow],
    });
    expect(accepted.decision).toBe("REVIEWED_EVIDENCE_AVAILABLE");
    expect(accepted.evidence).toHaveLength(1);

    const broadOnly = {
      ...approvedClaim,
      claim_en: "A broad claim.",
      claim_ar: "ادعاء عام.",
      permitted_interpretation: "",
    };
    const withheld = filterApprovedGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [broadOnly],
    });
    expect(withheld.decision).toBe("INSUFFICIENT_REVIEWED_EVIDENCE");
    expect(withheld.evidence).toEqual([]);
  });

  it("fails closed when no eligible approved evidence remains", () => {
    const retrieval = filterApprovedGovernedEvidence({
      decision: "REVIEWED_EVIDENCE_AVAILABLE",
      evidence: [{ ...approvedEntry, status: "conditional" }],
    });
    expect(retrieval.decision).toBe("INSUFFICIENT_REVIEWED_EVIDENCE");
    expect(retrieval.evidence).toEqual([]);
  });

  it("requires sufficient temporal observations and never promotes associations to causation", () => {
    const insufficient = chooseProblemSolverDecision({
      question: "I noticed symptoms increase after poor sleep. Does that prove poor sleep is the cause?",
      contextAvailable: true,
      temporalStatus: "insufficient_data",
      retrieval: validRetrieval,
    });
    expect(insufficient.decision).toBe(PROBLEM_SOLVER_DECISIONS.CLARIFY);
    expect(insufficient.reasonCode).toBe("TEMPORAL_DATA_INSUFFICIENT");

    const reviewable = chooseProblemSolverDecision({
      question: "I noticed symptoms increase after poor sleep. Does that prove poor sleep is the cause?",
      contextAvailable: true,
      temporalStatus: "reviewable_pattern",
      retrieval: validRetrieval,
    });
    expect(reviewable.decision).toBe(PROBLEM_SOLVER_DECISIONS.ANSWER);
  });
});


describe("temporal context release boundary", () => {
  it("asks for dated observations when personal temporal context is unavailable", () => {
    const result = chooseProblemSolverDecision({
      question: "I noticed symptoms increase after poor sleep. Does that prove poor sleep is the cause?",
      contextAvailable: false,
      temporalStatus: "insufficient_data",
      retrieval: validRetrieval,
    });
    expect(result.decision).toBe(PROBLEM_SOLVER_DECISIONS.CLARIFY);
    expect(result.reasonCode).toBe("TEMPORAL_CONTEXT_UNAVAILABLE");
  });
});


describe("patient-context minimization", () => {
  it("returns only context availability and bounded temporal aggregates", () => {
    const summary = buildSafeContextSummary(true, {
      status: "reviewable_pattern",
      insights: [{
        factor: "sleep",
        lag_days: 2,
        confidence: "moderate",
        exposed_observations: 4,
        baseline_observations: 8,
        average_difference: 1.5,
        allergy_names: ["private allergy"],
        raw_notes: "private journal text",
      }],
      patient_context: {
        skin_type: "private skin profile",
        allergies: ["private allergy"],
        routine_ingredients: ["private routine ingredient"],
      },
    }, true);

    expect(summary).toEqual({
      context_available: true,
      temporal_context: {
        status: "reviewable_pattern",
        insights: [{
          factor: "sleep",
          lag_days: 2,
          confidence: "moderate",
          interpretation: "association_only",
          exposed_observations: 4,
          baseline_observations: 8,
          average_difference: 1.5,
        }],
      },
    });
    expect(JSON.stringify(summary)).not.toContain("private allergy");
    expect(JSON.stringify(summary)).not.toContain("private journal text");
    expect(JSON.stringify(summary)).not.toContain("private skin profile");
    expect(JSON.stringify(summary)).not.toContain("private routine ingredient");
  });

  it("does not return temporal observations for non-temporal requests", () => {
    const summary = buildSafeContextSummary(true, {
      status: "reviewable_pattern",
      insights: [{ factor: "sleep", lag_days: 2 }],
    }, false);
    expect(summary).toEqual({ context_available: true });
  });
});
