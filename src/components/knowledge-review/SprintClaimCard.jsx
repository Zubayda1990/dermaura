import React from "react";
import DisciplineDecisions from "@/components/knowledge-review/DisciplineDecisions";
import { claimBlockers, claimReadiness } from "@/lib/reviewSprint";

function Fact({ label, children, mono = false }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className={`mt-0.5 text-[11px] leading-relaxed text-foreground/90 ${mono ? "font-mono" : ""}`}>{children}</div>
    </div>
  );
}

// Permanent scope and limitation statements. These are display rules for the
// sprint, not edits to the records themselves.
const RULES = {
  "ZG-ANTIP-0008": {
    tone: "border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-400",
    en: "Scope locked: safety / clinical_background_referral_only. Never a patient-facing cosmetic recommendation or a diagnosis.",
    ar: "النطاق مقفل: safety / clinical_background_referral_only. لا يُحوَّل إلى توصية تجميلية أو تشخيص.",
  },
  "ZG-ANTIP-0010": {
    tone: "border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-400",
    en: "Scope locked: safety / clinical_background_referral_only. Never treatment or prescription guidance.",
    ar: "النطاق مقفل: safety / clinical_background_referral_only. لا يتحول إلى إرشاد علاجي أو وصفي.",
  },
  "ZG-ANTIP-0009": {
    tone: "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400",
    en: "Historical U.S. OTC material; not current Jordanian regulatory guidance.",
    ar: "مادة أمريكية تاريخية عن البيع دون وصفة؛ ليست إرشادًا تنظيميًا أردنيًا حاليًا.",
  },
  "ZG-BOOK-0016": {
    tone: "border-sky-500/30 bg-sky-500/5 text-sky-700 dark:text-sky-400",
    en: "This is a governance rule, not a clinical claim. No page locator is required.",
    ar: "هذه قاعدة حوكمة وليست ادعاءً سريريًا. لا يُشترط محدد صفحة.",
  },
  "ZG-BOOK-0001": {
    tone: "border-violet-500/30 bg-violet-500/5 text-violet-700 dark:text-violet-400",
    en: "Locator stays partially_verified until the unreadable token is independently confirmed. It must not be upgraded here.",
    ar: "المحدد يبقى partially_verified حتى تأكيد الرمز غير المقروء بشكل مستقل. لا يُرقّى من هنا.",
  },
};

export default function SprintClaimCard({ claim, notes, sources, logs, isAr, onDecided }) {
  const facts = claimReadiness(claim, sources, notes);
  const blockers = claimBlockers(claim, facts, isAr);
  const rule = RULES[claim.claim_id];
  const decisions = facts.roles.map((role) => {
    const log = (logs || []).find((item) => item.record_id === claim.claim_id && item.actor_role === role);
    return { role, log };
  });

  return (
    <div className="rounded-2xl border border-border bg-card">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11px] font-mono text-muted-foreground">{claim.claim_id}</span>
          <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium">
            {claim.status}
          </span>
        </div>

        <p className="mt-1.5 text-sm font-medium leading-snug" dir="ltr">
          {claim.claim_en || "—"}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground" dir="rtl">
          {claim.claim_ar || "—"}
        </p>

        <div className="mt-3 grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
          <Fact label={isAr ? "المصدر" : "Source"}>
            {facts.linked.map((source) => source.source_id).join(", ") || facts.ids.join(", ") || "—"}
          </Fact>
          <Fact label={isAr ? "الصفحة المطبوعة المتحققة" : "Verified printed page"} mono>
            {facts.governance ? (isAr ? "لا يُشترط (قاعدة حوكمة)" : "Not required (governance rule)") : claim.source_locator || "—"}
          </Fact>
          <Fact label={isAr ? "النطاق" : "Scope"} mono>
            {claim.scope} / {claim.scope_detail || "—"}
          </Fact>
          <Fact label={isAr ? "التخصصات المطلوبة" : "Required discipline(s)"}>
            {facts.roles.join(", ") || "—"}
          </Fact>
          <Fact label={isAr ? "المحدد" : "Locator status"}>
            {facts.governance ? "n/a" : claim.locator_verification_status || "unverified"}
          </Fact>
          <Fact label={isAr ? "القيود المتبقية" : "Remaining limitation"}>
            {(claim.limitations || []).join(" · ") || (isAr ? "لا شيء مسجّل" : "None recorded")}
          </Fact>
          <Fact label={isAr ? "العائق الحالي" : "Current blocker"}>
            {blockers.length ? (
              <ul className="space-y-0.5 text-amber-700 dark:text-amber-400">
                {blockers.map((blocker) => (
                  <li key={blocker}>• {blocker}</li>
                ))}
              </ul>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-400">{isAr ? "لا شيء" : "None"}</span>
            )}
          </Fact>
          <Fact label={isAr ? "حالة القرار البشري" : "Human decision status"}>
            <ul className="space-y-0.5">
              {decisions.map(({ role, log }) => (
                <li key={role} className={log ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}>
                  {role}: {log ? `${log.to_status} · ${String(log.decided_at || "").slice(0, 10)}` : isAr ? "لم يُقدَّم" : "not submitted"}
                </li>
              ))}
            </ul>
          </Fact>
        </div>

        <div className="mt-3 rounded-xl border border-border bg-muted/40 p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {isAr ? "اقتباس الدليل الحرفي" : "Verified evidence quote"}
          </p>
          <p className="mt-1 text-[11px] italic leading-relaxed" dir="ltr">
            {claim.quoted_evidence ? `“${claim.quoted_evidence}”` : isAr ? "لا يوجد اقتباس مخزّن." : "No quote stored."}
          </p>
        </div>

        {rule && (
          <p className={`mt-2 rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${rule.tone}`}>
            {isAr ? rule.ar : rule.en}
          </p>
        )}
      </div>

      <div className="border-t border-border bg-muted/20 p-4">
        <DisciplineDecisions
          claim={claim}
          notes={notes}
          sources={sources}
          roles={facts.roles}
          isAr={isAr}
          onDecided={onDecided}
        />
      </div>
    </div>
  );
}