/**
 * Display-only resolver for the self-reported intake values the Results screen
 * prints.
 *
 * Nothing here is written back: intake answers are stored as onboarding keys
 * ("oily", "high_sun"), while the assessment condition, climate and symptoms are
 * full database labels. Each value is resolved for display and an empty value
 * stays empty so the screen can show its own "not provided" state instead of a
 * guess.
 */

import { displayLabel } from "@/lib/clinicalDisplayLabels";

// Intake keys that already have a translated label: t(`${prefix}.${value}`).
const LABEL_PREFIX = {
  age_range: "age",
  gender: "gender",
  skin_type: "skinType",
  concern: "concern",
  lifestyle: "lifestyle",
  medical: "medical",
  allergy: "allergies",
};

/** "high_sun" → "highSun", so stored ids reach their translated label key. */
function camelCase(value) {
  return String(value).replace(/_([a-z0-9])/g, (_, char) => char.toUpperCase());
}

/** One stored value in the interface language, or "" when it was not provided. */
export function reportLabel(t, kind, value, lang = "en") {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  const prefix = LABEL_PREFIX[kind];
  if (prefix) {
    // Stored ids are snake_case, label keys are camelCase — try both.
    for (const candidate of [raw, camelCase(raw)]) {
      const key = `${prefix}.${candidate}`;
      const translated = t(key);
      if (translated && translated !== key) return translated;
    }
  }
  // Condition, climate and symptom values are database labels, not intake keys.
  if (kind === "concern" || kind === "symptom" || kind === "climate") {
    return displayLabel(kind, raw, lang) || raw;
  }
  return raw;
}

/** A list of stored values, resolved, without blanks or exact repeats. */
export function reportList(t, kind, values, lang = "en") {
  const list = Array.isArray(values) ? values : values ? [values] : [];
  const seen = new Set();
  const out = [];
  list.forEach((value) => {
    const label = reportLabel(t, kind, value, lang);
    if (!label) return;
    const dedupeKey = label.toLowerCase();
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    out.push(label);
  });
  return out;
}