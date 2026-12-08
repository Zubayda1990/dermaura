import React from "react";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";
import {
  evidenceLimitFromNotes,
  evidenceQuoteFromNotes,
  decisionByKey,
  latestDecisionByDiscipline,
  pendingRoles,
} from "@/lib/batchReview";
import BatchDecisionForm from "@/components/batch-review/BatchDecisionForm";
import ReopenPanel from "@/components/batch-review/ReopenPanel";

const STATUS_TONE = {
  draft: "border-border bg-muted text-muted-foreground",
  in_review: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  approved: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  conditional: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  retired: "border-border bg-muted text-muted-foreground",
};

const Field = ({ label, value, muted = false }) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
    <span className={`text-xs leading-relaxed break-words ${muted ? "text-muted-foreground" : ""}`}>{value || "—"}</span>
  </div>
);

export default function BatchClaimCard({ claim, notes, sources, isAr, onRecorded }) {
  const disciplines = claim.reviewer_roles_required?.length
    ? claim.reviewer_roles_required
    : [claim.reviewer_role_required || "dermatologist"];
  const quote = String(claim.quoted_evidence || "").trim() || evidenceQuoteFromNotes(notes);
  const evidenceLimit = evidenceLimitFromNotes(notes);
  const decisions = [...latestDecisionByDiscipline(notes).values()];
  const pending = pendingRoles(claim, notes);

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold">{claim.claim_id}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded border border-border bg-accent/60 text-muted-foreground">
            v{claim.version || 1}
          </span>
        </div>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full border ${STATUS_TONE[claim.status] || STATUS_TONE.draft}`}
        >
          {claim.status}
        </span>
      </div>

      <div className="rounded-xl bg-muted/50 p-3 space-y-2">
        <p className="text-sm leading-relaxed text-foreground" dir="ltr">
          {claim.claim_en}
        </p>
        <p className="text-sm leading-relaxed text-foreground/80" dir="rtl">
          {claim.claim_ar || "—"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={isAr ? "معرّف المصدر" : "Source ID"} value={claim.primary_source_id || (claim.source_ids || []).join(", ")} />
        <Field
          label={isAr ? "المحدد المتحقق (صفحة)" : "Verified page locator"}
          value={`${claim.source_locator || "—"} · ${claim.locator_verification_status || "unverified"}`}
        />
        <Field
          label={isAr ? "التخصصات المطلوبة" : "Reviewer discipline(s)"}
          value={disciplines.map((role) => pick(DISCIPLINES, role, isAr ? "ar" : "en")).join(" · ")}
        />
        <Field
          label={isAr ? "قيد السلامة" : "Safety limitation"}
          value={(claim.limitations || []).join(" · ")}
          muted={!(claim.limitations || []).length}
        />
      </div>

      <div>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {isAr ? "الاقتباس الدليلي المتحقق" : "Exact verified evidence quote"}
        </span>
        <p className="mt-1 text-xs leading-relaxed whitespace-pre-line border-s-2 border-primary/30 ps-3 text-foreground/90">
          {quote || (isAr ? "لم يُعثر على اقتباس داعم مطابق" : "Exact supporting quote not located")}
        </p>
      </div>

      <Field
        label={isAr ? "قيد الدليل المتبقي" : "Remaining evidence limitation"}
        value={evidenceLimit}
        muted={!evidenceLimit}
      />

      {decisions.length > 0 && (
        <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-2">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {isAr ? "القرارات المسجّلة — لكل تخصص على حدة" : "Recorded decisions — one per discipline"}
          </span>
          {decisions.map((item) => (
            <div key={item.discipline} className="space-y-1 border-t border-border/60 pt-2 first:border-0 first:pt-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold">
                  {pick(DISCIPLINES, item.discipline, isAr ? "ar" : "en")} ·{" "}
                  {isAr ? decisionByKey(item.decisionKey)?.ar : decisionByKey(item.decisionKey)?.en}
                </span>
                <span className="text-[10px] text-muted-foreground">{item.reviewer}</span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground whitespace-pre-line">{item.note}</p>
            </div>
          ))}
        </div>
      )}

      <ReopenPanel
        claim={claim}
        notes={notes}
        hasDecision={decisions.length > 0}
        isAr={isAr}
        onChanged={onRecorded}
      />

      {pending.length === 0 ? (
        <p className="text-[11px] leading-relaxed text-emerald-700 dark:text-emerald-400">
          {isAr
            ? "سجّلت جميع التخصصات المطلوبة قرارها لهذا الادعاء."
            : "Every required discipline has recorded its own decision for this claim."}
        </p>
      ) : (
        pending.map((role) => (
          <div key={`${claim.claim_id}:${role}`} className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {isAr
                ? `قرار ${pick(DISCIPLINES, role, "ar")} — تسجيل مستقل`
                : `${pick(DISCIPLINES, role, "en")} decision — separate submission`}
            </span>
            <BatchDecisionForm
              claim={claim}
              notes={notes}
              sources={sources}
              isAr={isAr}
              onRecorded={onRecorded}
              lockedDiscipline={role}
            />
          </div>
        ))
      )}
    </div>
  );
}