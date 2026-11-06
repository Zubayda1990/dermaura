// Read-only classification helpers for the Knowledge Review Dashboard.
// Nothing here writes to any entity or changes any status.

const APPROVED_VALUES = ["approved", "conditional", "verified"];
const REJECTED_VALUES = ["retired", "rejected", "unsupported"];
export const REGULATORY_TYPES = ["guideline", "regulation", "official_label", "pharmacopoeia"];

export const LANES = [
  { key: "cosmetic_scientist", en: "Cosmetic Scientist Review", ar: "مراجعة اختصاصي علوم التجميل", role: "cosmetic_scientist" },
  { key: "dermatologist", en: "Dermatologist Review", ar: "مراجعة طبيب الجلدية", role: "dermatologist" },
  { key: "pharmacist", en: "Pharmacist Review", ar: "مراجعة الصيدلي", role: "pharmacist" },
  { key: "regulatory", en: "Regulatory Verification", ar: "تحقق تنظيمي", role: "regulatory_specialist" },
  { key: "source_page", en: "Source and Page Verification", ar: "تحقق المصدر والصفحة" },
  { key: "referral_only", en: "Referral Only", ar: "إحالة فقط" },
  { key: "governance", en: "Governance Review", ar: "مراجعة الحوكمة" },
];

export const STATES = [
  { key: "pending", en: "Awaiting review", ar: "بانتظار المراجعة", className: "bg-muted text-muted-foreground border-border" },
  { key: "in_review", en: "Under review", ar: "قيد المراجعة", className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25" },
  { key: "approved", en: "Approved", ar: "معتمد", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25" },
  { key: "rejected", en: "Rejected / retired", ar: "مرفوض / مسحوب", className: "bg-destructive/10 text-destructive border-destructive/25" },
];

export const MISSING_LABELS = {
  no_quote: { en: "No verbatim evidence", ar: "لا يوجد اقتباس دليل" },
  no_locator: { en: "No source locator", ar: "لا يوجد محدد مصدر" },
  locator_unverified: { en: "Locator unverified", ar: "المحدد غير مُتحقَّق" },
  no_source: { en: "No source linked", ar: "لا يوجد مصدر مرتبط" },
  no_arabic: { en: "Arabic text missing", ar: "النص العربي ناقص" },
  no_limitations: { en: "No limitations recorded", ar: "لا توجد قيود مسجّلة" },
  no_roles: { en: "No reviewer discipline set", ar: "لا يوجد تخصص مراجع محدد" },
  no_source_title: { en: "No source title", ar: "لا يوجد عنوان مصدر" },
  no_page: { en: "No page recorded", ar: "لا توجد صفحة مسجّلة" },
  no_evidence_type: { en: "No evidence type", ar: "لا يوجد نوع دليل" },
  unverified_source: { en: "Source unverified", ar: "المصدر غير موثّق" },
  no_file: { en: "No file attached", ar: "لا يوجد ملف مرفق" },
  no_jurisdiction: { en: "No jurisdiction recorded", ar: "لا توجد ولاية قضائية" },
};

export const laneLabel = (key, isAr) => {
  const lane = LANES.find((item) => item.key === key);
  return lane ? (isAr ? lane.ar : lane.en) : key;
};

export function reviewState(value) {
  const text = String(value || "").trim().toLowerCase();
  if (APPROVED_VALUES.includes(text)) return "approved";
  if (REJECTED_VALUES.includes(text)) return "rejected";
  if (!text || text.includes("pending") || text.includes("draft")) return "pending";
  if (text.includes("review")) return "in_review";
  return "pending";
}

export const stateMeta = (state) => STATES.find((item) => item.key === state) || STATES[0];

export function requiredRoles(claim) {
  const raw = [...(claim.reviewer_roles_required || [])];
  if (claim.reviewer_role_required) raw.push(claim.reviewer_role_required);
  return [...new Set(raw.map((role) => String(role).trim().toLowerCase()).filter((role) => role && role !== "none"))];
}

export function claimSourceIds(claim) {
  const ids = [...(claim.source_ids || [])];
  if (claim.primary_source_id) ids.push(claim.primary_source_id);
  return [...new Set(ids.filter(Boolean))];
}

export function claimMissing(claim) {
  const missing = [];
  if (!String(claim.quoted_evidence || "").trim()) missing.push("no_quote");
  if (!String(claim.source_locator || "").trim()) missing.push("no_locator");
  if (claim.locator_verification_status !== "verified") missing.push("locator_unverified");
  if (claimSourceIds(claim).length === 0) missing.push("no_source");
  if (!String(claim.claim_ar || "").trim()) missing.push("no_arabic");
  if (String(claim.scope || "").toLowerCase() === "safety" && !(claim.limitations || []).length) {
    missing.push("no_limitations");
  }
  if (requiredRoles(claim).length === 0) missing.push("no_roles");
  return missing;
}

export function classifyClaim(claim) {
  const detail = String(claim.scope_detail || "").toLowerCase();
  const scope = String(claim.scope || "").toLowerCase();
  const roles = requiredRoles(claim);
  const missing = claimMissing(claim);
  const lanes = [];
  const add = (key) => { if (!lanes.includes(key)) lanes.push(key); };

  if (detail.includes("referral")) add("referral_only");
  if (scope === "regulatory" || roles.includes("regulatory_specialist")) add("regulatory");
  if (roles.includes("dermatologist")) add("dermatologist");
  if (roles.includes("pharmacist")) add("pharmacist");
  if (roles.includes("cosmetic_scientist")) add("cosmetic_scientist");
  if (missing.some((key) => ["no_quote", "no_locator", "locator_unverified", "no_source"].includes(key))) add("source_page");
  if (detail.includes("governance") || roles.length === 0) add("governance");

  return { lanes, missing, state: reviewState(claim.status), roles };
}

export function classifyEntry(entry) {
  const missing = [];
  if (!String(entry.source_title_en || "").trim()) missing.push("no_source_title");
  if (!String(entry.source_page || "").trim()) missing.push("no_page");
  if (!String(entry.evidence_type || "").trim()) missing.push("no_evidence_type");
  if (!String(entry.scientific_information_ar || "").trim()) missing.push("no_arabic");

  const lanes = ["cosmetic_scientist"];
  if (missing.some((key) => ["no_source_title", "no_page"].includes(key))) lanes.push("source_page");
  if (missing.includes("no_evidence_type")) lanes.push("governance");

  return { lanes, missing, state: reviewState(entry.review_status) };
}

export function classifySource(source) {
  const isRegulatoryType = REGULATORY_TYPES.includes(source.source_type);
  const missing = [];
  if (source.verification_status !== "verified") missing.push("unverified_source");
  if (!String(source.locator || "").trim()) missing.push("no_locator");
  if (!source.file_uri) missing.push("no_file");
  if (isRegulatoryType && !(source.jurisdiction || []).length) missing.push("no_jurisdiction");

  const lanes = [];
  if (missing.some((key) => ["unverified_source", "no_locator", "no_file"].includes(key))) lanes.push("source_page");
  if (isRegulatoryType) lanes.push("regulatory");
  if (source.verification_status !== "verified") lanes.push("governance");

  return { lanes, missing, state: reviewState(source.verification_status) };
}

export function countStates(records, kind) {
  const field = kind === "entry" ? "review_status" : kind === "source" ? "verification_status" : "status";
  const counts = { pending: 0, in_review: 0, approved: 0, rejected: 0, total: (records || []).length };
  (records || []).forEach((record) => {
    counts[reviewState(record[field])] += 1;
  });
  return counts;
}

export function matchesQuery(record, kind, term) {
  const text = String(term || "").trim().toLowerCase();
  if (!text) return true;
  const fields =
    kind === "entry"
      ? [record.knowledge_id, record.topic_en, record.topic_ar, record.category_en, record.category_ar, record.source_title_en]
      : kind === "source"
        ? [record.source_id, record.title, record.publisher, record.source_type]
        : [record.claim_id, record.canonical_name_en, record.canonical_name_ar, record.claim_en, record.claim_ar, record.condition_ids?.join(" ")];
  return fields.filter(Boolean).join(" ").toLowerCase().includes(text);
}

export const sourceTitle = (sourceId, sources) =>
  (sources || []).find((source) => source.source_id === sourceId)?.title || sourceId || "—";