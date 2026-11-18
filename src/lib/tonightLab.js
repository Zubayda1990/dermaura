import { splitActiveIngredients } from "@/lib/clinicalSafety";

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

const normalize = (value) => String(value || "").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, "").trim();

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

export function evaluateTonightProduct(ingredientsText, profile) {
  const raw = String(ingredientsText || "").trim();
  if (raw.length < 3) {
    return {
      status: "unknown",
      title: "قائمة المكونات غير كافية",
      reasons: ["لم تصل قائمة مكونات قابلة للتحليل. لا يمكن الحكم على المنتج دون بيانات كافية."],
      plan: "لا تضيفي المنتج إلى الروتين قبل توفير قائمة المكونات كاملة وواضحة.",
      matched: [],
    };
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
    reasons.push("تم التعرف على مادة مرتبطة بدواء بوصفة طبية؛ مختبر الليلة لا يضيف أدوية إلى روتين تجميلي آلي.");
  }

  const allergies = Array.isArray(profile?.allergies) ? profile.allergies.filter((a) => a && a !== "none") : [];
  for (const allergy of allergies) {
    for (const keyword of ALLERGEN_KEYWORDS[allergy] || []) {
      if (text.includes(keyword)) {
        setStatus("red");
        matched.push({ type: "allergy", value: keyword });
        reasons.push('المكوّن "' + keyword + '" يطابق حساسية مسجلة في ملفك.');
      }
    }
  }

  const pregnant = Array.isArray(profile?.medical_history) && profile.medical_history.includes("pregnancy");
  if (pregnant) {
    for (const pattern of PREGNANCY_PATTERNS) {
      if (text.includes(pattern)) {
        setStatus("red");
        matched.push({ type: "pregnancy", value: pattern });
        reasons.push('تم رصد "' + pattern + '" ضمن قواعد السلامة الحالية للحمل.');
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
          reasons.push("يوجد تعارض محتمل مع مكوّن موجود حاليًا في روتين " + (phase === "morning" ? "الصباح" : "المساء") + ": " + a + " + " + b + ".");
        }
      }
    }
  }

  if (status === "green") {
    return {
      status,
      title: "لا يوجد تعارض معروف في الفحص الحالي",
      reasons: ["لم تُرصد حساسية أو قاعدة تعارض أو قيد حمل معروف ضمن البيانات التي تم إدخالها."],
      plan: "إذا قررتِ تجربة المنتج، اجعلي إدخاله تدريجيًا وراقبي تحمّل البشرة. هذه نتيجة فحص مكونات وليست إثباتًا أن المنتج مناسب لك.",
      matched,
    };
  }

  if (status === "yellow") {
    return {
      status,
      title: "يحتاج إلى ترتيب قبل الاستخدام",
      reasons: [...new Set(reasons)],
      plan: "لا تستخدميه في نفس المرحلة مع المكوّن المتعارض. افصلي الاستخدام بحسب روتينك بدل جمع المكوّنات في جلسة واحدة.",
      matched,
    };
  }

  return {
    status,
    title: "لا تضيفي المنتج إلى روتينك الآن",
    reasons: [...new Set(reasons)],
    plan: "أوقفي إدخاله إلى الروتين وراجعي أخصائية/طبيبًا مرخّصًا عندما يكون السبب متعلقًا بحساسية أو دواء أو حالة خاصة مثل الحمل.",
    matched,
  };
}
