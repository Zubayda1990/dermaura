import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
function text(value: unknown): string { return typeof value === "string" ? value.trim() : ""; }
function normalize(value: string): string { return value.toLowerCase().replace(/[\u064B-\u065F\u0670]/g, "").replace(/\s+/g, " ").trim(); }
function splitIngredients(value: string): string[] { return value.split(/[,;|\n]+/).map(text).filter(Boolean); }
const PRESCRIPTION = /tretinoin|adapalene|clindamycin|doxycycline|isotretinoin|hydroquinone|ترتينوين|ادابالين|كليندامايسين|دوكسيسيكلين|ايزوتريتينوين|هيدروكينون/i;
const PREGNANCY_SENSITIVE = /retin|tretin|adapalen|hydroquin|salicylic acid|phthalate|formaldehyde|oxybenzone|ريتين|ترتين|ادابال|هيدروكينون|حمض الساليسيليك/i;
const PAIRS = [
  [/retinol|retinal|retinoid|ريتينول|ريتينال|ريتينويد/i, /glycolic acid|glycolic|حمض الجليكوليك/i],
  [/retinol|retinal|retinoid|ريتينول|ريتينال|ريتينويد/i, /lactic acid|lactic|حمض اللاكتيك/i],
  [/retinol|retinal|retinoid|ريتينول|ريتينال|ريتينويد/i, /salicylic acid|salicylic|حمض الساليسيليك/i],
  [/retinol|retinal|retinoid|ريتينول|ريتينال|ريتينويد/i, /benzoyl peroxide|بنزويل بيروكسيد/i],
  [/retinol|retinal|retinoid|ريتينول|ريتينال|ريتينويد/i, /vitamin c|ascorbic acid|فيتامين سي|فيتامين ج|حمض الاسكوربيك|حمض الأسكوربيك/i],
  [/glycolic acid|glycolic|حمض الجليكوليك/i, /salicylic acid|salicylic|حمض الساليسيليك/i],
  [/benzoyl peroxide|بنزويل بيروكسيد/i, /vitamin c|ascorbic acid|فيتامين سي|فيتامين ج|حمض الاسكوربيك|حمض الأسكوربيك/i],
];
function findConflict(ingredients: string[], routine: string[]) {
  const combined = [...ingredients, ...routine];
  for (const [a, b] of PAIRS) if (combined.some((item) => a.test(item)) && combined.some((item) => b.test(item))) return [a.source, b.source];
  return null;
}
export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error: any) =>
      error?.status === 401 ? null : Promise.reject(error)
    );
    if (!user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const ingredientText = text(body?.ingredients);
    if (ingredientText.length < 3) return Response.json({ decision: "UNKNOWN", reason: "Ingredient data is insufficient for screening.", checked: [] });
    const ingredients = splitIngredients(ingredientText);
    if (ingredients.some((item) => PRESCRIPTION.test(item))) return Response.json({
      decision: "RED", reason: "A prescription-related active was identified. Do not turn this screening into a medication recommendation; refer to a qualified professional.", checked: ingredients
    });
    let allergies: string[] = [], pregnancy = false, routine: string[] = [];
    if (user?.id) {
      const profiles = await base44.asServiceRole.entities.SkinProfile.filter({ created_by_id: user.id }, "-created_date", 1);
      const profile = Array.isArray(profiles) ? profiles[0] : (profiles?.items || [])[0];
      if (profile) {
        allergies = Array.isArray(profile.allergies) ? profile.allergies.map(text).filter(Boolean) : [];
        const history = Array.isArray(profile.medical_history) ? profile.medical_history.map(text).filter(Boolean) : [];
        pregnancy = history.some((item: string) => /pregnan|حامل|حمل|breastfeed|رضاع/i.test(normalize(item)));
        const r = profile.routine || {};
        for (const phase of [r.morning, r.night, r.morning_routine, r.night_routine]) if (Array.isArray(phase)) for (const step of phase) {
          const value = text(step?.active_ingredient || step?.ingredient || step?.name || step);
          if (value) routine.push(value);
        }
      }
    }
    const normalizedAllergies = allergies.map(normalize);
    const allergyHit = ingredients.find((item) => normalizedAllergies.some((allergy) => normalize(item).includes(allergy) || allergy.includes(normalize(item))));
    if (allergyHit) return Response.json({ decision: "RED", reason: "The supplied ingredients overlap with an allergy recorded in the user's profile.", checked: ingredients, matched_allergy: allergyHit });
    if (pregnancy && ingredients.some((item) => PREGNANCY_SENSITIVE.test(item))) return Response.json({
      decision: "RED", reason: "The ingredient list contains a pregnancy-sensitive pattern recorded by the safety screen. Refer to a qualified professional rather than giving treatment advice.", checked: ingredients
    });
    const conflict = findConflict(ingredients, routine);
    if (conflict) return Response.json({ decision: "YELLOW", reason: "The new product may conflict with an active already present in the current routine. Review the combination before use.", checked: ingredients, conflict_pattern: conflict });
    return Response.json({ decision: "GREEN", reason: "No known conflict was detected by this ingredient-level screen. This is not a guarantee of safety or compatibility.", checked: ingredients });
  } catch (error: any) {
    return Response.json({ error: error?.message || "Tonight's Lab screening failed" }, { status: 500 });
  }
}
