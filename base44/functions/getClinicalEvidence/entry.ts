import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const KEYWORDS = {
  acne: ["acne","congested","pores","fungal","inflammatory","bacterial","oily","breakout","pimple","blemish","folliculitis","حب الشباب","البثور","بثور","حبوب","رؤوس سوداء","مسام مسدودة"],
  aging: ["photoaging","fine line","mature","wrinkle","elasticity","scar","stretch","roughness","keratinized","sagging","laxity","firmness","collagen","التجاعيد","الخطوط الدقيقة","ترهل","شيخوخة"],
  pigmentation: ["hyperpigmentation","melasma","dark spot","uneven","sun spot","post-inflammatory","pigment","erythema","dyschromia","blotchy","التصبغ","تصبغ","البقع الداكنة","كلف","الكلف","اسمرار","نمش"],
  dryness: ["dry","dehydration","barrier damage","tewl","water loss","eczema","atopic","flaking","chapping","windburn","itching","roughness","impaired","xerosis","الجفاف","جفاف","جاف","جافة","تشقق","تقشر","خشونة","فقدان الماء","فقدان الرطوبة","حاجز البشرة"],
  sensitivity: ["rosacea","redness","reactive","sensitized","barrier","eczema","atopic","heat rash","irritation","erythema","dermatitis","stinging","burning","الوردية","الاحمرار","احمرار","حساسية","حساسة","تهيج","التهاب الجلد","الإكزيما"],
  dullness: ["dull","uneven texture","keratinized","roughness","lack of radiance","sallow","البهتان","بهتان","شحوب","نقص الإشراق"]
};

function normalize(s) {
  return String(s || "").trim().toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0629/g, "\u0647").replace(/\u0649/g, "\u064A")
    .replace(/\s+/g, " ").trim();
}

function familyKeywords(concern) {
  const c = normalize(concern);
  if (KEYWORDS[c]) return KEYWORDS[c];
  for (const [key, kws] of Object.entries(KEYWORDS)) {
    if (c.includes(key) || kws.some(k => c.includes(normalize(k)))) return kws;
  }
  return [];
}

function climateKeywords(climate) {
  const c = normalize(climate);
  if (!c) return [];
  if (c.includes("humid") || c.includes("رطب") || c.includes("رطوبة")) return ["humid","tropical","monsoon","subtropical","رطب","رطوبة"];
  if (c.includes("dry") || c.includes("جاف")) return ["dry","arid","low humidity","جاف"];
  if (c.includes("cold") || c.includes("بارد")) return ["cold","winter","alpine","arctic","windy","بارد","رياح"];
  if (c.includes("hot") || c.includes("حار")) return ["hot","heat","tropical","desert","حار","حرارة"];
  return ["moderate","temperate","any","معتدل"];
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!user?.id) {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const concerns = Array.isArray(body?.concerns) ? body.concerns : [];
    const climate = body?.climate || "";

    const result = await base44.asServiceRole.entities.ClinicalEntry.list("-created_date", 500);
    const entries = Array.isArray(result) ? result : (result?.items || []);
    const out = [];
    const seen = new Set();

    if (!concerns.length) {
      for (const e of entries) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        out.push({
          id: e.id,
          record_id: e.record_id,
          skin_concern: e.skin_concern,
          symptoms: e.symptoms,
          severity_level: e.severity_level,
          climate_type: e.climate_type,
          fitzpatrick_suitability: e.fitzpatrick_suitability,
          pregnancy_safe: e.pregnancy_safe,
          cosmetic_active_ingredient: e.cosmetic_active_ingredient,
          mechanism_of_action: e.mechanism_of_action,
          expected_timeframe: e.expected_timeframe,
          korean_herbal_extract: e.korean_herbal_extract,
          hanbang_pathogen: e.hanbang_pathogen,
          visceral_system: e.visceral_system,
          classical_formula: e.classical_formula,
          acupoint_meridian: e.acupoint_meridian,
          contraindications: e.contraindications,
          conflicting_ingredients: e.conflicting_ingredients,
          lifestyle_recommendation: e.lifestyle_recommendation
        });
      }
      return Response.json({ entries: out.slice(0, 500) });
    }

    for (const concern of concerns) {
      const c = normalize(concern);
      const kws = familyKeywords(concern);
      const climateKws = climateKeywords(climate);
      const matches = entries.filter(e => {
        const label = normalize(e.skin_concern);
        const exact = label === c || normalize(e.record_id) === c;
        const family = kws.length ? kws.some(k => label.includes(normalize(k))) : false;
        const climateOk = !climateKws.length || climateKws.some(k => normalize(e.climate_type).includes(normalize(k)));
        return (exact || family) && climateOk;
      });
      const fallback = matches.length ? matches : entries.filter(e => {
        const label = normalize(e.skin_concern);
        const exact = label === c || normalize(e.record_id) === c;
        const family = kws.length ? kws.some(k => label.includes(normalize(k))) : false;
        return exact || family;
      });
      for (const e of fallback.slice(0, 20)) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        out.push({
          id: e.id,
          record_id: e.record_id,
          skin_concern: e.skin_concern,
          symptoms: e.symptoms,
          severity_level: e.severity_level,
          climate_type: e.climate_type,
          fitzpatrick_suitability: e.fitzpatrick_suitability,
          pregnancy_safe: e.pregnancy_safe,
          cosmetic_active_ingredient: e.cosmetic_active_ingredient,
          mechanism_of_action: e.mechanism_of_action,
          expected_timeframe: e.expected_timeframe,
          korean_herbal_extract: e.korean_herbal_extract,
          hanbang_pathogen: e.hanbang_pathogen,
          visceral_system: e.visceral_system,
          classical_formula: e.classical_formula,
          acupoint_meridian: e.acupoint_meridian,
          contraindications: e.contraindications,
          conflicting_ingredients: e.conflicting_ingredients,
          lifestyle_recommendation: e.lifestyle_recommendation
        });
      }
    }
    return Response.json({ entries: out.slice(0, 50) });
  } catch (error) {
    return Response.json({ error: error?.message || "Clinical evidence lookup failed" }, { status: 500 });
  }
}
