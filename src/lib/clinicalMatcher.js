/**
 * Clinical Database Matching Engine
 * Deterministically matches user concerns + climate data to ClinicalEntry rows
 * pulled from the Google Sheet, so the correct active ingredients, Korean herbal
 * extracts, lifestyle recommendations, and contraindications populate each routine.
 */

// Maps onboarding concern keys → keywords that appear in ClinicalEntry.skin_concern
const CONCERN_KEYWORDS = {
  acne: ["acne", "congested", "pores", "fungal", "inflammatory", "bacterial", "oily"],
  aging: ["photoaging", "fine line", "mature", "wrinkle", "elasticity", "scar", "stretch", "roughness", "keratinized"],
  pigmentation: ["hyperpigmentation", "melasma", "dark spot", "uneven", "sun spot", "post-inflammatory", "pigment", "erythema"],
  dryness: ["dry", "dehydration", "barrier damage", "tewl", "water loss", "eczema", "atopic", "flaking", "chapping", "windburn", "itching", "keratinized", "roughness", "impaired"],
  sensitivity: ["rosacea", "redness", "reactive", "sensitized", "barrier", "eczema", "atopic", "heat rash", "irritation", "erythema"],
  dullness: ["dull", "uneven texture", "keratinized", "roughness"],
};

// Free-text synonyms (English + Arabic) that identify each concern family when a
// condition arrives as a full database label, a Baumann-style name, or an Arabic
// name instead of an onboarding key. Matched against normalized text, so Arabic
// entries carry no definite article ("جفاف" also covers "الجفاف").
const CONCERN_SYNONYMS = {
  acne: [
    "breakout", "break-out", "pimple", "blemish", "congestion", "comedone", "comedonal",
    "blackhead", "whitehead", "seborrheic", "seborrhoeic", "folliculitis",
    "حب الشباب", "البثور", "بثور", "حبوب", "رؤوس سوداء", "مسام مسدودة",
  ],
  aging: [
    "wrinkle", "fine line", "photoaging", "photo-aging", "elastosis", "sagging", "laxity",
    "firmness", "collagen", "mature skin", "menopause", "stretch mark", "atrophic scar",
    "التجاعيد", "تجاعيد", "الخطوط الدقيقة", "خطوط دقيقة", "ترهل", "ترهلات", "شيخوخة",
    "علامات تقدم السن", "تقدم السن",
  ],
  pigmentation: [
    "hyperpigmentation", "melasma", "dark spot", "sun spot", "solar lentigo", "lentigo",
    "uneven tone", "uneven skin tone", "post-inflammatory", "dyschromia", "blotchy",
    "التصبغ", "تصبغ", "البقع الداكنة", "بقع داكنة", "الكلف", "كلف", "اسمرار",
    "لون غير موحد", "نمش",
  ],
  dryness: [
    "dryness", "dry skin", "xerosis", "dehydration", "dehydrated", "chapped", "chapping",
    "cracked", "cracking", "fissure", "flaking", "flaky", "desquamation", "scaling",
    "roughness", "tightness", "tewl", "water loss", "barrier damage", "barrier impairment",
    "impaired barrier", "compromised barrier", "impaired water-oil balance", "windburn",
    "الجفاف", "جفاف", "جاف", "جافة", "تشقق", "تشققات", "تقشر", "قشور", "خشونة", "خشن",
    "فقدان الماء", "فقدان الرطوبة", "حاجز البشرة", "ضعف الحاجز", "الحاجز الواقي", "جفاف شديد",
  ],
  sensitivity: [
    "sensitivity", "sensitive", "reactive", "rosacea", "redness", "erythema", "irritation",
    "irritated", "stinging", "burning", "flushing", "telangiectasia", "heat rash",
    "eczema", "atopic", "dermatitis", "perioral",
    "الحساسية", "حساسية", "حساسة", "الاحمرار", "احمرار", "الوردية", "تهيج",
    "التهاب الجلد", "الإكزيما", "إكزيما", "حرقان", "لسع",
  ],
  dullness: [
    "dullness", "dull skin", "lack of radiance", "sallow", "tired skin", "grey tone",
    "gray tone",
    "البهتان", "بهتان", "بهتة", "شحوب", "بشرة باهتة", "نقص الإشراق",
  ],
};

/**
 * Robust text normalization for comparing concerns/climates across sources.
 * Handles: trimming, case, repeated whitespace, Arabic diacritics/tatweel,
 * and common Arabic letter-form variants (أإآ→ا, ة→ه, ى→ي).
 */
export function normalizeText(s) {
  if (!s) return "";
  return String(s)
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "") // tashkeel + tatweel
    .replace(/[\u0622\u0623\u0625]/g, "\u0627") // آ أ إ → ا
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/\u0649/g, "\u064A") // ى → ي
    .replace(/\s+/g, " ")
    .trim();
}

/** Canonical key for a concern — decouples matching from display labels. */
export function concernKey(s) {
  return normalizeText(s);
}

/** Canonical key for a climate. */
export function climateKey(s) {
  return normalizeText(s);
}

// Derives climate tags from Open-Meteo current weather data
function deriveClimateTags(climate) {
  if (!climate) return ["moderate"];
  const uv = climate.uv_index;
  const humidity = climate.relative_humidity_2m;
  const temp = climate.temperature_2m;
  const tags = [];

  if (uv !== undefined && uv !== null) {
    if (uv >= 6) tags.push("high_uv");
    else if (uv >= 3) tags.push("moderate_uv");
  }

  if (humidity !== undefined && humidity !== null && temp !== undefined && temp !== null) {
    if (humidity >= 70 && temp >= 25) tags.push("hot_humid");
    else if (humidity >= 70) tags.push("humid");
    else if (humidity <= 35 && temp <= 10) tags.push("cold_dry");
    else if (humidity <= 35) tags.push("dry");
    else if (temp <= 5) tags.push("cold_windy");
    else if (temp >= 30) tags.push("hot");
  }

  if (tags.length === 0) tags.push("moderate");
  return tags;
}

// Maps climate tags → keywords that appear in ClinicalEntry.climate_type (EN + AR)
const CLIMATE_KEYWORDS = {
  high_uv: ["high uv", "tropical", "desert", "equatorial", "coastal", "sun", "heat", "uv", "حار", "مشمس", "حرارة", "أشعة"],
  moderate_uv: ["moderate", "temperate", "any", "معتدل"],
  hot_humid: ["hot & humid", "humid", "monsoon", "tropical", "subtropical", "رطب", "رطوبة"],
  humid: ["humid", "monsoon", "tropical", "رطب", "رطوبة"],
  cold_dry: ["cold & dry", "winter", "continental", "alpine", "arctic", "indoor heating", "بارد", "جاف"],
  dry: ["dry", "low humidity", "arid", "جاف"],
  cold_windy: ["cold", "windy", "alpine", "arctic", "winter", "wind", "قارس", "رياح", "متقلب"],
  hot: ["hot", "heat", "tropical", "حار", "حرارة"],
  moderate: ["moderate", "temperate", "any climate", "any", "معتدل"],
};

function matchesKeywords(text, keywords) {
  if (!text) return false;
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

/**
 * Matches user concerns + climate to the best ClinicalEntry rows.
 * Returns an array of normalized match objects (deduplicated).
 *
 * @param {string[]} concerns - onboarding concern keys (acne, aging, etc.)
 * @param {object} climate - Open-Meteo current weather object
 * @param {array} entries - ClinicalEntry records from the database
 * @returns {array} matched clinical entries
 */
/**
 * How many clinical rows may feed one analysis. Same ceiling the engine used
 * before, so only relevance changes — never the amount of clinical context.
 */
const MAX_CLINICAL_MATCHES = 6;

/**
 * Relevance of one clinical row for the selected condition: how specifically
 * its own label carries the condition's keywords, whether it IS the selected
 * condition, and whether it survived the climate narrowing.
 */
function relevanceScore(entry, concernText, keywords, climateMatched) {
  const label = String(entry.skin_concern || "").toLowerCase();
  let score = keywords.reduce((n, kw) => n + (label.includes(kw) ? 1 : 0), 0);
  if (normalizeText(entry.skin_concern) === normalizeText(concernText)) score += 6;
  if (climateMatched) score += 2;
  return score;
}

function toMatch(entry) {
  return {
    record_id: entry.record_id,
    skin_concern: entry.skin_concern,
    climate_type: entry.climate_type,
    cosmetic_active_ingredient: entry.cosmetic_active_ingredient,
    korean_herbal_extract: entry.korean_herbal_extract,
    expected_timeframe: entry.expected_timeframe,
    lifestyle_recommendation: entry.lifestyle_recommendation,
    contraindications: entry.contraindications,
    severity_level: entry.severity_level,
    mechanism_of_action: entry.mechanism_of_action,
    classical_formula: entry.classical_formula,
    conflicting_ingredients: entry.conflicting_ingredients,
    pregnancy_safe: entry.pregnancy_safe,
  };
}

/**
 * Matches user concerns + climate to the best ClinicalEntry rows.
 * Returns the most relevant matches (deduplicated, best first, bounded).
 *
 * @param {string[]} concerns - onboarding concern keys, condition names, or record ids
 * @param {object} climate - Open-Meteo current weather object
 * @param {array} entries - ClinicalEntry records from the database
 * @returns {array} matched clinical entries
 */
export function matchClinicalEntries(concerns, climate, entries) {
  if (!entries || entries.length === 0) return [];
  const climateTags = deriveClimateTags(climate);
  const scored = new Map();

  const consider = (entry, score) => {
    if (!entry) return;
    const previous = scored.get(entry.id);
    if (!previous || score > previous.score) scored.set(entry.id, { entry, score });
  };

  (concerns || []).forEach((concern) => {
    // A condition may also be selected by its own database record id.
    const key = normalizeText(concern);
    if (key) {
      const byRecordId = entries.filter((e) => normalizeText(e.record_id) === key);
      if (byRecordId.length > 0) {
        byRecordId.forEach((e) => consider(e, MAX_CLINICAL_MATCHES));
        return;
      }
    }

    const concernKws = resolveConcernKeywords(concern);

    // Step 1: match on skin concern. A condition picked from the database is
    // matched by its own label first — the same rule the assessment screen uses
    // — so a condition whose name carries no keyword family (e.g. "Under-Eye
    // Dark Circles") still resolves to its rows instead of none. The keyword
    // family stays alongside it, so related rows are never lost.
    const exactMatches = key
      ? entries.filter((e) => normalizeText(e.skin_concern) === key)
      : [];
    const exactIds = new Set(exactMatches.map((e) => e.id));
    const keywordMatches = concernKws
      ? entries.filter((e) => matchesKeywords(e.skin_concern, concernKws))
      : [];
    const concernMatches = [
      ...exactMatches,
      ...keywordMatches.filter((e) => !exactIds.has(e.id)),
    ];
    if (concernMatches.length === 0) return;

    // Step 2: narrow by climate (try each derived tag until we find matches)
    let climateMatches = [];
    for (const tag of climateTags) {
      const kws = CLIMATE_KEYWORDS[tag] || [];
      climateMatches = concernMatches.filter((e) => matchesKeywords(e.climate_type, kws));
      if (climateMatches.length > 0) break;
    }

    // Step 3: rank — the selected condition and climate-matched rows come first
    const climateMatched = climateMatches.length > 0;
    (climateMatched ? climateMatches : concernMatches).forEach((e) =>
      consider(e, relevanceScore(e, concern, concernKws || [], climateMatched))
    );
  });

  return Array.from(scored.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CLINICAL_MATCHES)
    .map(({ entry }) => toMatch(entry));
}

/**
 * Resolves any condition label — an onboarding key, a database condition name,
 * a Baumann-style label, a record id, or an Arabic name — to the keyword family
 * used for matching. Returns null when the label identifies no known concern
 * family, so a condition that matches nothing contributes no records at all
 * instead of pulling in unrelated ones.
 */
function resolveConcernKeywords(concernText) {
  const text = normalizeText(concernText);
  if (!text) return null;

  // 1. Onboarding key, or a normalized condition name used verbatim as a key.
  if (CONCERN_KEYWORDS[text]) return CONCERN_KEYWORDS[text];

  // 2. A key contained in a longer display label, e.g. "Extreme Facial Dryness".
  for (const [key, keywords] of Object.entries(CONCERN_KEYWORDS)) {
    if (text.includes(key)) return keywords;
  }

  // 3. A known synonym carried by the label (English or Arabic).
  for (const [key, synonyms] of Object.entries(CONCERN_SYNONYMS)) {
    if (synonyms.some((synonym) => text.includes(normalizeText(synonym)))) {
      return CONCERN_KEYWORDS[key];
    }
  }

  // 4. A matching keyword that the label itself contains (e.g. a Baumann label).
  return findConcernKeywords(concernText);
}

// Reverse-lookup: find the CONCERN_KEYWORDS list whose keywords appear in a
// concern display string (fallback when exact normalized match fails).
function findConcernKeywords(concernText) {
  const t = normalizeText(concernText);
  if (!t) return null;
  for (const kws of Object.values(CONCERN_KEYWORDS)) {
    if (kws.some((kw) => t.includes(kw.toLowerCase()))) return kws;
  }
  return null;
}

/**
 * Unified selection-based matcher. Matches a user's {concern, climate, symptoms}
 * selection (from ConditionSelect) against ClinicalEntry records using normalized
 * canonical keys, with keyword fallbacks. Single matching logic for the AI
 * Results screen — the selected concern resolves to a routine whenever one
 * exists, regardless of minor display-label differences between sources.
 *
 * @param {object} selection - { concern, concernKey?, climate, climateKey?, symptoms? }
 * @param {array} entries - ClinicalEntry records
 * @returns {array} matched ClinicalEntry records (deduplicated, best-symptom first)
 */
export function matchBySelection(selection, entries) {
  if (!entries || entries.length === 0) return [];
  const sel = selection || {};
  const cKey = sel.concernKey || concernKey(sel.concern);
  if (!cKey) return [];

  // 1. Exact normalized concern match.
  let concernMatches = entries.filter(
    (e) => concernKey(e.skin_concern) === cKey
  );

  // 2. Keyword fallback if no exact concern match.
  if (concernMatches.length === 0) {
    const kws = resolveConcernKeywords(sel.concern);
    if (kws) {
      concernMatches = entries.filter((e) =>
        matchesKeywords(e.skin_concern, kws)
      );
    }
  }
  if (concernMatches.length === 0) return [];

  // 3. Narrow by climate (normalized exact); fall back to concern-only matches.
  const clKey = sel.climateKey || climateKey(sel.climate);
  let climateMatches = [];
  if (clKey) {
    climateMatches = concernMatches.filter(
      (e) => climateKey(e.climate_type) === clKey
    );
  }
  const finalMatches =
    climateMatches.length > 0 ? climateMatches : concernMatches;

  // 4. Rank by symptom overlap so the most relevant routine surfaces first.
  const selSymptoms = (sel.symptoms || []).map(normalizeText).filter(Boolean);
  const scored = finalMatches.map((e) => {
    const eSym = normalizeText(e.symptoms);
    const score = selSymptoms.reduce(
      (n, s) => n + (eSym.includes(s) ? 1 : 0),
      0
    );
    return { entry: e, score };
  });
  scored.sort((a, b) => b.score - a.score);

  const seen = new Set();
  const out = [];
  for (const { entry } of scored) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    out.push(entry);
  }
  return out;
}