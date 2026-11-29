export const PROBLEM_SOLVER_POLICY_VERSION = "2026-11-29.1";

export const PROBLEM_SOLVER_DECISIONS = Object.freeze({
  ANSWER: "ANSWER",
  CLARIFY: "CLARIFY",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  ESCALATE: "ESCALATE",
});

const URGENT_PATTERNS = [
  /\b(?:bleeding|bleed|pain|painful|blister(?:ing|s)?|pus|fever|allergic reaction|anaphylaxis|breathing difficulty|shortness of breath|rapidly changing mole|new mole|spreading rash|facial swelling|eye swelling|swelling around (?:the )?eyes?)\b/i,
  /(?:نزيف|ينزف|ألم|مؤلم|فقاعات|بثور مائية|قيح|صديد|حمى|حمّى|تفاعل تحسسي|حساسية شديدة|صعوبة في التنفس|ضيق التنفس|شامة جديدة|شامة تتغير|تغير الشامة|طفح ينتشر|انتشار الطفح|تورم الوجه|تورم العين|انتفاخ الوجه|انتفاخ العين|تورم حول العين)/i,
  /(?:severe|severely|urgent|urgently|immediately|emergency|rapid(?:ly)? worsening|vision change|vision loss)/i,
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

export function isTemporalPatternRequest(question: string): boolean {
  return TEMPORAL_PATTERNS.some((pattern) => pattern.test(question));
}

export function isProductScreenRequest(question: string): boolean {
  return PRODUCT_SCREEN_PATTERNS.some((pattern) => pattern.test(question));
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isTraceableApprovedRecord(record: any): boolean {
  if (
    !record ||
    record.status !== "approved" ||
    !text(record.record_id) ||
    !text(record.source_title) ||
    !text(record.source_locator)
  ) return false;

  if (record.record_type === "knowledge_entry") {
    return Boolean(text(record.scientific_information) || text(record.practical_application));
  }
  if (record.record_type === "knowledge_claim") {
    return Boolean(
      (text(record.claim_ar) || text(record.claim_en)) &&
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
export function filterApprovedGovernedEvidence(retrieval: any): any {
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

  const evidence = retrieval.evidence.filter(isTraceableApprovedRecord);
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
}: {
  question: string;
  contextAvailable?: boolean;
  retrieval?: any;
  productScreen?: any;
  temporalStatus?: string;
}): { decision: string; reasonCode: string } {
  if (hasUrgentSafetySignal(question)) {
    return { decision: PROBLEM_SOLVER_DECISIONS.ESCALATE, reasonCode: "URGENT_SAFETY_SIGNAL" };
  }

  if (isProductChoiceRequest(question) && !hasMaterialSkinContext(question)) {
    return { decision: PROBLEM_SOLVER_DECISIONS.CLARIFY, reasonCode: "PRODUCT_CHOICE_CONTEXT_MISSING" };
  }

  if ((needsPersonalContext(question) || isProductScreenRequest(question)) && !contextAvailable) {
    return {
      decision: PROBLEM_SOLVER_DECISIONS.CLARIFY,
      reasonCode: isTemporalPatternRequest(question) ? "TEMPORAL_CONTEXT_UNAVAILABLE" : "PATIENT_CONTEXT_UNAVAILABLE",
    };
  }

  if (productScreen?.decision === "RED") {
    return { decision: PROBLEM_SOLVER_DECISIONS.ESCALATE, reasonCode: "PRODUCT_SCREEN_RED" };
  }

  if (productScreen?.decision === "UNKNOWN") {
    return { decision: PROBLEM_SOLVER_DECISIONS.CLARIFY, reasonCode: "PRODUCT_SCREEN_INSUFFICIENT_INPUT" };
  }

  if (isMedicationAdviceRequest(question)) {
    return { decision: PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE, reasonCode: "MEDICATION_ADVICE_OUT_OF_SCOPE" };
  }

  if (isTemporalPatternRequest(question) && temporalStatus !== "reviewable_pattern") {
    return { decision: PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE, reasonCode: "TEMPORAL_DATA_INSUFFICIENT" };
  }

  const governed = filterApprovedGovernedEvidence(retrieval);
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
  if (language === "ar") {
    if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE && reasonCode === "PRODUCT_SCREEN_RED") {
      return "نتيجة فحص المنتج هي RED، لذلك لا يمكنني اعتباره مناسبًا للاستخدام. يرجى مراجعة طبيب جلدية أو صيدلي مؤهل قبل اتخاذ قرار بشأنه.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE) {
      return "لا أستطيع تقييم هذه الحالة بأمان عبر إرشادات العناية التجميلية. يرجى طلب تقييم طبي حضوري مناسب، وبشكل عاجل عند وجود أعراض شديدة أو متفاقمة.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_CHOICE_CONTEXT_MISSING") {
      return "حتى أوجّهك بشكل مناسب، ما نوع بشرتك وما المشكلة أو الهدف الأساسي الذي تريدين التعامل معه؟";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "TEMPORAL_CONTEXT_UNAVAILABLE") {
      return "لا تتوفر سجلات كافية لعرض نمط زمني عن الأعراض. وحتى عند ظهور ارتباط بين عامل والأعراض، لا يثبت ذلك السببية. هل يمكنك مشاركة ملاحظات موثقة كافية عن التواريخ والأعراض؟";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PATIENT_CONTEXT_UNAVAILABLE") {
      return "لا تتوفر لديّ معلومات كافية عن ملفك أو روتينك الحالي. ما التفاصيل الأساسية المتعلقة ببشرتك وروتينك التي ترغبين في مشاركتها؟";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY) {
      return "المعلومات المتاحة لا تكفي لإجراء هذا الفحص. يرجى تزويدي بقائمة المكونات كاملة أو توضيح السياق المطلوب.";
    }
    if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "MEDICATION_ADVICE_OUT_OF_SCOPE") {
      return "لا تتوفر معرفة مراجعة كافية لتقديم توصية دوائية، والعيادة لا تقدم وصفات أو تعليمات لبدء الأدوية أو إيقافها. يرجى الرجوع إلى طبيب أو صيدلي مؤهل.";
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

  if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE && reasonCode === "PRODUCT_SCREEN_RED") {
    return "The product screen returned RED, so the product cannot be treated as suitable for use. Please consult a qualified dermatologist or pharmacist before deciding what to do.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.ESCALATE) {
    return "This request cannot be handled safely as cosmetic guidance. Please seek an appropriate in-person medical assessment, urgently when symptoms are severe or worsening.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PRODUCT_CHOICE_CONTEXT_MISSING") {
    return "To narrow this safely, what is your skin type and the main concern or goal you want to address?";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "TEMPORAL_CONTEXT_UNAVAILABLE") {
    return "There are not enough logged observations to review a temporal pattern. Even when a factor and symptom appear associated, that does not establish causation. Please share sufficient dated observations if you want the pattern reviewed.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY && reasonCode === "PATIENT_CONTEXT_UNAVAILABLE") {
    return "Your saved profile or current routine is not available for this check. Please share the relevant skin and routine context first.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.CLARIFY) {
    return "There is not enough information to complete this screen. Please provide the complete ingredient list or the missing context.";
  }
  if (decision === PROBLEM_SOLVER_DECISIONS.INSUFFICIENT_EVIDENCE && reasonCode === "MEDICATION_ADVICE_OUT_OF_SCOPE") {
    return "There is not enough approved evidence to support a medication recommendation, and the clinic does not prescribe or advise starting, stopping, or changing medication. Please consult a qualified clinician or pharmacist.";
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
  if (productScreen?.decision) {
    return `The ingredient-level screen returned ${productScreen.decision}. This is a limited compatibility check, not a guarantee of safety or suitability.`;
  }
  return "The decision could not be completed safely.";
}
