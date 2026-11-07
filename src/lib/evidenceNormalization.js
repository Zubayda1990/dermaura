// Claim-level evidence state labels and counts for the Evidence Pack and
// Submission Readiness views. Formatting and counting only: nothing here
// approves a claim, clears a blocker or marks anything submission-ready.

export const EVIDENCE_STATE = {
  direct: {
    en: "Direct evidence",
    ar: "دليل مباشر",
    tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  partial: {
    en: "Partial evidence",
    ar: "دليل جزئي",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  not_found: {
    en: "Not found",
    ar: "غير موجود",
    tone: "border-destructive/25 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
  not_assessed: {
    en: "Not assessed",
    ar: "لم يُقيَّم",
    tone: "border-border bg-muted/60 text-muted-foreground",
    dot: "bg-muted-foreground/50",
  },
};

export const evidenceStateLabel = (key, isAr) => {
  const meta = EVIDENCE_STATE[key] || EVIDENCE_STATE.not_assessed;
  return isAr ? meta.ar : meta.en;
};

export const evidenceStateMeta = (key) => EVIDENCE_STATE[key] || EVIDENCE_STATE.not_assessed;

// Claims whose evidence was normalized against the stored Bolognia file.
export const normalizedClaims = (claims = []) =>
  (claims || []).filter(
    (claim) =>
      ["direct", "partial"].includes(claim.evidence_status) &&
      claim.evidence_provenance?.source_id === "SRC-BOLOGNIA-2024-5E"
  );

export const evidenceSummary = (claims = []) => {
  const rows = normalizedClaims(claims);
  return {
    total: rows.length,
    direct: rows.filter((row) => row.evidence_status === "direct").length,
    partial: rows.filter((row) => row.evidence_status === "partial").length,
    submissionReady: 0,
  };
};

export const SOURCE_IDENTITY_NOTE = {
  en: "Evidence was verified and prepared at claim level, but the identity of the exact stored PDF remains internally unverified. This blocker is untouched by evidence preparation: no claim here can become submission-ready until a copy with title page, copyright page, edition and ISBN is supplied and the pages re-checked against it.",
  ar: "تم التحقق من الدليل وتحضيره على مستوى الادعاء، لكن هوية ملف PDF المخزَّن بعينه لا تزال غير مثبتة داخليًا. هذا الإيقاف لم تمسّه عملية تحضير الأدلة: لا يمكن لأي ادعاء هنا أن يصبح جاهزًا للتقديم حتى توفير نسخة تحمل صفحة عنوان وحقوق وطبعة وISBN وإعادة التحقق من الصفحات مقابلها.",
};