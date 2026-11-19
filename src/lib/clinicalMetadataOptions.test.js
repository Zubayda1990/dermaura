import { describe, expect, it } from "vitest";
import { buildClinicalMetadataOptions } from "../../base44/functions/getClinicalEvidence/options.ts";

describe("legacy clinical metadata options", () => {
  it("returns only selector labels, never recommendation fields", () => {
    const options = buildClinicalMetadataOptions([
      {
        skin_concern: "Dryness",
        climate_type: "Dry",
        symptoms: "Flaking",
        cosmetic_active_ingredient: "Unreviewed active",
        korean_herbal_extract: "Unreviewed herb",
        lifestyle_recommendation: "Unreviewed recommendation",
      },
    ]);

    expect(options).toEqual({
      concerns: ["Dryness"],
      climates: ["Dry"],
      symptoms: ["Flaking"],
    });
    expect(options).not.toHaveProperty("cosmetic_active_ingredient");
    expect(options).not.toHaveProperty("korean_herbal_extract");
    expect(options).not.toHaveProperty("lifestyle_recommendation");
  });

  it("removes empty labels and deduplicates case-insensitively", () => {
    expect(buildClinicalMetadataOptions([
      { skin_concern: "Dryness", climate_type: "Dry", symptoms: "Flaking" },
      { skin_concern: " dryness ", climate_type: "dry", symptoms: "FLAKING" },
      { skin_concern: "", climate_type: "  ", symptoms: null },
    ])).toEqual({
      concerns: ["Dryness"],
      climates: ["Dry"],
      symptoms: ["Flaking"],
    });
  });

  it("returns empty selector lists when there are no legacy records", () => {
    expect(buildClinicalMetadataOptions([])).toEqual({
      concerns: [],
      climates: [],
      symptoms: [],
    });
    expect(buildClinicalMetadataOptions(null)).toEqual({
      concerns: [],
      climates: [],
      symptoms: [],
    });
  });
});
