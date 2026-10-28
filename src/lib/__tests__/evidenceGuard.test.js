import { describe, it, expect, afterEach } from "vitest";
import {
  safetyControlsEnabled,
  isMedicalConditionEntry,
  partitionClinicalEntries,
  stripPrescriptionSteps,
  prescriptionRemovalAlerts,
  referralAlerts,
  SAFETY_CONTROLS_KEY,
} from "../evidenceGuard";

const routine = () => ({
  morning: [
    { step_name: "Cleanse", active_ingredient: "Glycerin" },
    { step_name: "Treat", active_ingredient: "Niacinamide" },
  ],
  night: [
    { step_name: "Treat", active_ingredient: "Hydroquinone" },
    { step_name: "Repair", active_ingredient: "Tretinoin, Niacinamide" },
    { step_name: "Moisturise", active_ingredient: "Ceramide" },
  ],
});

afterEach(() => {
  delete globalThis.window;
});

describe("feature flag", () => {
  it("defaults to on when storage is unavailable", () => {
    expect(safetyControlsEnabled()).toBe(true);
  });

  it("is reversible by setting the documented key to off", () => {
    globalThis.window = { localStorage: { getItem: () => "off" } };
    expect(safetyControlsEnabled()).toBe(false);
  });

  it("keeps the documented key name stable", () => {
    expect(SAFETY_CONTROLS_KEY).toBe("zabella_safety_controls");
  });
});

describe("medical condition classification", () => {
  it("treats disease-named records as medical", () => {
    [
      "Psoriasis",
      "Seborrheic Dermatitis",
      "Atopic Dermatitis (Atopic Eczema)",
      "Contact Dermatitis",
      "Pityriasis Versicolor (Tinea Versicolor)",
      "Rosacea & Persistent Redness",
      "Keratosis Pilaris",
      "Leprosy (Hansen's Disease)",
    ].forEach((name) => expect(isMedicalConditionEntry({ skin_concern: name })).toBe(true));
  });

  it("keeps cosmetic concerns eligible", () => {
    [
      "Acne & Blemish Prone Skin",
      "Hyperpigmentation",
      "Barrier Damage (Dryness)",
      "Enlarged Pores",
      "Dullness",
      "K-Beauty Night Routine - 6: Serum / Ampoule",
    ].forEach((name) => expect(isMedicalConditionEntry({ skin_concern: name })).toBe(false));
  });

  it("recognises Arabic condition names", () => {
    expect(isMedicalConditionEntry({ skin_concern: "الصدفية" })).toBe(true);
    expect(isMedicalConditionEntry({ skin_concern: "الكلف" })).toBe(false);
  });

  it("splits records without dropping any", () => {
    const entries = [
      { skin_concern: "Acne & Blemish Prone Skin" },
      { skin_concern: "Psoriasis" },
      { skin_concern: "Seborrheic Dermatitis" },
    ];
    const { routineEligible, referralOnly } = partitionClinicalEntries(entries);
    expect(routineEligible).toHaveLength(1);
    expect(referralOnly).toHaveLength(2);
    expect(routineEligible.length + referralOnly.length).toBe(entries.length);
  });
});

describe("prescription hard block", () => {
  it("drops medicine-only steps and strips medicines from mixed steps", () => {
    const original = routine();
    const { routine: cleaned, removed } = stripPrescriptionSteps(original);

    expect(cleaned.night.map((s) => s.step_name)).toEqual(["Repair", "Moisturise"]);
    expect(cleaned.night[0].active_ingredient).toBe("Niacinamide");
    expect(removed).toEqual(["Hydroquinone", "Tretinoin"]);
    expect(cleaned.morning).toHaveLength(2);
  });

  it("never mutates the stored routine", () => {
    const original = routine();
    stripPrescriptionSteps(original);
    expect(original.night[0].active_ingredient).toBe("Hydroquinone");
    expect(original.night[1].active_ingredient).toBe("Tretinoin, Niacinamide");
  });

  it("catches Arabic prescription names", () => {
    const { removed } = stripPrescriptionSteps({
      morning: [],
      night: [{ step_name: "Treat", active_ingredient: "هيدروكينون" }],
    });
    expect(removed).toHaveLength(1);
  });

  it("produces a high-severity alert only when something was removed", () => {
    expect(prescriptionRemovalAlerts([], "en")).toHaveLength(0);
    const [alert] = prescriptionRemovalAlerts(["Tretinoin"], "en");
    expect(alert.severity).toBe("high");
    expect(alert.symptom).toContain("Tretinoin");
  });
});

describe("referral notices", () => {
  it("creates one critical alert per medical condition", () => {
    const alerts = referralAlerts([{ skin_concern: "Psoriasis" }, { skin_concern: "Rosacea" }], "en");
    expect(alerts).toHaveLength(2);
    expect(alerts.every((a) => a.severity === "critical")).toBe(true);
    expect(alerts[0].symptom).toContain("Psoriasis");
  });

  it("writes the notice in the interface language", () => {
    const [en] = referralAlerts([{ skin_concern: "Psoriasis" }], "en");
    const [ar] = referralAlerts([{ skin_concern: "الصدفية" }], "ar");
    expect(en.advice).not.toBe(ar.advice);
    expect(ar.symptom).toContain("الصدفية");
  });
});