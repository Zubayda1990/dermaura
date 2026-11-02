// Read-only presentation helpers for the Human Review Center.
// Nothing in this module writes to KnowledgeClaim or changes any claim status.

export const NOTE_SCOPES = [
  { key: "source", en: "Source verification", ar: "تحقق المصدر" },
  { key: "wording", en: "Claim wording", ar: "صياغة الادعاء" },
  { key: "clinical", en: "Clinical review", ar: "مراجعة سريرية" },
  { key: "regulatory", en: "Regulatory", ar: "تنظيمي" },
  { key: "testing", en: "Testing", ar: "اختبارات" },
  { key: "governance", en: "Governance", ar: "حوكمة" },
];

export const VERDICTS = [
  { key: "supported", en: "Source supports it", ar: "المصدر يدعمه", tone: "positive" },
  { key: "partially_supported", en: "Partially supported", ar: "مدعوم جزئيًا", tone: "caution" },
  { key: "unsupported", en: "Not supported", ar: "غير مدعوم", tone: "negative" },
  { key: "needs_more_evidence", en: "Needs more evidence", ar: "يحتاج دليلًا إضافيًا", tone: "caution" },
  { key: "abstain", en: "Abstain", ar: "امتناع", tone: "neutral" },
];

export const DISCIPLINES = [
  { key: "dermatologist", en: "Dermatologist", ar: "طبيب جلدية" },
  { key: "pharmacist", en: "Pharmacist", ar: "صيدلي" },
  { key: "cosmetic_scientist", en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  { key: "regulatory_specialist", en: "Regulatory specialist", ar: "اختصاصي تنظيمي" },
  { key: "evidence_librarian", en: "Evidence librarian", ar: "اختصاصي مصادر علمية" },
  { key: "quality_lead", en: "Quality lead", ar: "مسؤول جودة" },
  { key: "governance", en: "Governance", ar: "حوكمة" },
  { key: "other", en: "Other", ar: "أخرى" },
];

export const RISK_LEVELS = {
  critical: { en: "High risk", ar: "خطر مرتفع", className: "bg-destructive/10 text-destructive border-destructive/25" },
  high: { en: "Elevated", ar: "مرتفع", className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25" },
  moderate: { en: "Routine", ar: "اعتيادي", className: "bg-muted text-muted-foreground border-border" },
};

const TONE_CLASSES = {
  positive: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  caution: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  negative: "bg-destructive/10 text-destructive border-destructive/25",
  neutral: "bg-muted text-muted-foreground border-border",
};

export function pick(list, key, lang) {
  const item = list.find((entry) => entry.key === key);
  if (!item) return key || "—";
  return lang === "ar" ? item.ar : item.en;
}

export function verdictClasses(key) {
  const item = VERDICTS.find((entry) => entry.key === key);
  return TONE_CLASSES[item?.tone || "neutral"];
}

const DAMAGED_QUOTE = /(\*{3,})|(\[\s*\.{3}\s*\])|(\.{3}\s*$)/;
const SAFETY_TERMS =
  /(pregnan|lactat|retinoid|tretinoin|hydroquinone|steroid|corticosteroid|prescription|systemic|antibiotic|allergen|\bige\b|spf|photoprotect)/i;
const SAFETY_TERMS_AR = /(حمل|رضاع|ستيرويد|ريتينويد|وصفة|حساسية|شمس)/;

/** Data-integrity issues visible on the claim itself (read-only observations). */
export function claimIssues(claim) {
  const issues = [];
  if (!claim.source_locator) {
    issues.push({ key: "no_locator", en: "No source locator recorded", ar: "لا يوجد محدد مصدر مسجّل" });
  }
  if (!claim.quoted_evidence) {
    issues.push({ key: "no_evidence", en: "No verbatim evidence stored", ar: "لا يوجد اقتباس دليل مخزّن" });
  } else if (DAMAGED_QUOTE.test(claim.quoted_evidence)) {
    issues.push({ key: "damaged_evidence", en: "Stored quote is incomplete or damaged", ar: "الاقتباس المخزّن ناقص أو متضرر" });
  }
  if (!Array.isArray(claim.source_ids) || claim.source_ids.length === 0) {
    issues.push({ key: "no_source", en: "No source linked", ar: "لا يوجد مصدر مرتبط" });
  }
  if (claim.locator_verification_status && claim.locator_verification_status !== "verified") {
    issues.push({ key: "locator_unverified", en: "Locator not verified", ar: "المحدد غير مُتحقَّق منه" });
  }
  return issues;
}

/** Safety-first ordering: the claims with the highest potential harm surface first. */
export function claimRisk(claim) {
  let score = 0;
  const reasons = [];
  const scope = String(claim.scope || "").toLowerCase();

  if (scope === "safety" || scope === "regulatory") {
    score += 3;
    reasons.push({ en: "Safety or regulatory scope", ar: "نطاق سلامة أو تنظيمي" });
  }

  const text = `${claim.claim_en || ""} ${claim.claim_ar || ""} ${claim.canonical_name_en || ""}`;
  if (SAFETY_TERMS.test(text) || SAFETY_TERMS_AR.test(text)) {
    score += 2;
    reasons.push({ en: "Sensitive wording (medication, pregnancy, allergy)", ar: "صياغة حساسة (دواء، حمل، حساسية)" });
  }

  const issues = claimIssues(claim).map((issue) => issue.key);
  if (issues.includes("no_locator")) {
    score += 2;
    reasons.push({ en: "No citable locator", ar: "بلا محدد قابل للاستشهاد" });
  }
  if (issues.includes("damaged_evidence")) {
    score += 2;
    reasons.push({ en: "Damaged or partial quote", ar: "اقتباس متضرر أو ناقص" });
  }
  if (issues.includes("locator_unverified")) {
    score += 1;
    reasons.push({ en: "Locator not verified", ar: "المحدد غير مُتحقَّق منه" });
  }

  const level = score >= 5 ? "critical" : score >= 3 ? "high" : "moderate";
  return { score, level, reasons };
}

export function sortByRisk(claims) {
  return [...claims].sort((a, b) => {
    const riskDiff = claimRisk(b).score - claimRisk(a).score;
    if (riskDiff !== 0) return riskDiff;
    return String(a.claim_id || "").localeCompare(String(b.claim_id || ""));
  });
}

export function formatDate(value, lang) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(lang === "ar" ? "ar-JO" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}