/**
 * Arabic display layer for clinical-database rows.
 *
 * The clinical database stores its values in English only, so on the Arabic
 * interface the matched rows pass through one small translation step before
 * they render. Explanatory text becomes Arabic; scientific ingredient, INCI and
 * botanical names stay in Latin script so they remain unambiguous. The database
 * itself is never modified — the localized strings live in the page state and a
 * session cache only.
 */

import { base44 } from "@/api/base44Client";

const CACHE_PREFIX = "clinicalAr_";

// Only the fields these rows actually display to the user.
const TRANSLATED_FIELDS = [
  "skin_concern",
  "climate_type",
  "symptoms",
  "cosmetic_active_ingredient",
  "korean_herbal_extract",
  "expected_timeframe",
  "lifestyle_recommendation",
  "contraindications",
];

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    rows: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          ...TRANSLATED_FIELDS.reduce((acc, field) => {
            acc[field] = { type: "string" };
            return acc;
          }, {}),
        },
      },
    },
  },
};

const buildPrompt = (payload) => `You are a professional Arabic medical copywriter for a skincare clinic.
Translate the explanatory text of each clinical record below into clear, professional Modern Standard Arabic.

RULES:
- Keep every scientific ingredient name, INCI name, botanical/Latin name and standardized term in its original Latin form — for example Glycerin, Beeswax, Isopropyl Palmitate, Ceramide NP, Niacinamide, Ascorbic Acid, Squalane, Petrolatum, TEWL, SPF. Never transliterate them into Arabic and never replace them.
- Keep classification codes in Latin, for example "(Dry - D)" or "(DSPW)".
- Translate everything else — the explanation around those names — into Arabic. Example: "Glycerin & Isopropyl Palmitate (ester providing flexibility)" becomes "Glycerin وIsopropyl Palmitate (إستر يمنح البشرة مرونة)".
- Keep the meaning, the length and the strength of every statement exactly as recorded. Add nothing: no new diagnosis, no new treatment claim, no claim of clinical or regulatory approval.
- Return every record with its own "id" unchanged, same order, same number of records.

CLINICAL RECORDS (JSON):
${JSON.stringify(payload, null, 1)}`;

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
    // non-fatal — the rows simply render localized without being cached
  }
}

// Clinical rows carry their own database record id: the AIResults screen passes
// raw records (id), the stored analysis carries normalized match objects
// (record_id). Either identity resolves the same row back to its translation.
const rowKey = (row) => String((row && (row.id || row.record_id)) || "");

function applyTranslations(rows, translated) {
  if (!translated || translated.length === 0) return rows;
  const byId = new Map(translated.map((t) => [String((t && t.id) || ""), t]));
  return rows.map((row) => {
    const t = byId.get(rowKey(row));
    if (!t) return row;
    const localized = { ...row };
    TRANSLATED_FIELDS.forEach((field) => {
      if (t[field] && String(t[field]).trim()) localized[field] = t[field];
    });
    return localized;
  });
}

/**
 * Returns the rows unchanged in English mode, and with Arabic explanatory text
 * (scientific names kept in Latin) in Arabic mode. Falls back to the original
 * rows if the translation is unavailable, so the screen always renders.
 *
 * @param {array} rows - matched ClinicalEntry records
 * @param {string} lang - interface language ("en" | "ar")
 * @returns {Promise<array>} rows ready to display
 */
export async function localizeClinicalRows(rows, lang) {
  if (!rows || rows.length === 0 || lang !== "ar") return rows || [];

  const keyed = rows.filter((row) => rowKey(row));
  if (keyed.length === 0) return rows;

  const cacheKey = CACHE_PREFIX + keyed.map(rowKey).join("_");
  let translated = readCache(cacheKey);

  if (!translated) {
    const payload = keyed.map((row) => {
      const item = { id: rowKey(row) };
      TRANSLATED_FIELDS.forEach((field) => {
        item[field] = row[field] || "";
      });
      return item;
    });
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: buildPrompt(payload),
        response_json_schema: RESPONSE_SCHEMA,
      });
      translated = (res && res.rows) || [];
      if (translated.length > 0) writeCache(cacheKey, translated);
    } catch {
      return rows;
    }
  }

  return applyTranslations(rows, translated);
}