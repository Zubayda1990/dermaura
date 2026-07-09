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
export function matchClinicalEntries(concerns, climate, entries) {
  if (!entries || entries.length === 0) return [];
  const climateTags = deriveClimateTags(climate);
  const matches = [];
  const seen = new Set();

  (concerns || []).forEach((concern) => {
    const concernKws = CONCERN_KEYWORDS[concern];
    if (!concernKws) return;

    // Step 1: match on skin concern
    const concernMatches = entries.filter((e) => matchesKeywords(e.skin_concern, concernKws));
    if (concernMatches.length === 0) return;

    // Step 2: narrow by climate (try each derived tag until we find matches)
    let climateMatches = [];
    for (const tag of climateTags) {
      const kws = CLIMATE_KEYWORDS[tag] || [];
      climateMatches = concernMatches.filter((e) => matchesKeywords(e.climate_type, kws));
      if (climateMatches.length > 0) break;
    }

    // Fallback: if no climate-specific match, use the concern matches as-is
    const finalMatches = climateMatches.length > 0 ? climateMatches : concernMatches;

    finalMatches.forEach((entry) => {
      if (seen.has(entry.id)) return;
      seen.add(entry.id);
      matches.push({
        skin_concern: entry.skin_concern,
        climate_type: entry.climate_type,
        cosmetic_active_ingredient: entry.cosmetic_active_ingredient,
        korean_herbal_extract: entry.korean_herbal_extract,
        lifestyle_recommendation: entry.lifestyle_recommendation,
        contraindications: entry.contraindications,
      });
    });
  });

  return matches;
}