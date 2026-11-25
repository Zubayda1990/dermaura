/**
 * Deterministic Arabic display layer for cosmetic category and descriptive
 * terms that must never stay in English on the Arabic interface.
 *
 * The clinical database stores its values in English, and the translation step
 * returns Arabic prose — but a few product-category words (essences, masks,
 * emulsions, drug classes) can survive it. They are replaced here, after the
 * translation and for display only, so the stored record is never touched.
 * Scientific ingredient, INCI and botanical names and classification codes are
 * deliberately absent from this glossary: they stay in Latin script.
 */

// Ordered longest-phrase first, so "Moisturizing Cream" wins over "Cream".
/** @type {Array<[RegExp, string]>} */
const TERMS = [
  [/\bFunctional Wrinkle Actives\b/gi, "مواد فعالة للتجاعيد"],
  [/\bTopical Corticosteroids?\b/gi, "الكورتيكوستيرويدات الموضعية"],
  [/\bSystemic Antihistamines\b/gi, "مضادات الهيستامين الجهازية"],
  [/\bSystemic Corticosteroids\b/gi, "الكورتيكوستيرويدات الجهازية"],
  [/\bSystemic Antibiotics\b/gi, "المضادات الحيوية الجهازية"],
  // Arabic preposition directly before the term, so it joins the word.
  [/(^|\s)بـ\s*sebum\b/gi, "$1بالزهم"],
  [/\bsebum-like\b/gi, "شبيه بالزهم"],
  [/\bsebum\b/gi, "الزهم"],
  [/\bMoisturizing Cream\b/gi, "كريم مرطب"],
  [/\bMoisturising Cream\b/gi, "كريم مرطب"],
  [/\bEye Contour Cream\b/gi, "كريم محيط العين"],
  [/\bHydrating Essence\b/gi, "إيسنس مرطب"],
  [/\bSleeping Pack\b/gi, "قناع النوم"],
  [/\bSheet Masks?\b/gi, "قناع ورقي"],
  [/\bNight Masks?\b/gi, "قناع ليلي"],
  // "pads (Air Cushions)" reads as one Arabic noun phrase.
  [/(وسائد|وسادة)\s+Air Cushions?/gi, "$1 هوائية"],
  [/\bAir Cushions?\b/gi, "الوسائد الهوائية"],
  [/\bDouble Cleansing\b/gi, "التنظيف المزدوج"],
  [/\bSerum\s*\/\s*Ampoule\b/gi, "سيروم / أمبول"],
  [/\bEmollients?\b/gi, "ملطفات"],
  [/\bEmulsions?\b/gi, "مستحلب"],
  [/\bAmpoules?\b/gi, "أمبول"],
  [/\bSerums?\b/gi, "سيروم"],
  [/\bEssences?\b/gi, "إيسنس"],
  [/\bMasks?\b/gi, "قناع"],
  [/\bCreams?\b/gi, "كريم"],
];

// Words that only ever name a cosmetic category or a drug class from the list
// above. A bracket made up entirely of them merely repeats the Arabic text
// next to it, so it is dropped instead of translated twice.
const GLOSSARY_WORDS = new Set([
  "functional", "wrinkle", "actives", "topical", "corticosteroid",
  "corticosteroids", "systemic", "antihistamines", "antibiotics", "sebum",
  "moisturizing", "moisturising", "eye", "contour", "hydrating", "essence",
  "essences", "sleeping", "pack", "sheet", "night", "mask", "masks", "air",
  "cushion", "cushions", "double", "cleansing", "serum", "ampoule",
  "emollient", "emollients", "emulsion", "emulsions", "cream", "creams",
]);

const hasArabic = (value) => /[\u0600-\u06FF]/.test(value);

/**
 * Replaces leftover English category terms with their Arabic equivalents.
 * Values without any of those terms are returned unchanged.
 */
export function localizeClinicalTerms(value) {
  if (typeof value !== "string" || !value.trim()) return value;
  let out = value;

  if (hasArabic(out)) {
    out = out.replace(/\(([^)]*)\)/g, (match, inner) => {
      const words = inner.match(/[A-Za-z][A-Za-z'-]*/g) || [];
      if (words.length === 0) return match;
      return words.every((word) => GLOSSARY_WORDS.has(word.toLowerCase())) ? "" : match;
    });
  }

  TERMS.forEach(([pattern, replacement]) => {
    out = out.replace(pattern, replacement);
  });

  return out.replace(/\s{2,}/g, " ").trim();
}