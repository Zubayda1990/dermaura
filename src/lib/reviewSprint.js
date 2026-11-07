import { claimSourceIds, requiredRoles } from "@/lib/knowledgeReview";

// The curated sprint set. Nothing is fetched or created here — every claim is read
// from the existing records, and a claim outside this list is never pulled in.
export const SPRINT_CLAIM_IDS = [
  "ZG-BOOK-0002",
  "ZG-BOOK-0004",
  "ZG-ANTIP-0005",
  "ZG-ANTIP-0008",
  "ZG-ANTIP-0010",
  "ZG-BOOK-0005",
  "ZG-BOOK-0016",
  "ZG-ANTIP-0009",
  "ZG-BOOK-0001",
];

export const BOLOGNIA_BLOCKED_IDS = [
  "ZG-BOOK-0007",
  "ZG-BOOK-0008",
  "ZG-BOOK-0009",
  "ZG-BOOK-0010",
  "ZG-BOOK-0011",
  "ZG-BOOK-0012",
  "ZG-BOOK-0013",
  "ZG-BOOK-0014",
  "ZG-BOOK-0015",
];

const isGovernance = (claim) => claim.scope_detail === "knowledge-governance";

/** Evidence facts for one claim, derived only from its stored fields and notes. */
export function claimReadiness(claim, sources = [], notes = []) {
  const ids = claimSourceIds(claim);
  const linked = ids.map((id) => (sources || []).find((source) => source.source_id === id)).filter(Boolean);
  const identityBlocked = linked.length !== ids.length || linked.some((source) => source.verification_status !== "verified");
  const roles = requiredRoles(claim);
  const qualificationMissing = roles.filter(
    (role) =>
      !notes.some(
        (note) =>
          note.reviewer_discipline === role &&
          String(note.reviewer_qualification_ref || "").trim() &&
          !note.stop_gate
      )
  );
  const regulatoryScope =
    claim.scope === "regulatory" || isGovernance(claim) || roles.includes("regulatory_specialist");
  return {
    ids,
    linked,
    identityBlocked,
    roles,
    qualificationMissing,
    regulatoryScope,
    regulatoryOnFile: notes.some((note) => note.note_scope === "regulatory" && note.verdict === "supported"),
    hasQuote: Boolean(String(claim.quoted_evidence || "").trim()),
    locatorOk: claim.locator_verification_status === "verified",
    hasArabic: Boolean(String(claim.claim_ar || "").trim()),
    governance: isGovernance(claim),
  };
}

/** Every reason this claim cannot be approved yet, stated exactly. */
export function claimBlockers(claim, facts, isAr) {
  const out = [];
  if (facts.regulatoryScope && !facts.regulatoryOnFile) {
    out.push(
      isAr
        ? "لا يوجد مصدر أردني رسمي حالي يثبت هذه النقطة — غير متحقق"
        : "No current official Jordanian source on file for this point — not verified"
    );
  }
  if (facts.identityBlocked) {
    out.push(
      isAr
        ? `هوية المصدر غير مؤكدة: ${facts.ids.join(", ")}`
        : `Source identity unconfirmed: ${facts.ids.join(", ")}`
    );
  }
  if (!facts.governance && !facts.hasQuote) out.push(isAr ? "لا يوجد اقتباس دليل حرفي" : "No verbatim evidence quote stored");
  if (!facts.governance && !facts.locatorOk) {
    out.push(
      isAr
        ? `المحدد المطبوع ${claim.locator_verification_status || "غير متحقق"} — لا يُرقّى تلقائيًا`
        : `Printed locator ${claim.locator_verification_status || "unverified"} — not upgraded automatically`
    );
  }
  if (facts.qualificationMissing.length) {
    out.push(
      isAr
        ? "مرجع مؤهل مطلوب قبل الاعتماد/الاعتماد المشروط"
        : "Qualification reference required before approval/conditional decision"
    );
  }
  return out;
}

/** Grouped dashboard counts. A claim appears in every group that truly applies. */
export function sprintBuckets(claims = [], sources = [], notesByClaim) {
  const buckets = {
    ready: [],
    qualification: [],
    regulatory: [],
    page: [],
    bolognia: [],
    approved: [],
    retired: [],
  };

  (claims || []).forEach((claim) => {
    if (claim.status === "approved" || claim.status === "conditional") return buckets.approved.push(claim);
    if (claim.status === "retired") return buckets.retired.push(claim);

    const notes = notesByClaim?.get(claim.claim_id) || [];
    const facts = claimReadiness(claim, sources, notes);

    if (BOLOGNIA_BLOCKED_IDS.includes(claim.claim_id)) buckets.bolognia.push(claim);
    if (facts.regulatoryScope && !facts.regulatoryOnFile) buckets.regulatory.push(claim);
    if (!facts.governance && (!facts.hasQuote || !facts.locatorOk || !facts.hasArabic)) buckets.page.push(claim);
    if (facts.qualificationMissing.length) buckets.qualification.push(claim);
    if (
      !facts.identityBlocked &&
      facts.hasQuote &&
      facts.locatorOk &&
      facts.hasArabic &&
      (!facts.regulatoryScope || facts.regulatoryOnFile)
    ) {
      buckets.ready.push(claim);
    }
  });

  return buckets;
}

/** Completion measured only by decisions a human actually submitted. */
export function sprintProgress(claims = [], logs = []) {
  let required = 0;
  let submitted = 0;
  let completeClaims = 0;

  (claims || []).forEach((claim) => {
    const roles = requiredRoles(claim);
    const decided = roles.filter((role) =>
      (logs || []).some((log) => log.record_id === claim.claim_id && log.actor_role === role)
    );
    required += roles.length;
    submitted += decided.length;
    if (roles.length && decided.length === roles.length) completeClaims += 1;
  });

  return { required, submitted, completeClaims, total: (claims || []).length };
}