export const CARE_PREFERENCE_MEMORY_ENABLED = false;

export const CARE_PREFERENCE_MEMORY_PRIVACY_GATES = Object.freeze({
  consent_copy_approved: false,
  retention_policy_approved: false,
  data_transfer_review_approved: false,
});

export const CARE_PREFERENCE_MEMORY_CONSENT_VERSION = "v1-draft-2026-11-25";

export const DEFAULT_CARE_PREFERENCES = Object.freeze({
  preferred_language: "auto",
  answer_style: "balanced",
  routine_format: "steps",
});

const ALLOWED_VALUES: Record<string, readonly string[]> = Object.freeze({
  preferred_language: ["auto", "ar", "en"],
  answer_style: ["concise", "balanced", "detailed"],
  routine_format: ["steps", "list", "table"],
});

const ELIGIBLE_AGE_RANGES = new Set(["18-24", "25-30", "31-40", "41-50", "50+"]);

export function isCarePreferenceMemoryOperational() {
  return CARE_PREFERENCE_MEMORY_ENABLED &&
    Object.values(CARE_PREFERENCE_MEMORY_PRIVACY_GATES).every(Boolean);
}

export function isEligibleCareProfile(profile: any): boolean {
  return Boolean(profile && ELIGIBLE_AGE_RANGES.has(profile.age_range));
}

export function normalizeCarePreferencePatch(input: unknown): { ok: true; patch: Record<string, string> } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Preferences must be an object." };
  }

  const source = input as Record<string, unknown>;
  const keys = Object.keys(source);
  const unsupported = keys.filter((key) => !Object.hasOwn(ALLOWED_VALUES, key));
  if (unsupported.length) {
    return { ok: false, error: "Unsupported preference field." };
  }

  const patch: Record<string, string> = {};
  for (const key of keys) {
    const value = source[key];
    const allowedValues = ALLOWED_VALUES[key];
    if (!allowedValues || typeof value !== "string" || !allowedValues.includes(value)) {
      return { ok: false, error: `Invalid value for ${key}.` };
    }
    patch[key] = value;
  }

  return { ok: true, patch };
}

export function carePreferenceOwnerFilter(authenticatedUser: any): { owner_user_id: string } | null {
  const ownerId = typeof authenticatedUser?.id === "string" ? authenticatedUser.id.trim() : "";
  return ownerId ? { owner_user_id: ownerId } : null;
}

export function selectSingleCareMemoryRecord(records: unknown): { ok: true; record: any | null } | { ok: false; reason: string } {
  if (!Array.isArray(records)) {
    return { ok: false, reason: "invalid_record_result" };
  }
  if (records.length > 1) {
    return { ok: false, reason: "duplicate_owner_records" };
  }
  return { ok: true, record: records[0] || null };
}

export function publicCarePreferenceMemory(record: Record<string, any> | null | undefined): { consent_status: string; preferences: Record<string, string> } {
  if (!record) {
    return {
      consent_status: "not_consented",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    };
  }

  if (record.consent_status !== "active") {
    return {
      consent_status: record.consent_status === "withdrawn" ? "withdrawn" : "not_consented",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    };
  }

  if (record.consent_version !== CARE_PREFERENCE_MEMORY_CONSENT_VERSION) {
    return {
      consent_status: "reconsent_required",
      preferences: { ...DEFAULT_CARE_PREFERENCES },
    };
  }

  const normalized = normalizeCarePreferencePatch({
    preferred_language: record.preferred_language,
    answer_style: record.answer_style,
    routine_format: record.routine_format,
  });

  return {
    consent_status: "active",
    preferences: normalized.ok
      ? { ...DEFAULT_CARE_PREFERENCES, ...normalized.patch }
      : { ...DEFAULT_CARE_PREFERENCES },
  };
}

export function normalizeEntityRows(result: unknown): any[] {
  if (Array.isArray(result)) return result;
  const candidate = result as { items?: unknown } | null;
  if (Array.isArray(candidate?.items)) return candidate.items;
  return [];
}
