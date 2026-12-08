import React, { useMemo } from "react";
import { claimSourceIds, requiredRoles, resolveSourceReference } from "@/lib/knowledgeReview";

// Read-only batch summary. It computes the exact blocker per claim so the whole
// remaining queue can be worked in one session. It never changes a record.
const GROUPS = [
  { key: "ready", en: "Ready for human decision", ar: "جاهز لقرار بشري", tone: "border-emerald-500/30 bg-emerald-500/5" },
  { key: "derm", en: "Needs dermatologist qualification", ar: "يحتاج مؤهل طبيب جلدية", tone: "border-amber-500/30 bg-amber-500/5" },
  { key: "regulatory", en: "Needs regulatory verification", ar: "يحتاج تحققًا تنظيميًا", tone: "border-sky-500/30 bg-sky-500/5" },
  { key: "identity", en: "Needs source identity verification", ar: "يحتاج التحقق من هوية المصدر", tone: "border-orange-500/30 bg-orange-500/5" },
  { key: "page", en: "Needs source/page verification", ar: "يحتاج التحقق من الصفحة/الدليل", tone: "border-violet-500/30 bg-violet-500/5" },
  { key: "referral", en: "Referral only", ar: "إحالة فقط", tone: "border-rose-500/30 bg-rose-500/5" },
  { key: "approved", en: "Approved", ar: "معتمد", tone: "border-border bg-muted/40" },
  { key: "retired", en: "Rejected / retired", ar: "مرفوض / مسحوب", tone: "border-border bg-muted/40" },
];

export default function BatchReadinessSummary({ claims, sources, notesByClaim, isAr, onSelect }) {
  const groups = useMemo(() => {
    const buckets = Object.fromEntries(GROUPS.map((group) => [group.key, []]));
    const push = (key, claim, blocker) => buckets[key].push({ claim, blocker });

    (claims || []).forEach((claim) => {
      if (claim.status === "approved") return push("approved", claim, isAr ? "لا شيء — لم يُمسّ" : "None — untouched");
      if (claim.status === "conditional")
        return push("approved", claim, isAr ? "اعتماد مشروط مسجّل" : "Conditional — human decision on record");
      if (claim.status === "retired")
        return push("retired", claim, isAr ? "قرار بشري مسجّل" : "Human decision on record");

      const notes = notesByClaim?.get(claim.claim_id) || [];
      const ids = claimSourceIds(claim);
      const linked = ids.map((reference) => resolveSourceReference(reference, sources));
      const identityBlocked = linked.length !== ids.length || linked.some((source) =>
        !source ||
        source.verification_status !== "verified" ||
        source.identity_verification_status !== "internally_verified"
      );
      const hasQuote = Boolean(String(claim.quoted_evidence || "").trim());
      const locatorOk = claim.locator_verification_status === "verified";
      const hasArabic = Boolean(String(claim.claim_ar || "").trim());
      const roles = requiredRoles(claim);
      const regulatoryScope =
        claim.scope === "regulatory" || claim.scope_detail === "knowledge-governance" || roles.includes("regulatory_specialist");
      const regulatoryOnFile = notes.some((note) => note.note_scope === "regulatory" && note.verdict === "supported");

      if (!hasQuote || !locatorOk || !hasArabic) {
        const blocker = !hasQuote
          ? isAr
            ? "لا يوجد اقتباس دليل حرفي"
            : "No verbatim evidence quote stored"
          : !locatorOk
            ? isAr
              ? `المحدد المطبوع ${claim.locator_verification_status || "غير متحقق"}`
              : `Printed locator ${claim.locator_verification_status || "unverified"}`
            : isAr
              ? "الصياغة العربية مفقودة"
              : "Arabic wording missing";
        push("page", claim, blocker);
      }

      if (regulatoryScope && !regulatoryOnFile) {
        push(
          "regulatory",
          claim,
          isAr
            ? "لا يوجد مصدر أردني رسمي حالي يثبت هذه النقطة — غير متحقق"
            : "No current official Jordanian (JFDA) source on file for this point — NOT VERIFIED"
        );
      }

      if (identityBlocked) {
        push(
          "identity",
          claim,
          isAr
            ? `هوية المصدر ${ids.join(", ")} غير مؤكدة`
            : `Source identity ${ids.join(", ")} unconfirmed (editors/ISBN)`
        );
      }

      if (!identityBlocked && hasQuote && locatorOk && hasArabic && (!regulatoryScope || regulatoryOnFile)) {
        push("ready", claim, isAr ? "الدليل مكتمل — بانتظار القرار" : "Evidence complete — awaiting decision");
      }

      if (roles.includes("dermatologist") && !notes.some((note) => note.reviewer_discipline === "dermatologist" && String(note.reviewer_qualification_ref || "").trim())) {
        push(
          "derm",
          claim,
          isAr
            ? "لا يوجد مرجع مؤهل لطبيب جلدية في السجل"
            : "No dermatologist qualification reference on file — required before Approve/Conditional"
        );
      }

      if (claim.scope_detail === "clinical_background_referral_only") {
        push("referral", claim, isAr ? "يبقى إحالة — لا يُحوَّل إلى إرشاد تجميلي" : "Stays referral only — never cosmetic guidance");
      }
    });

    return buckets;
  }, [claims, sources, notesByClaim, isAr]);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-heading font-semibold">{isAr ? "ملخص الدفعة النهائية" : "Final batch summary"}</h2>
        <span className="text-[10px] text-muted-foreground">{claims?.length || 0} {isAr ? "ادعاء" : "claims"}</span>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
        {isAr
          ? "قراءة فقط. قد يظهر الادعاء في «جاهز» وفي صف عائق في الوقت نفسه: الأول يعني اكتمال الدليل، والثاني ما يلزم قبل تسجيل قرار. لا تغيير حالة هنا."
          : "Read-only. A claim may appear in Ready and in a blocker row at once: Ready means its evidence is complete, the blocker row states what must still happen before a decision. No status changes here."}
      </p>

      <div className="mt-3 space-y-2">
        {GROUPS.map((group) => {
          const items = groups[group.key];
          return (
            <div key={group.key} className={`rounded-xl border px-3 py-2.5 ${group.tone}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold">{isAr ? group.ar : group.en}</span>
                <span className="text-[11px] tabular-nums text-muted-foreground">{items.length}</span>
              </div>
              {items.length === 0 ? (
                <p className="mt-1 text-[10px] text-muted-foreground">{isAr ? "لا شيء" : "None"}</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {items.map(({ claim, blocker }) => (
                    <li key={`${group.key}-${claim.claim_id}`} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <button
                        type="button"
                        onClick={() => onSelect?.(claim.id)}
                        className="font-mono text-[10px] text-foreground underline decoration-border underline-offset-2 hover:decoration-primary"
                      >
                        {claim.claim_id}
                      </button>
                      <span className="text-[10px] text-muted-foreground leading-snug">{blocker}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}