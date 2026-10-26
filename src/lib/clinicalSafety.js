/**
 * Display safeguards for clinical-database claims.
 *
 * Read-only by design: nothing here changes a stored record. These helpers only
 * decide how a recorded value is presented, so that unverified claims are never
 * shown as verified clinical facts — prescription-only medicines never appear as
 * cosmetic actives, and condition-specific cautions are not shown as general
 * rules. The database itself keeps its original values.
 */

// Prescription-only or medical treatments that must never be presented as a
// cosmetic active or enter an automated cosmetic routine. English and Arabic
// forms are both matched, because the Arabic interface displays translated rows.
const PRESCRIPTION_PATTERNS = [
  "corticosteroid",
  "cortisone",
  "tacrolimus",
  "pimecrolimus",
  "ketoconazole",
  "antihistamine",
  "antibiotic",
  "antifungal",
  "methotrexate",
  "acitretin",
  "cyclosporine",
  "tretinoin",
  "isotretinoin",
  "hydroquinone",
  "doxycycline",
  "clindamycin",
  "metronidazole",
  "mupirocin",
  "calcipotriene",
  "calcipotriol",
  "anthralin",
  "dithranol",
  "tazarotene",
  "clobetasol",
  "betamethasone",
  "mometasone",
  "spironolactone",
  "immunosuppressant",
  "biologic",
  "كورتيكوستيرويد",
  "كورتيزون",
  "ستيرويد",
  "تاكروليمس",
  "بيميكروليمس",
  "كيتوكونازول",
  "مضاد حيوي",
  "مضادات حيوية",
  "مضاد هيستامين",
  "مضادات الهيستامين",
  "مضاد للفطريات",
  "مضادات الفطريات",
  "هيدروكينون",
  "تريتينوين",
  "إيزوتريتينوين",
  "ميثوتريكسات",
  "سيكلوسبورين",
];

const SEPARATORS = /[،,;؛]/;
const ALTERNATIVES = /\s+(?:or|أو)\s+/;
const ARABIC = /[\u0600-\u06FF]/;

// Arabic translations are not written with consistent diacritics (a single
// shadda can turn "القشرية" into "القشريّة"), so they are dropped before
// matching — otherwise a translated term silently escapes the prescription list.
const ARABIC_DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g;

const isPrescriptionItem = (part) => {
  const text = part.toLowerCase().replace(ARABIC_DIACRITICS, "");
  return PRESCRIPTION_PATTERNS.some((term) => text.includes(term));
};

/**
 * Separates the prescription items recorded in an active-ingredient field from
 * the cosmetic actives, so each can be presented under its correct heading.
 *
 * @param {string} text - a recorded cosmetic_active_ingredient value
 * @returns {{cosmetic: string, prescription: string[], prescriptionText: string}}
 *          cosmetic: only the cosmetic actives (empty string if the field holds
 *          nothing else); prescription: the prescription-only items found.
 */
export function splitActiveIngredients(text) {
  const source = String(text || "").trim();
  if (!source) return { cosmetic: "", prescription: [], prescriptionText: "" };

  const separator = ARABIC.test(source) ? "، " : ", ";
  const parts = source
    .split(SEPARATORS)
    .flatMap((p) => p.split(ALTERNATIVES))
    .map((p) => p.trim().replace(/^و\s*/, ""))
    .filter(Boolean);

  const cosmetic = [];
  const prescription = [];
  parts.forEach((part) => (isPrescriptionItem(part) ? prescription : cosmetic).push(part));

  return {
    cosmetic: cosmetic.join(separator),
    prescription,
    prescriptionText: prescription.join(separator),
  };
}

/**
 * How a recorded pregnancy-safety value may be shown. A record only reports a
 * status; it is never a verified assurance, so "Yes" is never displayed as a
 * pregnancy-safe claim and any other recorded value is shown as an unverified
 * caution.
 *
 * @param {string} value - the recorded pregnancy_safe value
 * @returns {"unverified"|"caution"|null} null when the record makes no claim
 */
export function pregnancyStatus(value) {
  const recorded = String(value || "").trim();
  if (!recorded) return null;
  return /^yes/i.test(recorded) ? "unverified" : "caution";
}

// A caution that names UV filters as something to avoid, in either language.
const FILTER_WORDS = [
  /uv filter/i,
  /chemical uv/i,
  /organic \(chemical\)/i,
  /واقيات?[^.,؛،]{0,24}الكيميائي/,
  /مرشحات?[^.,؛،]{0,24}الكيميائي/,
  /أشعة[^.,؛،]{0,24}كيميائي/,
];
const AVOIDANCE_WORDS = [
  /\bavoid\b|\bsteer clear\b|\bdo not use\b|\brefrain\b/i,
  /تجنّ?ب|لا تستخدم|امتنع|تخلّ?ص/,
];

/**
 * True when a contraindication reads as a blanket warning about UV filters.
 * Such a caution is only supported for the condition its record belongs to, so
 * the surfaces show it with that scope stated instead of as a general rule.
 *
 * @param {string} text - a recorded contraindications value
 * @returns {boolean}
 */
export function isBlanketFilterWarning(text) {
  const value = String(text || "");
  if (!value.trim()) return false;
  return FILTER_WORDS.some((re) => re.test(value)) && AVOIDANCE_WORDS.some((re) => re.test(value));
}