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
import { localizeClinicalTerms } from "@/lib/clinicalTermGlossary";

// Versioned: the cache key is derived from the record ids, so a field being
// added to the list below must move to a new prefix — otherwise an older
// translation (from before that field was included) would be served forever.
const CACHE_PREFIX = "clinicalAr4_";

// Only the fields these rows actually display to the user — on screen and in
// the exported report.
const TRANSLATED_FIELDS = [
  "skin_concern",
  "climate_type",
  "symptoms",
  "cosmetic_active_ingredient",
  "korean_herbal_extract",
  "expected_timeframe",
  "lifestyle_recommendation",
  "medical_treatment",
  "contraindications",
  "severity_level",
  "mechanism_of_action",
  "classical_formula",
  "conflicting_ingredients",
  "pregnancy_safe",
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
- Keep ONLY the compact classification code tokens in Latin script — the letter codes such as D, DSPW, OSNW/DSNW, W/D, DRPW, T. Translate every descriptive word around them, and never leave a whole classification phrase in English. Examples:
  "(Dry - D)" → "(جاف - D)"
  "(Baumann Wrinkled Type: OSNW/DSNW)" → "(نمط باومان للتجاعيد: OSNW/DSNW)"
  "(Wrinkled / Dry Sensitive - W/D)" → "(متجعد / جاف حساس - W/D)"
  "(Dry / Resistant / Pigmented / Wrinkle-prone - DRPW)" → "(جاف / مقاوم / مصطبغ / معرض للتجاعيد - DRPW)"
- Translate everything else — the explanation around those names — into Arabic. Example: "Glycerin & Isopropyl Palmitate (ester providing flexibility)" becomes "Glycerin وIsopropyl Palmitate (إستر يمنح البشرة مرونة)".
- Cosmetic category and product-type terms are translated into Arabic and never left in English: Essence, Serum, Ampoule, Sheet Mask, Night Mask, Cream, Emulsion, Emollients, Air Cushions, Double Cleansing, "Topical corticosteroids". Latin script is kept only for the scientific ingredient, INCI and botanical names covered by the rule above.
- Translate only the text given. Never add text to a field that is empty in the record.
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
  // Matched by the record's own id, so a reordered, extra or missing entry in
  // the response can never move text onto another record.
  const byId = new Map(translated.map((t) => [String((t && t.id) || ""), t]));
  return rows.map((row) => {
    const t = byId.get(rowKey(row));
    if (!t) return row;
    const localized = { ...row };
    TRANSLATED_FIELDS.forEach((field) => {
      const stored = row[field];
      // A translation may only replace text that exists. When the stored field
      // is empty, null or missing, the rendered value stays empty — so the
      // translation step can never put clinical content into a field the record
      // does not hold.
      if (stored === null || stored === undefined || String(stored).trim() === "") return;
      if (t[field] && String(t[field]).trim()) localized[field] = localizeClinicalTerms(t[field]);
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
// Shared translation pass. Returns null when the translation is unavailable so
// callers can fall back to the stored English text.
async function translateRows(rows) {
  const keyed = rows.filter((row) => rowKey(row));
  if (keyed.length === 0) return null;

  const cacheKey = CACHE_PREFIX + keyed.map(rowKey).join("_");
  const cached = readCache(cacheKey);
  if (cached) return cached;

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
    const translated = (res && res.rows) || [];
    if (translated.length === 0) return null;
    writeCache(cacheKey, translated);
    return translated;
  } catch {
    return null;
  }
}

export async function localizeClinicalRows(rows, lang) {
  if (!rows || rows.length === 0 || lang !== "ar") return rows || [];
  const translated = await translateRows(rows);
  return translated ? applyTranslations(rows, translated) : rows;
}

/**
 * Localizes plain clinical-database values — condition names, climate types and
 * symptom descriptions — for display. The stored value is returned unchanged
 * alongside, so stored selections and matching keep using the original text.
 *
 * @param {string[]} values - distinct values read from the clinical database
 * @param {string} lang - interface language
 * @returns {Promise<string[]>} display labels, in the same order as the input
 */
export async function localizeClinicalValues(values, lang) {
  if (!Array.isArray(values) || values.length === 0 || lang !== "ar") return values || [];
  const translated = await translateRows(values.map((value) => ({ id: value, skin_concern: value })));
  if (!translated) return values;
  const byId = new Map(translated.map((t) => [String((t && t.id) || ""), t]));
  return values.map((value) => {
    const t = byId.get(String(value));
    const label = t && typeof t.skin_concern === "string" ? localizeClinicalTerms(t.skin_concern.trim()) : "";
    return label || value;
  });
}