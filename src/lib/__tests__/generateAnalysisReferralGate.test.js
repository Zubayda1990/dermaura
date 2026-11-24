import { beforeEach, describe, expect, it, vi } from "vitest";

const { invokeFunction, invokeLLM, clinicalRows } = vi.hoisted(() => ({
  invokeFunction: vi.fn(),
  invokeLLM: vi.fn(),
  clinicalRows: [],
}));

vi.mock("@/api/base44Client", () => ({
  base44: {
    functions: { invoke: invokeFunction },
    integrations: { Core: { InvokeLLM: invokeLLM } },
  },
}));

vi.mock("@/lib/clinicalMatcher", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    matchClinicalEntries: (_concerns, _climate, entries) => entries,
  };
});

import { generateAnalysis } from "@/lib/generateAnalysis";

const profileData = {
  age_range: "not specified",
  gender: "not specified",
  skin_type: "combination",
  concerns: ["acne"],
  allergies: [],
  medical_history: [],
  medications: "",
  symptoms: [],
};

const modelResponse = {
  overall_score: 60,
  skin_age: 30,
  confidence_score: 55,
  scores: {
    hydration: 60,
    elasticity: 60,
    clarity: 60,
    texture: 60,
    radiance: 60,
  },
  barrier_health: 60,
  oil_level: 60,
  acne_severity: 40,
  pigmentation_score: 60,
  wrinkle_analysis: 60,
  sensitivity_score: 60,
  uv_risk: 30,
  detected_conditions: [],
  key_findings: "Mock evidence-backed summary.",
  safety_alerts: [],
  ingredients_to_use: [],
  ingredients_to_avoid: [],
  lifestyle_recommendations: [],
  weekly_plan: [],
  morning_routine: [],
  night_routine: [],
};

describe("generateAnalysis cosmetic evidence gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clinicalRows.splice(0, clinicalRows.length);

    invokeFunction.mockImplementation(async (name) => {
      if (name === "getClinicalEvidence") return { entries: [...clinicalRows] };
      if (name === "getReviewedKnowledge") return { entries: [] };
      throw new Error(`Unexpected backend function: ${name}`);
    });
    invokeLLM.mockResolvedValue(modelResponse);
  });

  it("stops before retrieving further context or invoking the LLM when nothing matches", async () => {
    await expect(generateAnalysis({ profileData }))
      .rejects.toMatchObject({ kind: "insufficient_evidence" });

    expect(invokeFunction.mock.calls.map(([name]) => name)).toEqual([
      "getClinicalEvidence",
    ]);
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("stops before the LLM when every matching record is referral-only", async () => {
    clinicalRows.push({
      skin_concern: "Eczema",
      climate_type: "moderate",
      cosmetic_active_ingredient: "Clobetasol 0.05%",
      korean_herbal_extract: "",
      lifestyle_recommendation: "",
      contraindications: "",
    });

    await expect(generateAnalysis({
      profileData: { ...profileData, concerns: ["eczema"] },
    })).rejects.toMatchObject({ kind: "referral_only" });

    expect(invokeFunction.mock.calls.map(([name]) => name)).toEqual([
      "getClinicalEvidence",
    ]);
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("keeps referral-only records out of cosmetic context when eligible cosmetic evidence is also present", async () => {
    clinicalRows.push(
      {
        skin_concern: "Acne",
        climate_type: "moderate",
        cosmetic_active_ingredient: "Niacinamide 5%",
        korean_herbal_extract: "Green tea",
        lifestyle_recommendation: "Avoid harsh scrubbing",
        contraindications: "",
      },
      {
        skin_concern: "Eczema",
        climate_type: "moderate",
        cosmetic_active_ingredient: "Clobetasol 0.05%",
        korean_herbal_extract: "",
        lifestyle_recommendation: "Referral-only record",
        contraindications: "",
      }
    );

    const result = await generateAnalysis({
      profileData: { ...profileData, concerns: ["acne", "eczema"] },
    });

    expect(invokeFunction.mock.calls.map(([name]) => name)).toEqual([
      "getClinicalEvidence",
      "getReviewedKnowledge",
    ]);
    expect(invokeLLM).toHaveBeenCalledTimes(1);

    const prompt = invokeLLM.mock.calls[0][0].prompt;
    expect(prompt).toContain("[Acne | moderate] Active: Niacinamide 5%");
    expect(prompt).not.toContain("[Eczema | moderate] Active: Clobetasol 0.05%");
    expect(prompt).toContain("REFERRAL-ONLY CONDITIONS");
    expect(prompt).toContain("Eczema");
    expect(result.safetyAlerts.some((alert) => alert.symptom.includes("Eczema"))).toBe(true);
  });
});
