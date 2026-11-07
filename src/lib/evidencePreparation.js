// Labels for the evidence-preparation register. Read-only formatting only:
// nothing here classifies readiness, approves, or re-routes a claim.

export const STATUS_META = {
  direct_evidence_found: {
    en: "Direct evidence found",
    ar: "وُجد دليل مباشر",
    tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  partial_evidence_found: {
    en: "Partial evidence only",
    ar: "دليل جزئي فقط",
    tone: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  not_found_in_current_file: {
    en: "Not found in current file",
    ar: "غير موجود في الملف الحالي",
    tone: "border-destructive/25 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
};

export const LOCATOR_META = {
  locator_verified: { en: "Locator verified", ar: "المحدد متحقَّق" },
  locator_corrected: { en: "Locator corrected", ar: "المحدد مصحَّح" },
  locator_unverified: { en: "Locator unverified", ar: "المحدد غير متحقَّق" },
};

export const STRENGTH_META = {
  direct: { en: "Direct", ar: "مباشر" },
  partial: { en: "Partial", ar: "جزئي" },
  not_found: { en: "Not found", ar: "غير موجود" },
};

export const statusMeta = (key) => STATUS_META[key] || STATUS_META.not_found_in_current_file;
export const locatorLabel = (key, isAr) => {
  const meta = LOCATOR_META[key];
  return meta ? (isAr ? meta.ar : meta.en) : key;
};
export const strengthLabel = (key, isAr) => {
  const meta = STRENGTH_META[key];
  return meta ? (isAr ? meta.ar : meta.en) : key;
};

export const prepCounts = (records = []) => ({
  total: records.length,
  direct: records.filter((r) => r.evidence_status === "direct_evidence_found").length,
  partial: records.filter((r) => r.evidence_status === "partial_evidence_found").length,
  notFound: records.filter((r) => r.evidence_status === "not_found_in_current_file").length,
  locatorIssues: records.filter((r) => r.locator_check === "locator_corrected" || r.locator_check === "locator_unverified").length,
});