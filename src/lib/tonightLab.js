import { splitActiveIngredients } from "@/lib/clinicalSafety";

/**
 * Tonight's Lab — local, fail-safe evaluator.
 *
 * The page calls the `screenTonightProduct` backend function first; this module
 * provides the offline fallback and the shared display copy. Both paths share
 * one rule: GREEN is only ever returned when a saved profile exists, the list
 * parses into real tokens, every token is recognised, and no safety rule fires.
 * Everything else returns UNKNOWN, which asks for human verification.
 */

const HARMFUL_PAIRS = [
  ["retinol", "glycolic acid"],
  ["retinol", "lactic acid"],
  ["retinol", "salicylic acid"],
  ["retinol", "benzoyl peroxide"],
  ["retinol", "vitamin c"],
  ["retinol", "ascorbic acid"],
  ["glycolic acid", "salicylic acid"],
  ["benzoyl peroxide", "vitamin c"],
];

const PREGNANCY_PATTERNS = ["retin", "hydroquinone", "salicylic acid", "phthalate", "formaldehyde", "oxybenzone"];

const ALLERGEN_KEYWORDS = {
  fragrance: ["fragrance", "parfum", "perfume", "aroma", "fragrant"],
  essential_oils: ["essential oil", "tea tree oil", "lavender oil", "eucalyptus oil", "peppermint oil", "citrus oil", "rose oil", "lemongrass"],
  sulfates: ["sulfate", "sodium lauryl", "sles", "sls", "ammonium lauryl sulfate"],
  alcohol: ["alcohol denat", "denatured alcohol", "isopropyl alcohol", "sd alcohol"],
  nuts: ["almond oil", "sweet almond", "macadamia", "walnut", "shea butter", "argan oil"],
};

/** Mirrors the recognised vocabulary in screenTonightProduct/entry.ts. */
const KNOWN_TERMS = /(aqua|water|glycerin|glycerol|niacinamide|nicotinamide|hyaluron|panthenol|allantoin|ceramide|squalane|squalene|dimethicone|cyclopentasiloxane|cyclohexasiloxane|butyrospermum|shea|cocos nucifera|coconut|simmondsia|jojoba|helianthus|sunflower|prunus amygdalus|sweet almond|caprylic|capric|triglyceride|stearic acid|palmitic acid|myristic acid|lauric acid|cetearyl|cetyl|stearyl|glyceryl|polysorbate|sorbitan|carbomer|xanthan gum|xanthan|cellulose|hydroxyethyl|tocopherol|tocopheryl|ascorbic|ascorbyl|retinol|retinal|retinoid|retinyl|salicylic|glycolic|lactic|mandelic|azelaic|benzoyl peroxide|adapalene|tretinoin|hydroquinone|arbutin|tranexamic|kojic|zinc oxide|titanium dioxide|avobenzone|octocrylene|octinoxate|oxybenzone|homosalate|ensulizole|fragrance|parfum|perfume|phenoxyethanol|ethylhexylglycerin|sodium benzoate|potassium sorbate|benzyl alcohol|edta|citric acid|sodium hydroxide|triethanolamine|alcohol denat|butylene glycol|propylene glycol|pentylene glycol|hexanediol|propanediol|urea|betaine|amino acid|peptide|collagen|aloe|centella|madecassoside|asiaticoside|camellia|green tea|glycyrrhiza|licorice|artemisia|mugwort|panax|ginseng|oryza|rice|ferment|probiotic|mica|iron oxide|tin oxide|talc|kaolin|bentonite|silica|magnesium|sodium chloride|sodium pca|trehalose|sorbitol|maltodextrin|lecithin|beeswax|cera alba|candelilla|carnauba|lanolin|petrolatum|mineral oil|paraffinum|isopropyl myristate|isododecane|isohexadecane|dicaprylyl|coco-caprylate|ethylhexyl palmitate|gluconolactone|lactobionic|ferulic|resveratrol|ubiquinone|bakuchiol|adenosine|caffeine|theobroma|cocoa|bisabolol|menthol|chlorphenesin|dehydroacetic|levulinic|caprylhydroxamic|hydroxyacetophenone|ethoxydiglycol|ppg-|peg-|isopropyl alcohol|butane|propane|nitrogen|hydrolyzed|vitamin b5|vitamin e|vitamin c)/i;

const ARABIC_TEXT = /[\u0600-\u06FF]/;

const normalize = (value) => String(value || "").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, "").trim();

const cleanToken = (value) =>
  String(value || "").replace(/\(.*?\)/g, " ").replace(/\d+(\.\d+)?\s*%/g, " ").replace(/\s+/g, " ").trim();

const isRecognised = (token) => KNOWN_TERMS.test(token) || KNOWN_TERMS.test(cleanToken(token));

function splitIngredients(value) {
  return String(value || "")
    .split(/[,;|\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasPair(textA, textB, a, b) {
  return (textA.includes(a) && textB.includes(b)) || (textA.includes(b) && textB.includes(a));
}

function currentRoutineText(profile) {
  const routine = profile?.routine || {};
  return {
    morning: (routine.morning || []).map((s) => normalize((s?.active_ingredient || "") + " " + (s?.korean_herb || ""))),
    night: (routine.night || []).map((s) => normalize((s?.active_ingredient || "") + " " + (s?.korean_herb || ""))),
  };
}

const COPY = {
  green: {
    title: { en: "No known conflict in the current screen", ar: "لا يوجد تعارض معروف في الفحص الحالي" },
    reason: {
      en: "No allergy, conflict rule, pregnancy constraint, or unrecognised ingredient was found in the data supplied.",
      ar: "لم تُرصد حساسية أو قاعدة تعارض أو قيد حمل أو مكوّن غير معروف ضمن البيانات التي تم إدخالها.",
    },
    plan: {
      en: "If you decide to try the product, introduce it gradually and monitor tolerance. This is an ingredient screen, not proof that the product suits you.",
      ar: "إذا قررتِ تجربة المنتج، اجعلي إدخاله تدريجيًا وراقبي تحمّل البشرة. هذه نتيجة فحص مكونات وليست إثباتًا أن المنتج مناسب لك.",
    },
  },
  yellow: {
    title: { en: "Needs sequencing before use", ar: "يحتاج إلى ترتيب قبل الاستخدام" },
    plan: {
      en: "Do not use it in the same phase as the conflicting ingredient. Separate the two instead of layering them in one session.",
      ar: "لا تستخدميه في نفس المرحلة مع المكوّن المتعارض. افصلي الاستخدام بحسب روتينك بدل جمع المكوّنات في جلسة واحدة.",
    },
  },
  red: {
    title: { en: "Do not add this product to your routine now", ar: "لا تضيفي المنتج إلى روتينك الآن" },
    plan: {
      en: "Stop adding it and review it with a licensed pharmacist or dermatologist, especially when the reason involves an allergy, a medicine, or a condition such as pregnancy.",
      ar: "أوقفي إدخاله إلى الروتين وراجعي أخصائية/طبيبًا مرخّصًا عندما يكون السبب متعلقًا بحساسية أو دواء أو حالة خاصة مثل الحمل.",
    },
  },
  unknown: {
    title: { en: "Manual verification needed", ar: "يحتاج إلى تحقّق يدوي" },
    reason: {
      en: "This screen could not verify the ingredient list, so it will not return a safety verdict.",
      ar: "لم يستطع المختبر التحقق من قائمة المكونات، لذلك لن يصدر حكمًا بالسلامة.",
    },
    plan: {
      en: "Do not add the product to your routine until a pharmacist or dermatologist has reviewed the full ingredient list.",
      ar: "لا تضيفي المنتج إلى روتينك قبل أن يراجع صيدلي أو طبيب جلدية قائمة المكونات كاملة.",
    },
  },
};

/**
 * Builds the display object the Tonight's Lab screen renders.
 * `detail.reasons` may carry already-localized specific reasons.
 */
export function describeScreening(decision, detail = {}, lang = "en") {
  const key = COPY[decision] ? decision : "unknown";
  const copy = COPY[key];
  const ar = lang === "ar";
  const specific = Array.isArray(detail.reasons) ? detail.reasons.filter(Boolean) : [];
  const reasons = specific.length
    ? specific
    : copy.reason
      ? [ar ? copy.reason.ar : copy.reason.en]
      : [];

  return {
    status: key,
    title: ar ? copy.title.ar : copy.title.en,
    reasons,
    plan: ar ? copy.plan.ar : copy.plan.en,
    matched: detail.matched || [],
  };
}

export function evaluateTonightProduct(ingredientsText, profile, lang = "en") {
  const raw = String(ingredientsText || "").trim();

  if (!profile) {
    return describeScreening(
      "unknown",
      {
        reasons: [
          lang === "ar"
            ? "لا يوجد ملف بشرة محفوظ، لذلك لا يمكن فحص المنتج مقابل حساسيتك أو روتينك الحالي."
            : "No saved skin profile is available, so the product cannot be checked against your allergies or current routine.",
        ],
      },
      lang
    );
  }

  if (raw.length < 3) {
    return describeScreening(
      "unknown",
      {
        reasons: [
          lang === "ar"
            ? "لم تصل قائمة مكونات قابلة للتحليل. لا يمكن الحكم على المنتج دون بيانات كافية."
            : "No analysable ingredient list was supplied. The product cannot be judged without enough data.",
        ],
      },
      lang
    );
  }

  if (ARABIC_TEXT.test(raw)) {
    return describeScreening(
      "unknown",
      {
        reasons: [
          lang === "ar"
            ? "قائمة المكونات ليست بالصيغة التي يستطيع المختبر التحقق منها. يجب أن يراجعها صيدلي أو طبيب جلدية."
            : "This ingredient list is not in a form the screen can verify. A pharmacist or dermatologist must review it.",
        ],
      },
      lang
    );
  }

  const tokens = splitIngredients(raw);
  if (tokens.length === 0) {
    return describeScreening("unknown", {}, lang);
  }

  const text = normalize(raw);
  const reasons = [];
  const matched = [];
  let status = "green";
  const rank = { green: 0, yellow: 1, red: 2, unknown: 3 };
  const setStatus = (next) => { if (rank[next] > rank[status]) status = next; };

  const prescription = splitActiveIngredients(raw).prescription;
  if (prescription.length) {
    setStatus("red");
    matched.push(...prescription.map((name) => ({ type: "prescription", value: name })));
    reasons.push(
      lang === "ar"
        ? "تم التعرف على مادة مرتبطة بدواء بوصفة طبية؛ مختبر الليلة لا يضيف أدوية إلى روتين تجميلي آلي."
        : "A prescription-related active was identified; Tonight's Lab does not add medicines to an automated cosmetic routine."
    );
  }

  const allergies = Array.isArray(profile?.allergies) ? profile.allergies.filter((a) => a && a !== "none") : [];
  for (const allergy of allergies) {
    for (const keyword of ALLERGEN_KEYWORDS[allergy] || []) {
      if (text.includes(keyword)) {
        setStatus("red");
        matched.push({ type: "allergy", value: keyword });
        reasons.push(
          lang === "ar"
            ? 'المكوّن "' + keyword + '" يطابق حساسية مسجلة في ملفك.'
            : 'The ingredient "' + keyword + '" matches an allergy recorded in your profile.'
        );
      }
    }
  }

  const pregnant = Array.isArray(profile?.medical_history) && profile.medical_history.includes("pregnancy");
  if (pregnant) {
    for (const pattern of PREGNANCY_PATTERNS) {
      if (text.includes(pattern)) {
        setStatus("red");
        matched.push({ type: "pregnancy", value: pattern });
        reasons.push(
          lang === "ar"
            ? 'تم رصد "' + pattern + '" ضمن قواعد السلامة الحالية للحمل.'
            : '"' + pattern + '" was detected under the current pregnancy safety rules.'
        );
      }
    }
  }

  const routine = currentRoutineText(profile);
  for (const phase of ["morning", "night"]) {
    for (const existing of routine[phase]) {
      for (const [a, b] of HARMFUL_PAIRS) {
        if (hasPair(text, existing, a, b)) {
          setStatus("yellow");
          matched.push({ type: "routine_conflict", value: a + " + " + b });
          reasons.push(
            lang === "ar"
              ? "يوجد تعارض محتمل مع مكوّن موجود حاليًا في روتين " + (phase === "morning" ? "الصباح" : "المساء") + ": " + a + " + " + b + "."
              : "A possible conflict with an ingredient already in your " + phase + " routine: " + a + " + " + b + "."
          );
        }
      }
    }
  }

  if (status === "green") {
    const unrecognized = tokens.filter((token) => !isRecognised(token));
    if (unrecognized.length > 0) {
      return describeScreening(
        "unknown",
        {
          reasons: [
            lang === "ar"
              ? "تحتوي القائمة على مكونات لا يتعرف عليها المختبر: " + unrecognized.slice(0, 5).join("، ") + ". لذلك لا يمكن تأكيد السلامة."
              : "The list contains ingredients this screen does not recognise: " + unrecognized.slice(0, 5).join(", ") + ". Safety cannot be confirmed.",
          ],
          matched,
        },
        lang
      );
    }
  }

  return describeScreening(status, { reasons: [...new Set(reasons)], matched }, lang);
}