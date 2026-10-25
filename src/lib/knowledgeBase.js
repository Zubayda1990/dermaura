/**
 * Knowledge Base layer — bilingual skin-science references read from the
 * KnowledgeEntry table (formulation science + evidence-literacy records).
 *
 * Every record is stored with the status "Pending scientific review", so these
 * references enrich the AI's scientific rationale and formulation explanations
 * only. They are never presented as approved medical information, a diagnosis,
 * or a treatment plan, and their recorded source and review status are kept.
 */

import { normalizeText } from "@/lib/clinicalMatcher";

// A reference is retrieved only when its topic is actually touched by this
// profile — its actives, its Korean herbal extracts, its concerns, or its skin
// type. Keys below are already in normalizeText form (lowercase, unified Arabic
// letters), because both the triggers and the profile text are normalized.
const KNOWLEDGE_TRIGGERS = {
  "ZG-SKIN-006": [
    "moistur", "barrier", "tewl", "water loss", "hydrat", "dehydrat",
    "ceramide", "hyaluron", "glycerin", "dry", "sensitiv", "redness", "rosacea",
    "ترطيب", "مرطب", "جفاف", "حاجز", "رطوبه", "سيراميد", "هيالورون", "حساسيه", "احمرار",
  ],
  "ZG-SKIN-007": [
    // This record's own content and source cover occlusive ingredients whose film
    // "can reduce evaporative water loss" (Bolognia 5th Ed. 2024, Ch. 153,
    // Cosmetics and Cosmeceuticals). Terms for the conditions that mechanism
    // addresses — severe dryness, chapping and a compromised barrier — are
    // therefore supported by the record itself.
    "occlusiv", "petrolatum", "squalane", "lanolin", "mineral oil", "dimet",
    "water loss", "evaporat", "tewl", "transepidermal", "dehydrat",
    "dry", "xerosis", "chapped", "chapping", "crack", "fissure", "flak",
    "barrier", "winter", "cold", "wind",
    "بارد", "شتاء", "رياح", "جفاف", "تشقق", "تشققات", "تقشر", "قشور",
    "حاجز البشرة", "فقدان الماء", "فقدان الرطوبة",
  ],
  "ZG-SKIN-008": [
    "cleans", "cleanser", "surfactant", "soap", "wash", "micellar", "oily", "sebum",
    "تنظيف", "غسول", "منظف", "دهنيه",
  ],
  "ZG-SKIN-009": [
    "toner", "pore", "oily", "sebum",
    "مسام", "تونر", "دهنيه",
  ],
  "ZG-SKIN-010": [
    "solubilit", "stabil", "formulat", "ascorbic", "niacinamide", "retinol", "retinoid",
    "hydroquinone", "wrinkle", "fine line", "photoag", "elastic",
    "ثبات", "ذوبان", "نياسيناميد", "فيتامين سي", "ريتينول", "هيدروكينون",
  ],
  "ZG-SKIN-011": [
    "salicylic", "bha", "beta hydroxy", "exfoli", "acne", "comedo", "keratolytic",
    "sebum", "oily",
    "ساليسيليك", "تقشير", "حب الشباب", "مسام", "دهنيه",
  ],
  "ZG-SKIN-012": [
    "acetylglucosamine", "glucosamine", "nag", "exfoli", "pigment", "melasma",
    "uneven", "dull", "brighten",
    "تصبغ", "بهتان", "تقشير", "توحيد",
  ],
  "ZG-SKIN-013": [
    "tea tree", "melaleuca",
    "شجره الشاي", "شاي",
  ],
  "ZG-SKIN-016": [
    "preserv", "microbiolog", "contamina", "shelf life",
    "حفظ", "ميكروبيولوج", "تلوث",
  ],
};

// Evidence-literacy records: they ground HOW claims and evidence are framed, so
// they join any applicable reference set and keep the science honestly stated.
const FRAMING_IDS = ["ZG-SKIN-014", "ZG-SKIN-015"];

// Keeps the prompt bounded: 3 topical references plus the 2 framing ones.
const MAX_TOPICAL_REFERENCES = 3;

/**
 * Retrieves the knowledge records relevant to one profile, on demand.
 *
 * @param {object} context - { concerns, actives, skin_type }
 * @param {array} entries - KnowledgeEntry records from the database
 * @returns {array} relevant knowledge records (deduplicated)
 */
export function matchKnowledgeEntries(context = {}, entries = []) {
  if (!entries || entries.length === 0) return [];
  const ctx = context || {};

  const haystack = normalizeText(
    [...(ctx.concerns || []), ...(ctx.actives || []), ctx.skin_type]
      .filter(Boolean)
      .join(" | ")
  );
  if (!haystack) return [];

  const scored = entries
    .map((entry) => {
      const triggers = KNOWLEDGE_TRIGGERS[entry.knowledge_id];
      if (!triggers) return null;
      const score = triggers.reduce(
        (n, keyword) => n + (haystack.includes(keyword) ? 1 : 0),
        0
      );
      return score > 0 ? { entry, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  const picked = [];
  const seen = new Set();
  const take = (entry) => {
    if (!entry || !entry.knowledge_id || seen.has(entry.knowledge_id)) return;
    seen.add(entry.knowledge_id);
    picked.push(entry);
  };

  for (const { entry } of scored) {
    if (picked.length >= MAX_TOPICAL_REFERENCES) break;
    take(entry);
  }
  if (picked.length === 0) return [];

  FRAMING_IDS.forEach((id) =>
    take(entries.find((entry) => entry.knowledge_id === id))
  );

  return picked;
}

/**
 * Builds the bilingual reference block handed to the AI. The profile's own
 * language leads; the other language is kept alongside so both are available.
 *
 * @param {array} entries - matched knowledge records
 * @param {string} lang - interface language ("en" | "ar")
 * @returns {string} reference block (empty string when nothing applies)
 */
export function buildKnowledgeContext(entries = [], lang = "en") {
  if (!entries || entries.length === 0) return "";
  const ar = lang === "ar";
  const primary = (arText, enText) => (ar ? arText || enText : enText || arText);

  return entries
    .map((entry) => {
      const topic = primary(entry.topic_ar, entry.topic_en);
      const topicAlt = ar ? entry.topic_en : entry.topic_ar;
      const source = [entry.source_title_en || entry.source_title_ar, entry.source_page]
        .filter(Boolean)
        .join(", ");
      const science = primary(
        entry.scientific_information_ar,
        entry.scientific_information_en
      );
      const practical = primary(
        entry.practical_application_ar,
        entry.practical_application_en
      );
      const warnings = primary(entry.safety_warnings_ar, entry.safety_warnings_en);

      return [
        `[${entry.knowledge_id}] ${topic}${
          topicAlt && topicAlt !== topic ? ` / ${topicAlt}` : ""
        }`,
        `   Review status: ${entry.review_status || "Pending scientific review"} | Evidence: ${
          entry.evidence_type || "not recorded"
        }`,
        `   Source: ${source || "not recorded"}`,
        science ? `   Science: ${science}` : null,
        practical ? `   Practical use: ${practical}` : null,
        warnings ? `   Safety cautions: ${warnings}` : null,
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
}