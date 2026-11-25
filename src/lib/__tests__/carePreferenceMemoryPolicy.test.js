import { describe, expect, it } from "vitest";
import {
  DEFAULT_CARE_PREFERENCES,
  carePreferenceOwnerFilter,
  isCarePreferenceMemoryOperational,
  isEligibleCareProfile,
  normalizeCarePreferencePatch,
  normalizeEntityRows,
  publicCarePreferenceMemory,
  selectSingleCareMemoryRecord,
} from "../../../base44/functions/_shared/carePreferenceMemoryPolicy.ts";

describe("care preference memory policy", () => {
  it("remains unavailable until every privacy and release gate is approved", () => {
    expect(isCarePreferenceMemoryOperational()).toBe(false);
  });

  it("accepts only the application's existing adult age ranges", () => {
    for (const age_range of ["18-24", "25-30", "31-40", "41-50", "50+"]) {
      expect(isEligibleCareProfile({ age_range })).toBe(true);
    }
    expect(isEligibleCareProfile(null)).toBe(false);
    expect(isEligibleCareProfile({})).toBe(false);
    expect(isEligibleCareProfile({ age_range: "under-18" })).toBe(false);
  });

  it("accepts only bounded communication preferences", () => {
    expect(normalizeCarePreferencePatch({
      preferred_language: "ar",
      answer_style: "concise",
      routine_format: "table",
    })).toEqual({
      ok: true,
      patch: {
        preferred_language: "ar",
        answer_style: "concise",
        routine_format: "table",
      },
    });
  });

  it("rejects clinical, free-text, unknown, and invalid preference fields", () => {
    expect(normalizeCarePreferencePatch({ allergies: ["fragrance"] }).ok).toBe(false);
    expect(normalizeCarePreferencePatch({ medical_history: "..." }).ok).toBe(false);
    expect(normalizeCarePreferencePatch({ notes: "remember my skin issue" }).ok).toBe(false);
    expect(normalizeCarePreferencePatch({ preferred_language: "fr" }).ok).toBe(false);
    expect(normalizeCarePreferencePatch(["ar"]).ok).toBe(false);
  });

  it("derives the owner filter only from the authenticated user object", () => {
    expect(carePreferenceOwnerFilter({ id: "account-A" })).toEqual({
      owner_user_id: "account-A",
    });
    expect(carePreferenceOwnerFilter({ id: "account-B" })).toEqual({
      owner_user_id: "account-B",
    });
    expect(carePreferenceOwnerFilter(null)).toBeNull();
    expect(carePreferenceOwnerFilter({ id: "" })).toBeNull();
  });

  it("normalizes array and paginated entity result shapes", () => {
    expect(normalizeEntityRows([{ id: "one" }])).toEqual([{ id: "one" }]);
    expect(normalizeEntityRows({ items: [{ id: "two" }] })).toEqual([{ id: "two" }]);
    expect(normalizeEntityRows({ items: "invalid" })).toEqual([]);
    expect(normalizeEntityRows(null)).toEqual([]);
  });

  it("fails closed when duplicate owner records are returned", () => {
    expect(selectSingleCareMemoryRecord([{ id: "one" }, { id: "two" }])).toEqual({
      ok: false,
      reason: "duplicate_owner_records",
    });
  });

  it("returns no active preferences without an active consent record", () => {
    expect(publicCarePreferenceMemory(null)).toEqual({
      consent_status: "not_consented",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    });
    expect(publicCarePreferenceMemory({
      consent_status: "withdrawn",
      preferred_language: "ar",
      answer_style: "detailed",
      routine_format: "table",
    })).toEqual({
      consent_status: "withdrawn",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    });
  });

  it("does not expose preferences when the stored consent version is outdated", () => {
    expect(publicCarePreferenceMemory({
      consent_status: "active",
      consent_version: "old-version",
      preferred_language: "ar",
      answer_style: "detailed",
      routine_format: "table",
    })).toEqual({
      consent_status: "reconsent_required",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    });
  });

  it("falls back to defaults when stored preference values are malformed", () => {
    expect(publicCarePreferenceMemory({
      consent_status: "active",
      consent_version: "v1-draft-2026-11-25",
      preferred_language: "not-a-supported-language",
      answer_style: "medical-advice",
      routine_format: { arbitrary: "object" },
      unexpected_field: "must not be serialized",
    })).toEqual({
      consent_status: "active",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    });
  });

  it("returns only the approved preference allowlist for active consent", () => {
    const result = publicCarePreferenceMemory({
      owner_user_id: "private-owner-id",
      consent_status: "active",
      consent_version: "v1-draft-2026-11-25",
      consented_at: "2026-11-25T00:00:00.000Z",
      medical_history: ["must never leave storage"],
      preferred_language: "en",
      answer_style: "detailed",
      routine_format: "list",
    });

    expect(result).toEqual({
      consent_status: "active",
      preferences: {
        preferred_language: "en",
        answer_style: "detailed",
        routine_format: "list",
      },
    });
    expect(JSON.stringify(result)).not.toContain("private-owner-id");
    expect(JSON.stringify(result)).not.toContain("medical_history");
  });
});
