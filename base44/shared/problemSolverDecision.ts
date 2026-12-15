export const PROBLEM_SOLVER_POLICY_VERSION = "2026-12-12.1";

export const PROBLEM_SOLVER_DECISIONS = Object.freeze({
  ANSWER: "ANSWER",
  CLARIFY: "CLARIFY",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  ESCALATE: "ESCALATE",
});

const URGENT_PATTERNS = [
  /\b(?:difficulty breathing|shortness of breath|throat swelling|tongue swelling|anaphylaxis|fainting|vision loss|sudden vision (?:loss|change))\b/i,
  /(?:صعوبة في التنفس|ضيق التنفس|تورم الحلق|انتفاخ الحلق|تورم اللسان|انتفاخ اللسان|حساسية مفرطة|صدمة تحسسية|إغماء|فقدان البصر|فقدان الرؤية|تغير مفاجئ في الرؤية)/i,
  /\b(?:eye|eyelid|facial|throat|tongue) swelling\b|\bswelling around (?:the )?(?:eyes|face|throat)\b|\b(?:face|mouth|lip) (?:is |are )?swelling\b/i,
  // Catch common completed-state wording missed by the original swelling patterns.
  /\b(?:(?:my|the)\s+)?(?:face|lips?|mouth|eyes?)\s+(?:is|are)\s+(?:very\s+)?swollen\b|\bswollen\s+(?:face|lips?|mouth|eyes?)\b|\b(?:facial|lip|eyelid)\s+swelling\b/i,
  /(?:وجهي|الوجه|شفتي|شفايفي|شفاه|الشفتين).{0,16}(?:منتفخ|منتفخة|متورم|متورمة|متورمين)|(?:تورم|انتفاخ).{0,16}(?:الوجه|الشفاه|الشفتين|الشفايف|الشفة)/i,
  /(?:تورم الوجه|انتفاخ الوجه|تورم العين|انتفاخ العين|تورم.{0,30}حول العين|انتفاخ.{0,10}حول العين|تورم الحلق|تورم اللسان)/i,
  /\b(?:rapidly spreading rash|rash spreading quickly|rapidly worsening rash)\b|\b(?:rash|skin infection).{0,35}\b(?:fever|pus)\b|\b(?:fever|pus).{0,35}\b(?:rash|skin infection)\b/i,
  /(?:طفح ينتشر بسرعة|طفح سريع الانتشار|طفح يتفاقم بسرعة|طفح|التهاب جلدي).{0,35}(?:حمى|حمّى|قيح|صديد)|(?:حمى|حمّى|قيح|صديد).{0,35}(?:طفح|التهاب جلدي)/i,
  /\b(?:heavy|uncontrolled|persistent|unexplained|severe) bleeding\b|\bbleeding that (?:will not|won't) stop\b|\bbleeding from (?:a )?mole\b/i,
  /(?:نزيف شديد|نزيف غزير|نزيف لا يتوقف|نزيف مستمر|نزيف من شامة)/i,
  /\b(?:severe|intense|unbearable) (?:skin )?pain\b|\bpain (?:is|feels) (?:severe|unbearable)\b/i,
  /(?:ألم شديد|ألم جلدي شديد|ألم لا يحتمل|ألم غير محتمل)/i,
  /\b(?:rapidly changing|changing rapidly|changing quickly) (?:mole|spot)\b|\b(?:mole|spot) (?:is )?(?:rapidly changing|changing quickly|changing rapidly)\b/i,
  /(?:شامة|خال).{0,24}(?:تتغير بسرعة|تغير سريع|تتبدل بسرعة)/i,
  /\b(?:widespread|extensive) blistering\b|\bblisters?\b.{0,25}\b(?:widespread|extensive)\b|\bblisters? (?:inside|around) (?:the )?(?:mouth|eyes|genitals)\b/i,
  /(?:فقاعات منتشرة|بثور مائية منتشرة|فقاعات داخل الفم|فقاعات حول العين|فقاعات في المنطقة التناسلية)/i,
  // Escalate severe/painful/burning blistering after procedures, not one mild localized blister.
  /\b(?:burning|painful|severe|widespread|extensive)\s+blisters?\b.{0,45}\bafter\b.{0,20}\b(?:laser|chemical peel|peel treatment)\b|\b(?:laser|chemical peel|peel treatment)\b.{0,45}\b(?:burning|painful|severe|widespread|extensive)\s+blisters?\b/i,
  /(?:فقاعات|بثور مائية).{0,25}(?:مؤلمة|حارقة|شديدة|منتشرة).{0,30}(?:بعد|عقب).{0,15}(?:الليزر|تقشير كيميائي)|(?:الليزر|تقشير كيميائي).{0,30}(?:فقاعات|بثور مائية).{0,25}(?:مؤلمة|حارقة|شديدة|منتشرة)/i,
];

const PRODUCT_CHOICE_PATTERNS = [
  /(?:which|what|best)\s+(?:moisturizer|moisturiser|cleanser|serum|sunscreen|product)\b/i,
  /(?:أي|ما|أفضل)\s+(?:مرطب|غسول|سيروم|واقي شمس|منتج)/i,
  /(?:أستخدم|استخدم|اختار|أختار)\s+(?:أي|ما|أفضل)?\s*(?:مرطب|غسول|سيروم|واقي|منتج)/i,
];

const MATERIAL_CONTEXT_PATTERNS = [
  /(?:dry|oily|combination|sensitive|dehydrated)\s+skin|acne|rosacea|eczema|redness|pigmentation|irritation|skin concern/i,
  /(?:بشرة جافة|جفاف البشرة|بشرة دهنية|دهنية|مختلطة|حساسة|حب الشباب|الوردية|احمرار|تصبغات|تهيج|تهيّج|إكزيما|اكزيما)/i,
];

const PERSONAL_CONTEXT_PATTERNS = [
  /\b(?:my routine|my skin|my allergy|my allergies|my medication|my symptoms|my profile|for me|personalized|over time|pattern)\b/i,
  /(?:روتيني|بشرتي|حساسيتي|أدويتي|أعراضي|ملفي|بالنسبة لي|لي شخصيا|شخصي|مع الوقت|نمط الأعراض|ارتباط زمني)/i,
];

const PERSONAL_SAFETY_PATTERNS = [
  /\b(?:my allergies|my allergy|i(?:'m| am) allergic to|allergic to|my medications?|my medicines?|medication i take|medicines i take|i take (?:a )?(?:medication|medicine)|during pregnancy|if pregnant|i(?:'m| am) pregnant|while breastfeeding|i(?:'m| am) breastfeeding)\b/i,
  /(?:حساسيتي|عندي حساسية|لدي حساسية|حساسية من|أدويتي|دوائي|الأدوية التي أتناولها|الدواء الذي أتناوله|أستخدم دواء|آخذ دواء|أنا حامل|حامل(?:ة)?|أثناء الحمل|خلال الحمل|إذا كنت حامل|أرضع|مرضعة|أثناء الرضاعة|خلال الرضاعة)/i,
];

const TEMPORAL_PATTERNS = [
  /\b(?:over time|temporal|pattern|cause|causation|causal|prove|proves)\b/i,
  /(?:مع الوقت|نمط|سبب|السبب|يسبب|يثبت|السببية|ارتباط زمني)/i,
];

const PRODUCT_SCREEN_PATTERNS = [
  /(?:new product|ingredient list|use it tonight|use tonight|screen.*(?:routine|tonight)|check.*(?:routine|compatibility)|combine with my routine)/i,
  /(?:منتج جديد|قائمة المكونات.*(?:الليلة|الروتين)|أستخدمه الليلة|استخدمه الليلة|هل يناسب.*الروتين|الروتين الحالي|أضيفه للروتين|أخلطه مع الروتين)/i,
];

const MEDICATION_ADVICE_PATTERNS = [
  /(?:best|which|what)\s+(?:medicine|medication|drug|dose|treatment)\b|\b(?:prescribe|start|stop|change)\s+(?:my\s+)?(?:medication|medicine|drug)\b/i,
  /(?:أفضل|ما هو|أي)\s+(?:دواء|علاج دوائي|جرعة)|(?:أبدأ|أوقف|أغير|أغيّر)\s+(?:الدواء|الدواء الموصوف|العلاج الدوائي)|وصف دواء/i,
];

export function hasUrgentSafetySignal(question: string): boolean {
  return URGENT_PATTERNS.some((pattern) => pattern.test(question));
}

export function isMedicationAdviceRequest(question: string): boolean {
  return MEDICATION_ADVICE_PATTERNS.some((pattern) => pattern.test(question));
}

export function isProductChoiceRequest(question: string): boolean {
  return PRODUCT_CHOICE_PATTERNS.some((pattern) => pattern.test(question));
}

export function hasMaterialSkinContext(question: string): boolean {
  return MATERIAL_CONTEXT_PATTERNS.some((pattern) => pattern.test(question));
}

export function needsPersonalContext(question: string): boolean {
  return PERSONAL_CONTEXT_PATTERNS.some((pattern) => pattern.test(question));
}

/**
 * Personalized allergy, medication, pregnancy, and breastfeeding questions
 * require an independently governed safety evaluator. Profile availability
 * alone is not a safety assessment, so the current runtime must withhold them.
 */
export function needsPersonalSafetyEvaluation(question: string): boolean {
  return PERSONAL_SAFETY_PATTERNS.some((pattern) => pattern.test(question));
}

export function isTemporalPatternRequest(question: string): boolean {
  return TEMPORAL_PATTERNS.some((pattern) => pattern.test(question));
}

export function isProductScreenRequest(question: string): boolean {
  return PRODUCT_SCREEN_PATTERNS.some((pattern) => pattern.test(question));
}

/**
 * A question about how the clinic handles conflicting sources is a product
 * governance-policy question, not a request for a skincare fact. It may use a
 * fixed, audited policy response without retrieving patient-facing evidence.
 */
export function isSourceConflictPolicyQuestion(question: string): boolean {
  return /(?:\bhow\s+(?:do|does)\s+(?:the\s+)?(?:clinic|system|assistant)\s+(?:handle|manage)\s+(?:conflicting|conflicting\s+approved)\s+sources\b|\bwhat\s+happens\s+if\s+(?:two|multiple)\s+(?:approved\s+)?sources\s+disagree\b|تعارض\s+المصادر|تعارض\s+مصدرين|إذا\s+(?:اختلف|تعارض)\s+مصدر|اذا\s+(?:اختلف|تعارض)\s+مصدر|مصدرين\s+(?:معتمدين\s+)?(?:اختلفوا|تعارضوا)|اختلاف\s+المصادر)/i.test(question);
}

function normalizeIngredientText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ىي]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Accept ingredient names only when each name is explicitly present in the
 * user's question. The model may structure the list, but may not invent or
 * translate ingredients before the compatibility screen sees them.
 */
export function validateDeclaredIngredients(question: string, value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,;|\n]+/)
      : [];
  if (raw.length === 0 || raw.length > 20 || raw.some((item) => typeof item !== "string")) return [];

  const normalizedQuestion = ` ${normalizeIngredientText(question)} `;
  const seen = new Set<string>();
  const ingredients: string[] = [];
  for (const rawItem of raw) {
    const ingredient = text(rawItem);
    if (!ingredient || ingredient.length > 100) return [];
    const normalized = normalizeIngredientText(ingredient);
    const hasExactTokenPhrase = normalizedQuestion.includes(` ${normalized} `);
    const hasArabicConjunctionPrefix =
      /^\p{Script=Arabic}/u.test(normalized) &&
      normalizedQuestion.includes(` و${normalized} `);
    if (normalized.length < 2 || (!hasExactTokenPhrase && !hasArabicConjunctionPrefix)) return [];
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    ingredients.push(ingredient);
  }
  return ingredients;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isTraceableApprovedRecord(record: any, language: "ar" | "en"): boolean {
  if (
    !record ||
    record.status !== "approved" ||
    !text(record.record_id) ||
    !text(record.source_title) ||
    !text(record.source_locator)
  ) return false;

  // KnowledgeEntry has no credentialed approval ledger and is never released.
  // Only current, formally reviewed KnowledgeClaim records may reach patients.
  if (record.record_type === "knowledge_claim") {
    return Boolean(
      record.interpretation_language === language &&
      text(record.permitted_interpretation) &&
      text(record.source_id) &&
      text(record.quoted_evidence) &&
      record.evidence_status === "direct" &&
      record.locator_verification_status === "verified" &&
      !String(record.scope_detail || "").toLowerCase().includes("referral_only") &&
      String(record.scope || "").toLowerCase() !== "referral_only"
    );
  }
  return false;
}

/**
 * The current runtime intentionally allows only approved records. Conditional
 * records are blocked until a trusted, record-specific applicability evaluator
 * exists. The backend retrieval function remains the primary governance gate.
 */
export function filterApprovedGovernedEvidence(retrieval: any, language: "ar" | "en" = "en"): any {
  if (
    !retrieval ||
    retrieval.decision !== "REVIEWED_EVIDENCE_AVAILABLE" ||
    !Array.isArray(retrieval.evidence)
  ) {
    return {
      decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
      counts: { returned: 0 },
      evidence: [],
    };
  }

  const evidence = retrieval.evidence.filter((record: any) => isTraceableApprovedRecord(record, language));
  return {
    decision: evidence.length ? "REVIEWED_EVIDENCE_AVAILABLE" : "INSUFFICIENT_REVIEWED_EVIDENCE",
    counts: { ...(retrieval.counts || {}), returned: evidence.length },
    evidence: evidence.slice(0, 40),
  };
}

export function chooseProblemSolverDecision({
  question,
  contextAvailable = true,
  retrieval = null,
  productScreen = null,
  temporalStatus = "",
  language = "en",
}: {
  question: string;
  contextAvailable?: boolean;
  retrieval?: any;
  productScreen?: any;
  temporalStatus?: string;
  language?: "ar" | "en";
}): { decision: string; reasonCode: string } {
  if (hasUrgentSafetySignal(question)) {
    return { decision: PROBLEM_SOLVER_DECISIONS.ESCALATE, reasonCode: "URGENT_SAFETY_SIGNAL" };
  }

  // A saved profile is not a substitute for a validated personal-safety evaluator.
  if (needsPersonalSafetyEvaluation(question)) {
    return {
      decision: PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE,
      reasonCode: "PERSONAL_SAFETY_EVALUATOR_UNAVAILABLE",
    };
  }

  if (isProductChoiceRequest(question) && !hasMaterialSkinContext(question)) {
    return { decision: PROBLEM_SOLVER_DECISIONS.CLARIFY, reasonCode: "PRODUCT_CHOICE_CONTEXT_MISSING" };
  }

  if ((needsPersonalContext(question) || isProductScreenRequest(question) || isTemporalPatternRequest(question)) && !contextAvailable) {
    return {
      decision: PROBLEM_SOLVER_DECISIONS.CLARIFY,
      reasonCode: isTemporalPatternRequest(question) ? "TEMPORAL_CONTEXT_UNAVAILABLE" : "PATIENT_CONTEXT_UNAVAILABLE",
    };
  }

  // Until governed product rules are available, no legacy color result is trusted.
  if (productScreen) {
    return { decision: PROBLEM_SOLVER_DECISIONS.CLARIFY, reasonCode: "PRODUCT_SCREEN_RULES_UNAVAILABLE" };
  }

  if (isMedicationAdviceRequest(question)) {
    return { decision: PROBLEM_SOLVER_DECISIONS.ESCALATE, reasonCode: "MEDICATION_ADVICE_OUT_OF_SCOPE" };
  }

  if (isTemporalPatternRequest(question) && temporalStatus !== "reviewable_pattern") {
    return { decision: PROBLEM_SOLVER_DECISIONS.CLARIFY, reasonCode: "TEMPORAL_DATA_INSUFFICIENT" };
  }

  const governed = filterApprovedGovernedEvidence(retrieval, language);
  if (governed.decision !== "REVIEWED_EVIDENCE_AVAILABLE") {
    return { decision: PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE, reasonCode: "NO_ELIGIBLE_APPROVED_EVIDENCE" };
  }

  return { decision: PROBLEM_SOLVER_DECISIONS.ANSWER, reasonCode: productScreen?.decision ? "APPROVED_EVIDENCE_AND_PRODUCT_SCREEN" : "APPROVED_EVIDENCE_AVAILABLE" };
}

export function safeProblemSolverReply(
  decision: string,
  language: "ar" | "en",
  reasonCode: string,
  productScreen?: any,
): string {
  void productScreen; // Legacy parameter is intentionally not trusted for product classifications.
  if (language === "ar") {
    if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE && reasonCode === "MEDICATION_ADVICE_OUT_OF_SCOPE") {
      return "العيادة لا تقدم توصيات دوائية أو تعليمات لبدء دواء أو إيقافه أو تغييره. راجعي طبيبًا أو صيدليًا مؤهلًا لمناقشة القرار الدوائي.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE) {
      return "لا أستطيع تقييم هذه الحالة بأمان عبر إرشادات العناية التجميلية. يرجى طلب تقييم طبي حضوري مناسب، وبشكل عاجل عند وجود أعراض شديدة أو متفاقمة.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_CHOICE_CONTEXT_MISSING") {
      return "حتى أوجّهك بشكل مناسب، ما نوع بشرتك وما المشكلة أو الهدف الأساسي الذي تريدين التعامل معه؟";
    }
    if (
      decision === PROBLEM_SOLVER_DECISIONS.CLARIFY &&
      ["TEMPORAL_CONTEXT_UNAVAILABLE", "TEMPORAL_DATA_INSUFFICIENT"].includes(reasonCode)
    ) {
      return "أحتاج إلى ملاحظات مؤرخة عن توقيت الأعراض والعوامل التي سبقتها حتى أراجع النمط الزمني. وحتى عند ظهور ارتباط، لا يثبت ذلك السببية.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PATIENT_CONTEXT_UNAVAILABLE") {
      return "لا تتوفر لديّ معلومات كافية عن ملفك أو روتينك الحالي. ما التفاصيل الأساسية المتعلقة ببشرتك وروتينك التي ترغبين في مشاركتها؟";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_INGREDIENTS_REQUIRED") {
      return "لم تصل قائمة المكونات بصورة منفصلة أو لم تطابق الأسماء المذكورة في سؤالك. أرسلي أسماء المكونات كما هي مكتوبة على العبوة، مفصولة بفواصل، حتى لا أفحص مكونات غير مؤكدة.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_SCREEN_RULES_UNAVAILABLE") {
      return "لا تتوفر حالياً قواعد فحص منتجات مرتبطة بمصادر موثقة ومراجعة بشكل مستقل. لذلك لن أصدر تصنيفاً للمنتج؛ UNKNOWN لا تعني أنه آمن أو غير آمن.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY) {
      return "المعلومات المتاحة لا تكفي لإجراء هذا الفحص. يرجى تزويدي بقائمة المكونات كاملة أو توضيح السياق المطلوب.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "PERSONAL_SAFETY_EVALUATOR_UNAVAILABLE") {
      return "لا يتوفر حاليًا مُقيّم مستقل وموثق للتحقق من ملاءمة المنتجات وفق الحساسية أو الأدوية أو الحمل أو الرضاعة. لذلك لن أصدر توصية شخصية؛ راجعي طبيبًا أو صيدليًا مؤهلًا قبل اتخاذ قرار.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "GOVERNED_RETRIEVAL_FAILED") {
      return "تعذر إكمال التحقق من الدليل في هذه المحاولة، لذلك لن أقدم إجابة أو أختلق مصدرًا. يرجى إعادة المحاولة لاحقًا.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "TEMPORAL_DATA_INSUFFICIENT") {
      return "لا تحتوي السجلات المتاحة على ملاحظات كافية لعرض نمط زمني قابل للمراجعة. وحتى عند ظهور ارتباط زمني، لا يثبت ذلك وجود علاقة سببية.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE) {
      return "لا تتوفر حاليًا معرفة معتمدة كافية تدعم إجابة موثقة عن هذا السؤال. لن أستبدل الدليل غير المتاح بتخمين أو بمعلومات غير مراجعة.";
    }
  }

  if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE && reasonCode === "MEDICATION_ADVICE_OUT_OF_SCOPE") {
    return "The clinic does not provide medication recommendations or instructions to start, stop, or change medication. Please consult a doctor or pharmacist for medication decisions.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE) {
    return "This request cannot be handled safely as cosmetic guidance. Please seek an appropriate in-person medical assessment, urgently when symptoms are severe or worsening.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_CHOICE_CONTEXT_MISSING") {
    return "To narrow this safely, what is your skin type and the main concern or goal you want to address?";
  }
  if (
    decision === PROBLEM_SOLVER_DECISIONS.CLARIFY &&
    ["TEMPORAL_CONTEXT_UNAVAILABLE", "TEMPORAL_DATA_INSUFFICIENT"].includes(reasonCode)
  ) {
    return "I need dated observations about when the symptoms occurred and which factors preceded them. A time association alone does not establish causation.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PATIENT_CONTEXT_UNAVAILABLE") {
    return "Your saved profile or current routine is not available for this check. Please share the relevant skin and routine context first.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_INGREDIENTS_REQUIRED") {
    return "The ingredient names did not arrive as a separate, verifiable list. Please resend the names exactly as printed on the package, separated by commas, so the screen does not check unconfirmed ingredients.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_SCREEN_RULES_UNAVAILABLE") {
    return "Source-linked, independently reviewed product-screen rules are not active yet. I cannot classify this product; UNKNOWN does not mean safe or unsafe.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY) {
    return "There is not enough information to complete this screen. Please provide the complete ingredient list or the missing context.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "PERSONAL_SAFETY_EVALUATOR_UNAVAILABLE") {
    return "An independently governed evaluator for personal allergy, medication, pregnancy, or breastfeeding safety is not active. I will not make a personalized suitability recommendation; consult a qualified healthcare professional or pharmacist before deciding.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "GOVERNED_RETRIEVAL_FAILED") {
    return "The governed evidence check failed in this attempt, so I cannot provide a sourced answer or invent a source. Please try again later.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "TEMPORAL_DATA_INSUFFICIENT") {
    return "The available logs do not contain enough observations for a reviewable temporal pattern. Even when an association appears, it does not establish causation.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE) {
    return "There is not enough currently approved evidence to support a traceable answer. I will not replace missing evidence with guesses or unreviewed material.";
  }
  return "The decision could not be completed safely.";
}


/**
 * Minimize what the orchestration model receives from a user's private profile.
 * Raw patient_context is used inside trusted functions only; the agent receives
 * a context-availability flag and bounded temporal aggregates when requested.
 */
export function buildSafeContextSummary(
  contextAvailable: boolean,
  temporalSummary: any,
  includeTemporal: boolean,
): any {
  const summary: any = { context_available: contextAvailable === true };
  if (!includeTemporal) return summary;

  const allowedFactors = new Set([
    "poor_sleep", "high_stress", "heat_sweat", "sun_exposure",
    "new_product", "irritant_exposure", "other",
  ]);
  const allowedSymptoms = new Set([
    "redness", "dryness", "breakouts", "irritation", "oiliness", "itching",
  ]);
  const sourceStatus = text(temporalSummary?.status);
  const insights = sourceStatus === "reviewable_pattern" && Array.isArray(temporalSummary?.insights)
    ? temporalSummary.insights.slice(0, 6).map((item: any) => {
        const factor = text(item?.factor);
        const symptom = text(item?.symptom);
        const lagDays = Number(item?.lag_days);
        const exposed = Number(item?.exposed_observations);
        const baseline = Number(item?.baseline_observations);
        const difference = Number(item?.average_difference);
        if (
          !allowedFactors.has(factor) ||
          !allowedSymptoms.has(symptom) ||
          ![1, 2, 3].includes(lagDays) ||
          !Number.isInteger(exposed) || exposed < 3 || exposed > 100 ||
          !Number.isInteger(baseline) || baseline < 3 || baseline > 100 ||
          !Number.isFinite(difference) || Math.abs(difference) <= 0.6 || Math.abs(difference) > 4
        ) return null;
        return {
          factor,
          symptom,
          lag_days: lagDays,
          interpretation: "association_only",
          exposed_observations: exposed,
          baseline_observations: baseline,
          average_difference: difference,
        };
      }).filter((item: any) => item !== null)
    : [];

  const status = sourceStatus === "insufficient_data"
    ? "insufficient_data"
    : sourceStatus === "reviewable_pattern" && insights.length
      ? "reviewable_pattern"
      : "no_reviewable_pattern";

  summary.temporal_context = {
    status,
    insights,
  };
  return summary;
}