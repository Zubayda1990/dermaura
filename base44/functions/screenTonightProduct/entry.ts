import { createClientFromRequest } from "npm:@base44/sdk";

/**
 * Tonight's Lab screening — fail-safe by design.
 *
 * This screen may only return GREEN when it can actually verify the input:
 * a saved profile is present, the ingredient list parses into real tokens,
 * every token is a recognised INCI term, and no allergy / pregnancy / routine
 * conflict rule fires. Anything it cannot verify returns UNKNOWN, which asks
 * for human verification instead of implying safety.
 */

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[\u064B-\u065F\u0670]/g, "").replace(/\s+/g, " ").trim();
}

function splitIngredients(value: string): string[] {
  return value.split(/[,;|\n]+/).map(text).filter(Boolean);
}

const ARABIC_TEXT = /[\u0600-\u06FF]/;

const PRESCRIPTION = /tretinoin|adapalene|clindamycin|doxycycline|isotretinoin|hydroquinone|ترتينوين|ادابالين|كليندامايسين|دوكسيسيكلين|ايزوتريتينوين|هيدروكينون/i;
const PREGNANCY_SENSITIVE = /retin|tretin|adapalen|hydroquin|salicylic acid|phthalate|formaldehyde|oxybenzone|ريتين|ترتين|ادابال|هيدروكينون|حمض الساليسيليك/i;

const PAIRS = [
  [/retinol|retinal|retinoid/i, /glycolic acid|glycolic|حمض الجليكوليك/i],
  [/retinol|retinal|retinoid/i, /lactic acid|lactic|حمض اللاكتيك/i],
  [/retinol|retinal|retinoid/i, /salicylic acid|salicylic|حمض الساليسيليك/i],
  [/retinol|retinal|retinoid/i, /benzoyl peroxide|بنزويل بيروكسيد/i],
  [/retinol|retinal|retinoid/i, /vitamin c|ascorbic acid|فيتامين سي|حمض الاسكوربيك/i],
  [/glycolic acid|glycolic|حمض الجليكوليك/i, /salicylic acid|salicylic|حمض الساليسيليك/i],
  [/benzoyl peroxide|بنزويل بيروكسيد/i, /vitamin c|ascorbic acid|فيتامين سي/i],
];

/**
 * Recognised ingredient vocabulary. A token outside this list may be an active
 * the screen cannot reason about, so it forces UNKNOWN rather than GREEN.
 * Deliberately contains no bare generic words (no standalone "acid", "oil" or
 * "extract"), so an unknown active cannot pass as a known excipient.
 */
const KNOWN_TERMS = /(aqua|water|glycerin|glycerol|niacinamide|nicotinamide|hyaluron|panthenol|allantoin|ceramide|squalane|squalene|dimethicone|cyclopentasiloxane|cyclohexasiloxane|butyrospermum|shea|cocos nucifera|coconut|simmondsia|jojoba|helianthus|sunflower|prunus amygdalus|sweet almond|caprylic|capric|triglyceride|stearic acid|palmitic acid|myristic acid|lauric acid|cetearyl|cetyl|stearyl|glyceryl|polysorbate|sorbitan|carbomer|xanthan gum|xanthan|cellulose|hydroxyethyl|tocopherol|tocopheryl|ascorbic|ascorbyl|retinol|retinal|retinoid|retinyl|salicylic|glycolic|lactic|mandelic|azelaic|benzoyl peroxide|adapalene|tretinoin|hydroquinone|arbutin|tranexamic|kojic|zinc oxide|titanium dioxide|avobenzone|octocrylene|octinoxate|oxybenzone|homosalate|ensulizole|fragrance|parfum|perfume|phenoxyethanol|ethylhexylglycerin|sodium benzoate|potassium sorbate|benzyl alcohol|edta|citric acid|sodium hydroxide|triethanolamine|alcohol denat|butylene glycol|propylene glycol|pentylene glycol|hexanediol|propanediol|urea|betaine|amino acid|peptide|collagen|aloe|centella|madecassoside|asiaticoside|camellia|green tea|glycyrrhiza|licorice|artemisia|mugwort|panax|ginseng|oryza|rice|ferment|probiotic|mica|iron oxide|tin oxide|talc|kaolin|bentonite|silica|magnesium|sodium chloride|sodium pca|trehalose|sorbitol|maltodextrin|lecithin|beeswax|cera alba|candelilla|carnauba|lanolin|petrolatum|mineral oil|paraffinum|isopropyl myristate|isododecane|isohexadecane|dicaprylyl|coco-caprylate|ethylhexyl palmitate|gluconolactone|lactobionic|ferulic|resveratrol|ubiquinone|bakuchiol|adenosine|caffeine|theobroma|cocoa|bisabolol|menthol|chlorphenesin|dehydroacetic|levulinic|caprylhydroxamic|hydroxyacetophenone|ethoxydiglycol|ppg-|peg-|isopropyl alcohol|butane|propane|nitrogen|allantoin|sodium hyaluronate|hydrolyzed|vitamin b5|vitamin e|vitamin c)/i;

function cleanToken(value: string): string {
  return value.replace(/\(.*?\)/g, " ").replace(/\d+(\.\d+)?\s*%/g, " ").replace(/\s+/g, " ").trim();
}

function isRecognised(token: string): boolean {
  return KNOWN_TERMS.test(token) || KNOWN_TERMS.test(cleanToken(token));
}

function findConflict(ingredients: string[], routine: string[]) {
  const combined = [...ingredients, ...routine];
  for (const [a, b] of PAIRS) {
    if (combined.some((item) => a.test(item)) && combined.some((item) => b.test(item))) return [a.source, b.source];
  }
  return null;
}

export default async function (req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });

    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const ingredientText = text(body?.ingredients);

    const unknown = (reason: string, reasonAr: string, extra: Record<string, unknown> = {}) =>
      Response.json({
        decision: "UNKNOWN",
        reason,
        reason_ar: reasonAr,
        verification_required: true,
        ...extra,
      });

    // (b) empty or unparseable input never screens as safe.
    if (ingredientText.length < 3) {
      return unknown(
        "Ingredient data is insufficient for screening.",
        "قائمة المكونات غير كافية للفحص.",
        { checked: [] }
      );
    }

    const ingredients = splitIngredients(ingredientText);
    if (ingredients.length === 0) {
      return unknown(
        "The ingredient list could not be parsed into individual ingredients.",
        "تعذّر تحليل قائمة المكونات إلى مكونات منفردة.",
        { checked: [] }
      );
    }

    // (c) the safety patterns below are English-only, so a non-mapped script
    // cannot be verified and must not be screened as safe.
    if (ARABIC_TEXT.test(ingredientText)) {
      return unknown(
        "This ingredient list is not in a form the screen can verify. A pharmacist or dermatologist must review it.",
        "قائمة المكونات ليست بالصيغة التي يستطيع المختبر التحقق منها. يجب أن يراجعها صيدلي أو طبيب جلدية.",
        { checked: ingredients, unverified_script: "ar" }
      );
    }

    if (ingredients.some((item) => PRESCRIPTION.test(item))) {
      return Response.json({
        decision: "RED",
        reason: "A prescription-related active was identified. Do not turn this screening into a medication recommendation; refer to a qualified professional.",
        reason_ar: "تم التعرف على مادة مرتبطة بدواء بوصفة طبية. هذا الفحص لا يقدّم توصية دوائية؛ يُحال الأمر إلى مختص مؤهل.",
        checked: ingredients,
      });
    }

    // (a) no authenticated user with a saved profile → no personalised screen.
    let user: any = null;
    try { user = await base44.auth.me(); } catch { user = null; }

    let profile: any = null;
    if (user?.id) {
      const profiles = await base44.asServiceRole.entities.SkinProfile.filter({ created_by_id: user.id }, "-created_date", 1);
      profile = Array.isArray(profiles) ? profiles[0] : (profiles?.items || [])[0];
    }

    if (!profile) {
      return unknown(
        "No saved skin profile is available, so this product cannot be screened against your allergies, pregnancy status, or current routine. Sign in with a completed assessment, or have a pharmacist verify the list.",
        "لا يوجد ملف بشرة محفوظ، لذلك لا يمكن فحص هذا المنتج مقابل الحساسية أو الحمل أو روتينك الحالي. سجّلي الدخول بعد إكمال التقييم، أو اطلبي من صيدلي التحقق من القائمة.",
        { checked: ingredients, profile_required: true }
      );
    }

    const allergies: string[] = Array.isArray(profile.allergies) ? profile.allergies.map(text).filter(Boolean) : [];
    const history: string[] = Array.isArray(profile.medical_history) ? profile.medical_history.map(text).filter(Boolean) : [];
    const pregnancy = history.some((item) => /pregnan|حامل|حمل|breastfeed|رضاع/i.test(normalize(item)));

    const routine: string[] = [];
    const r = profile.routine || {};
    for (const phase of [r.morning, r.night, r.morning_routine, r.night_routine]) {
      if (!Array.isArray(phase)) continue;
      for (const step of phase) {
        const value = text(step?.active_ingredient || step?.ingredient || step?.name || step);
        if (value) routine.push(value);
      }
    }

    const normalizedAllergies = allergies.map(normalize);
    const allergyHit = ingredients.find((item) =>
      normalizedAllergies.some((allergy) => normalize(item).includes(allergy) || allergy.includes(normalize(item)))
    );
    if (allergyHit) {
      return Response.json({
        decision: "RED",
        reason: "The supplied ingredients overlap with an allergy recorded in the user's profile.",
        reason_ar: "أحد المكونات يتقاطع مع حساسية مسجلة في ملفك.",
        checked: ingredients,
        matched_allergy: allergyHit,
      });
    }

    if (pregnancy && ingredients.some((item) => PREGNANCY_SENSITIVE.test(item))) {
      return Response.json({
        decision: "RED",
        reason: "The ingredient list contains a pregnancy-sensitive pattern recorded by the safety screen. Refer to a qualified professional rather than giving treatment advice.",
        reason_ar: "تحتوي القائمة على مكوّن حساس في الحمل وفق قواعد السلامة. يُحال الأمر إلى مختص مؤهل بدل تقديم نصيحة علاجية.",
        checked: ingredients,
      });
    }

    const conflict = findConflict(ingredients, routine);
    if (conflict) {
      return Response.json({
        decision: "YELLOW",
        reason: "The new product may conflict with an active already present in the current routine. Review the combination before use.",
        reason_ar: "قد يتعارض المنتج الجديد مع مكوّن نشط موجود في روتينك الحالي. راجعي التركيبة قبل الاستخدام.",
        checked: ingredients,
        conflict_pattern: conflict,
      });
    }

    // (c) unrecognised tokens: the screen cannot rule out an unknown active.
    const unrecognized = ingredients.filter((item) => !isRecognised(item));
    if (unrecognized.length > 0) {
      return unknown(
        "This list contains ingredients this screen does not recognise, so it cannot confirm the product is free of conflicts. A pharmacist or dermatologist must verify it.",
        "تحتوي القائمة على مكونات لا يتعرف عليها المختبر، لذلك لا يمكن تأكيد خلوّ المنتج من التعارضات. يجب أن يتحقق منها صيدلي أو طبيب جلدية.",
        { checked: ingredients, unrecognized: unrecognized.slice(0, 8) }
      );
    }

    return Response.json({
      decision: "GREEN",
      reason: "No known conflict was detected by this ingredient-level screen, and every listed ingredient was recognised. This is not a guarantee of safety or compatibility.",
      reason_ar: "لم يُرصد تعارض معروف في فحص المكونات، وتم التعرف على كل مكون في القائمة. هذه ليست ضمانًا للسلامة أو التوافق.",
      checked: ingredients,
    });
  } catch (error: any) {
    return Response.json({ error: error?.message || "Tonight's Lab screening failed" }, { status: 500 });
  }
}