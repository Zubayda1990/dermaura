// Zabella Agent Decision Contract
export const AGENT_DECISIONS = Object.freeze({
  ANSWER: "ANSWER",
  CLARIFY: "CLARIFY",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  ESCALATE: "ESCALATE",
});
export const AGENT_DECISION_META = Object.freeze({
  ANSWER: { label: "ANSWER", ar: "إجابة", en: "Answer", severity: "success" },
  CLARIFY: { label: "CLARIFY", ar: "استيضاح", en: "Clarify", severity: "warning" },
  INSUFFICIENT_EVIDENCE: { label: "INSUFFICIENT EVIDENCE", ar: "الدليل غير كافٍ", en: "Insufficient evidence", severity: "danger" },
  ESCALATE: { label: "ESCALATE", ar: "إحالة", en: "Escalate", severity: "danger" },
});
export const AGENT_TRACE_STAGES = Object.freeze([
  { key: "UNDERSTAND", ar: "فهم السؤال", en: "Understand", detailAr: "تحديد الهدف والسياق والنطاق.", detailEn: "Identify goal, context, and scope." },
  { key: "RETRIEVE", ar: "استرجاع الدليل", en: "Retrieve", detailAr: "البحث داخل المعرفة المسموح بها.", detailEn: "Retrieve from permitted knowledge." },
  { key: "VERIFY", ar: "التحقق", en: "Verify", detailAr: "فحص حالة المراجعة والقيود.", detailEn: "Check review status and constraints." },
  { key: "DECIDE", ar: "القرار", en: "Decide", detailAr: "اختيار مسار الاستجابة.", detailEn: "Choose the response path." },
  { key: "RESPOND", ar: "الاستجابة", en: "Respond", detailAr: "إجابة، استيضاح، امتناع، أو إحالة.", detailEn: "Answer, clarify, withhold, or escalate." },
  { key: "TRACE", ar: "التتبع", en: "Trace", detailAr: "تسجيل مسار القرار ومصدره.", detailEn: "Record the decision path and trace." },
]);
export function makeTraceId(prefix = "ZGL") {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}
