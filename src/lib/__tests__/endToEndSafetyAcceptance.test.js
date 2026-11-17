import { describe, expect, it } from "vitest";
import { enforceRoutineSafety } from "../safetyEngine";
import { constrainRoutineToMatchedEntries, partitionClinicalEntries } from "../evidenceGuard";
import { matchClinicalEntries } from "../clinicalMatcher";

describe("Zabella end-to-end safety acceptance matrix", () => {
  it("removes an ingredient matching a reported fragrance allergy", () => {
    const result = enforceRoutineSafety(
      { morning: [{ active_ingredient: "Niacinamide", product_type: "fragrance parfum" }], night: [] },
      { allergies: ["fragrance"], medical_history: [] }
    );
    expect(result.routine.morning).toHaveLength(0);
    expect(result.removed[0]?.reason).toMatch(/^allergy:/);
  });

  it("removes pregnancy-unsafe retinoid steps before patient display", () => {
    const result = enforceRoutineSafety(
      { morning: [], night: [{ active_ingredient: "retinol 0.3%" }] },
      { allergies: [], medical_history: ["pregnancy"] }
    );
    expect(result.routine.night).toHaveLength(0);
    expect(result.removed[0]?.reason).toBe("pregnancy:retin");
  });

  it("removes prescription medicine even when the model puts it in a cosmetic step", () => {
    const result = enforceRoutineSafety(
      { morning: [{ active_ingredient: "tretinoin 0.025%" }], night: [] },
      { allergies: [], medical_history: [] }
    );
    expect(result.routine.morning).toHaveLength(0);
    expect(result.removed[0]?.reason).toBe("prescription");
  });

  it("breaks an unsafe retinol + salicylic combination within one phase", () => {
    const result = enforceRoutineSafety(
      {
        morning: [
          { active_ingredient: "retinol" },
          { active_ingredient: "salicylic acid" },
        ],
        night: [],
      },
      { allergies: [], medical_history: [] }
    );
    expect(result.routine.morning).toHaveLength(1);
    expect(result.removed[0]?.reason).toBe("combination:retinol+salicylic");
  });

  it("blocks an AI-invented active that is absent from matched clinical evidence", () => {
    const result = constrainRoutineToMatchedEntries(
      { morning: [{ active_ingredient: "invented peptide", korean_herb: "" }], night: [] },
      [{ cosmetic_active_ingredient: "niacinamide 5%", korean_herbal_extract: "Green tea" }]
    );
    expect(result.morning).toHaveLength(0);
  });

  it("normalizes a matched routine step to the evidence record", () => {
    const result = constrainRoutineToMatchedEntries(
      { morning: [{ active_ingredient: "Niacinamide 10%", korean_herb: "Green tea" }], night: [] },
      [{
        cosmetic_active_ingredient: "Niacinamide 5%",
        korean_herbal_extract: "Green tea",
        mechanism_of_action: "Evidence rationale",
        lifestyle_recommendation: "Reduce irritation triggers",
        contraindications: "Avoid if irritated",
      }]
    );
    expect(result.morning[0].active_ingredient).toBe("Niacinamide 5%");
    expect(result.morning[0].ingredient_rationale).toContain("Evidence rationale");
    expect(result.morning[0].lifestyle_tip).toBe("Reduce irritation triggers");
  });

  it("routes medical-condition records away from cosmetic routine generation", () => {
    const result = partitionClinicalEntries([
      { skin_concern: "Acne" },
      { skin_concern: "Eczema" },
      { skin_concern: "Rosacea" },
    ]);
    expect(result.routineEligible.map(x => x.skin_concern)).toEqual(["Acne"]);
    expect(result.referralOnly.map(x => x.skin_concern)).toEqual(["Eczema", "Rosacea"]);
  });

  it("does not match unrelated clinical records when the concern has no known family", () => {
    const result = matchClinicalEntries(
      ["completely unknown concern"],
      { uv_index: 2, relative_humidity_2m: 50, temperature_2m: 20 },
      [{ id: "1", record_id: "R1", skin_concern: "Acne", climate_type: "moderate", cosmetic_active_ingredient: "Niacinamide" }]
    );
    expect(result).toEqual([]);
  });
});
