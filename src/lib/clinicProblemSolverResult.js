const ALLOWED_DECISIONS = new Set(["ANSWER", "CLARIFY", "INSUFFICIENT_EVIDENCE", "ESCALATE"]);

function cleanText(value) {
  return String(value ?? "")
    .replace(/\\[object Object\\]/g, " ")
    .replace(/[ \\t]+\\n/g, "\\n")
    .replace(/\\n{3,}/g, "\\n\\n")
    .trim();
}

function hasText(value) {
  return typeof value === "string" && Boolean(value.trim());
}

function isApprovedEvidenceItem(item) {
  if (
    !item ||
    item.status !== "approved" ||
    !hasText(item.record_id) ||
    !hasText(item.source_title) ||
    !hasText(item.source_locator)
  ) return false;

  if (item.record_type === "knowledge_entry") {
    return hasText(item.scientific_information) || hasText(item.practical_application);
  }

  if (item.record_type === "knowledge_claim") {
    return Boolean(
      (hasText(item.claim_ar) || hasText(item.claim_en)) &&
      hasText(item.permitted_interpretation) &&
      hasText(item.source_id) &&
      hasText(item.quoted_evidence) &&
      item.evidence_status === "direct" &&
      item.locator_verification_status === "verified" &&
      String(item.scope || "").toLowerCase() !== "referral_only" &&
      !String(item.scope_detail || "").toLowerCase().includes("referral_only")
    );
  }

  return false;
}

/**
 * Client-side release check. The backend is the primary policy boundary;
 * the UI independently refuses malformed, untraceable, or unapproved answers.
 */
export function isCentralProblemSolverResult(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (Object.prototype.hasOwnProperty.call(value, "product_screen")) return false;

  if (
    !ALLOWED_DECISIONS.has(String(value.decision || "")) ||
    !hasText(value.trace_id) ||
    !hasText(value.policy_version)
  ) return false;

  if (value.decision !== "ANSWER") return hasText(value.safe_reply);

  // A fixed governance-policy explanation is the only non-evidence ANSWER
  // allowed. It is explicitly scoped, audit-gated, and cannot carry evidence.
  if (value.reason_code === "SOURCE_CONFLICT_POLICY_EXPLANATION") {
    return Boolean(
      value.audit_committed === true &&
      value.retrieval_decision === "NOT_RUN" &&
      Array.isArray(value.evidence) &&
      value.evidence.length === 0 &&
      hasText(value.safe_reply)
    );
  }

  return Boolean(
    value.audit_committed === true &&
    value.retrieval_decision === "REVIEWED_EVIDENCE_AVAILABLE" &&
    Array.isArray(value.evidence) &&
    value.evidence.length > 0 &&
    value.evidence.every(isApprovedEvidenceItem)
  );
}

function formatEvidenceItem(item, ar) {
  let statement = "";
  const notes = [];

  if (item.record_type === "knowledge_entry") {
    statement = cleanText(item.scientific_information || item.practical_application);
    const topic = cleanText(item.topic);
    if (topic && statement) statement = `**${topic}:** ${statement}`;
    const warning = cleanText(item.safety_warnings);
    if (warning) notes.push(ar ? `تنبيه مسجل: ${warning}` : `Recorded safety note: ${warning}`);
  } else if (item.record_type === "knowledge_claim") {
    // The permitted interpretation is the release boundary; broader claim
    // wording is never substituted for it.
    statement = cleanText(item.permitted_interpretation);
    const limitations = Array.isArray(item.limitations)
      ? item.limitations.map(cleanText).filter(Boolean)
      : [];
    if (limitations.length) {
      notes.push(ar
        ? `القيود المسجلة: ${limitations.join("؛ ")}`
        : `Recorded limitations: ${limitations.join("; ")}`);
    }
    const appliesOnlyWhen = cleanText(item.applies_only_when);
    if (appliesOnlyWhen) {
      notes.push(ar
        ? `ينطبق فقط عند: ${appliesOnlyWhen}`
        : `Applies only when: ${appliesOnlyWhen}`);
    }
  }

  if (!statement) return "";
  const citation = ar
    ? `المصدر: ${cleanText(item.record_id)} — ${cleanText(item.source_title)}، ${cleanText(item.source_locator)} (الحالة: approved)`
    : `Source: ${cleanText(item.record_id)} — ${cleanText(item.source_title)}, ${cleanText(item.source_locator)} (status: approved)`;
  return [statement, ...notes, citation].join("\\n\\n");
}

const CONFLICT_QUESTION = /(?:\\bconflict\\b|\\bdisagree(?:ment|d)?\\b|\\bdiffer(?:ence|ent)\\b|تعارض|متعارض|اختلف|اختلاف|مختلف)/i;

/**
 * Produces patient-facing copy exclusively from the validated deterministic
 * result. No free-form model completion is accepted as the answer.
 */
export function formatClinicProblemSolverReply(result, language = "en", question = "") {
  const ar = String(language || "").toLowerCase().startsWith("ar");
  const withheld = ar
    ? "تم حجب الرد لأن نتيجة التحقق لا تحتوي على دليل معتمد وقابل للتتبع."
    : "The response was withheld because the verification result does not contain approved, traceable evidence.";

  if (!isCentralProblemSolverResult(result)) return withheld;
  if (result.decision !== "ANSWER") return cleanText(result.safe_reply) || withheld;
  if (result.reason_code === "SOURCE_CONFLICT_POLICY_EXPLANATION") {
    return cleanText(result.safe_reply) || withheld;
  }

  const blocks = result.evidence.slice(0, 6).map((item) => formatEvidenceItem(item, ar));
  if (!blocks.length || blocks.some((block) => !block)) return withheld;

  const output = [
    ar
      ? "المعلومات التالية مستندة إلى السجلات المعتمدة المتاحة:"
      : "The following information is based on the available approved records:",
    ...blocks,
  ];

  if (CONFLICT_QUESTION.test(String(question || ""))) {
    output.push(ar
      ? "بشأن اختلاف المصادر: أعرض السجلات المعتمدة كلٌّ على حدة، ولا يحسم النظام التعارض أو يرجّح مصدراً على آخر من دون مراجعة موثقة."
      : "Regarding source disagreement: the approved records are presented separately. The system does not resolve the conflict or prefer one source over another without documented review.");
  }

  const temporal = result.context_summary?.temporal_context;
  if (temporal?.status === "reviewable_pattern" && Array.isArray(temporal.insights)) {
    const insights = temporal.insights.slice(0, 4).map((item) => {
      const factor = cleanText(item?.factor);
      const lag = Number(item?.lag_days);
      if (!factor) return "";
      return Number.isFinite(lag) && lag > 0
        ? (ar ? `${factor} (فاصل زمني ${lag} يومًا)` : `${factor} (time lag: ${lag} days)`)
        : factor;
    }).filter(Boolean);
    if (insights.length) {
      output.push(ar
        ? `ملاحظات زمنية مرتبطة: ${insights.join("؛ ")}. هذا ارتباط وصفي فقط ولا يثبت السببية.`
        : `Observed temporal associations: ${insights.join("; ")}. These are descriptive associations only and do not establish causation.`);
    }
  }

  output.push(ar
    ? "هذه معلومات تثقيفية عامة وليست تشخيصًا أو خطة علاج."
    : "This is general educational information, not a diagnosis or treatment plan.");
  return output.join("\\n\\n");
}
