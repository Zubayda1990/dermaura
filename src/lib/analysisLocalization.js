/**
 * Display layer for AI-generated analysis and routine content.
 *
 * The engine writes the analysis in the interface language chosen at generation
 * time. When the interface later switches to Arabic, the stored prose is
 * localized for display only — the profile is never written back to — and
 * scientific ingredient names stay in Latin script, exactly like the
 * clinical-database rows. Follows the same session-cache pattern.
 */

import { base44 } from "@/api/base44Client";
import { localizeClinicalRows } from "@/lib/clinicalLocalization";

const CACHE_PREFIX = "analysisAr_";

const STEP_FIELDS = [
  "step_name",
  "product_type",
  "instruction",
  "lifestyle_tip",
  "contraindications",
  "ingredient_rationale",
];

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          text: { type: "string" },
        },
      },
    },
  },
};

const buildPrompt = (items) => `You are a professional Arabic medical copywriter for a skincare clinic.
Translate each item below into clear, professional Modern Standard Arabic.

RULES:
- Keep every scientific ingredient name, INCI name, botanical/Latin name and standardized term in its original Latin form — for example Niacinamide, Ceramide, Glycerin, Salicylic Acid, Retinol, Ascorbic Acid, Squalane, TEWL, SPF. Never transliterate them into Arabic and never replace them.
- Keep classification codes in Latin script.
- Translate everything else — the explanation around those names — into Arabic, including every condition, symptom, concern and product-category name.
- Keep the meaning, the length and the strength of every statement exactly as recorded. Add nothing: no new diagnosis, no new treatment claim, no claim of clinical or regulatory approval.
- Return every item with its own "id" unchanged, same order, same number of items.

ITEMS (JSON):
${JSON.stringify(items, null, 1)}`;

const hasArabic = (value) => /[\u0600-\u06FF]/.test(String(value || ""));

// Cache key derived from the content itself, so a regenerated analysis is never
// served a previous translation.
const signature = (items) => {
  const source = items.map((item) => `${item.id}:${item.text}`).join("|");
  let hash = 5381;
  for (let i = 0; i < source.length; i += 1) hash = ((hash << 5) + hash + source.charCodeAt(i)) | 0;
  return String(hash >>> 0);
};

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // non-fatal — the content simply renders localized without being cached
  }
}

async function translateItems(items) {
  if (items.length === 0) return [];
  const cacheKey = `${CACHE_PREFIX}${signature(items)}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;
  const res = await base44.integrations.Core.InvokeLLM({
    prompt: buildPrompt(items),
    response_json_schema: RESPONSE_SCHEMA,
  });
  const translated = (res && res.items) || [];
  if (translated.length > 0) writeCache(cacheKey, translated);
  return translated;
}

function applyItems(items, translated) {
  if (!translated || translated.length === 0) return items;
  const byId = new Map(translated.map((t) => [String((t && t.id) || ""), t]));
  return items.map((item) => {
    const t = byId.get(item.id);
    const text = t && typeof t.text === "string" ? t.text.trim() : "";
    return text ? { id: item.id, text } : item;
  });
}

const collector = () => {
  const items = [];
  return {
    items,
    add: (id, text) => {
      // Per-field guard: text the engine already wrote in Arabic is left exactly
      // as stored, so one Arabic field can never block the English ones beside it.
      if (typeof text === "string" && text.trim() && !hasArabic(text)) items.push({ id, text });
    },
  };
};

// ---------- results page content (findings + detected conditions) ----------

function collectResults(profile) {
  const analysis = profile.analysis_result || {};
  const { items, add } = collector();
  add("key_findings", analysis.key_findings);
  (analysis.detected_conditions || []).forEach((condition, i) => add(`dc.${i}`, condition));
  // Safety alerts are AI prose too, and the exported report prints them.
  (analysis.safety_alerts || []).forEach((alert, i) => {
    add(`sa.${i}.symptom`, alert.symptom);
    add(`sa.${i}.advice`, alert.advice);
  });
  return items;
}

function withResults(profile, items) {
  const map = new Map(items.map((item) => [item.id, item.text]));
  const analysis = { ...(profile.analysis_result || {}) };
  if (map.has("key_findings")) analysis.key_findings = map.get("key_findings");
  if (Array.isArray(analysis.detected_conditions)) {
    analysis.detected_conditions = analysis.detected_conditions.map(
      (condition, i) => map.get(`dc.${i}`) || condition
    );
  }
  if (Array.isArray(analysis.safety_alerts)) {
    analysis.safety_alerts = analysis.safety_alerts.map((alert, i) => ({
      ...alert,
      symptom: map.get(`sa.${i}.symptom`) || alert.symptom,
      advice: map.get(`sa.${i}.advice`) || alert.advice,
    }));
  }
  return { ...profile, analysis_result: analysis };
}

// ---------- routine page content (steps + safety alerts) ----------

function collectRoutine(profile) {
  const { items, add } = collector();
  ["morning", "night"].forEach((phase) => {
    ((profile.routine || {})[phase] || []).forEach((step, i) => {
      STEP_FIELDS.forEach((field) => add(`r.${phase}.${i}.${field}`, step[field]));
    });
  });
  ((profile.analysis_result || {}).safety_alerts || []).forEach((alert, i) => {
    add(`sa.${i}.symptom`, alert.symptom);
    add(`sa.${i}.advice`, alert.advice);
  });
  return items;
}

function withRoutine(profile, items) {
  const map = new Map(items.map((item) => [item.id, item.text]));
  const routine = { ...(profile.routine || {}) };
  ["morning", "night"].forEach((phase) => {
    if (!Array.isArray(routine[phase])) return;
    routine[phase] = routine[phase].map((step, i) => {
      const next = { ...step };
      STEP_FIELDS.forEach((field) => {
        const text = map.get(`r.${phase}.${i}.${field}`);
        if (text) next[field] = text;
      });
      return next;
    });
  });
  const analysis = { ...(profile.analysis_result || {}) };
  if (Array.isArray(analysis.safety_alerts)) {
    analysis.safety_alerts = analysis.safety_alerts.map((alert, i) => ({
      ...alert,
      symptom: map.get(`sa.${i}.symptom`) || alert.symptom,
      advice: map.get(`sa.${i}.advice`) || alert.advice,
    }));
  }
  return { ...profile, routine, analysis_result: analysis };
}

/**
 * Profile ready for the results screen: clinical rows always localized, and the
 * AI prose localized when the interface is Arabic and the stored text is not.
 */
export async function localizeResultsContent(profile, lang) {
  if (!profile) return profile;
  const analysis = profile.analysis_result || {};
  const prepared = analysis.clinical_matches
    ? {
        ...profile,
        analysis_result: {
          ...analysis,
          clinical_matches: await localizeClinicalRows(analysis.clinical_matches, lang),
        },
      }
    : profile;

  if (lang !== "ar") return prepared;
  const items = collectResults(prepared);
  if (items.length === 0) return prepared;
  try {
    return withResults(prepared, applyItems(items, await translateItems(items)));
  } catch {
    return prepared;
  }
}

/**
 * Profile ready for the routine screen and shop: AI step prose and safety
 * alerts localized when the interface is Arabic and the stored text is not.
 */
export async function localizeRoutineContent(profile, lang) {
  if (!profile || !profile.routine) return profile;
  if (lang !== "ar") return profile;
  const items = collectRoutine(profile);
  if (items.length === 0) return profile;
  try {
    return withRoutine(profile, applyItems(items, await translateItems(items)));
  } catch {
    return profile;
  }
}