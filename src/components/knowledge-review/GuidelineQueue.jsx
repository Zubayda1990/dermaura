import React from "react";
import { BookOpen, ShieldAlert } from "lucide-react";

const THEMES = [
  { key: "general", en: "General recommendations", ar: "توصيات عامة" },
  { key: "topical", en: "Topical therapies", ar: "العلاجات الموضعية" },
  { key: "systemic", en: "Systemic therapies", ar: "العلاجات الجهازية" },
  { key: "procedural", en: "Procedural therapies", ar: "العلاجات الإجرائية" },
  { key: "ocular", en: "Ocular therapies", ar: "علاج العين" },
];

const STRENGTH_STYLES = {
  strong_for: "bg-emerald-50 text-emerald-800 border-emerald-200",
  weak_for: "bg-amber-50 text-amber-800 border-amber-200",
  good_practice_point: "bg-sky-50 text-sky-800 border-sky-200",
  strong_against: "bg-rose-50 text-rose-800 border-rose-200",
  no_recommendation: "bg-muted text-muted-foreground border-border",
};

const REVIEW_STATUS = {
  pending_human_review: { en: "Pending human review", ar: "بانتظار المراجعة البشرية" },
  in_review: { en: "In review", ar: "قيد المراجعة" },
  approved: { en: "Approved", ar: "معتمد" },
  rejected: { en: "Rejected", ar: "مرفوض" },
};

function RecommendationCard({ record, isAr }) {
  const status = REVIEW_STATUS[record.review_status] || REVIEW_STATUS.pending_human_review;
  return (
    <article className="bg-card rounded-2xl border border-border p-4 pearl-glow space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">{record.recommendation_id}</p>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            STRENGTH_STYLES[record.strength] || STRENGTH_STYLES.no_recommendation
          }`}
        >
          {isAr ? record.strength_label_ar : record.strength_label_en}
        </span>
      </div>
      <p className="text-sm text-foreground leading-relaxed">
        {isAr ? record.statement_ar || record.statement_en : record.statement_en}
      </p>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="rounded-full bg-muted px-2 py-0.5 text-foreground">{isAr ? status.ar : status.en}</span>
        <span className="rounded-full bg-muted px-2 py-0.5">
          {isAr ? "صفحة" : "p."} {record.printed_page}
        </span>
        {record.consensus_based && (
          <span className="rounded-full bg-muted px-2 py-0.5">
            {isAr ? "أدلة + توافق" : "Evidence + consensus"}
          </span>
        )}
        {record.dose_content_withheld && (
          <span className="rounded-full bg-muted px-2 py-0.5">
            {isAr ? "الجرعة غير مخزّنة" : "Dose not stored"}
          </span>
        )}
      </div>
    </article>
  );
}

export default function GuidelineQueue({ recommendations = [], isAr }) {
  const count = (strength) => recommendations.filter((r) => r.strength === strength).length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-900 leading-relaxed">
          {isAr
            ? "توصيات دليل الوردية 2021 (Br J Dermatol 2021;185:725–735) مسجّلة كما وردت مع درجة قوتها، وكلها بانتظار قرار بشري. لا تُعرض أي جرعة أو تكرار أو مدة."
            : "BAD 2021 rosacea recommendations are recorded as printed with their ratings, and all await a human decision. No dose, frequency or duration is stored in this app."}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { key: "strong_for", label: isAr ? "قوية (Offer)" : "Strong (Offer)" },
          { key: "weak_for", label: isAr ? "ضعيفة (Consider)" : "Weak (Consider)" },
          { key: "good_practice_point", label: "GPP" },
        ].map((item) => (
          <div key={item.key} className="rounded-xl border border-border bg-card p-3 text-center">
            <p className="text-lg font-heading font-semibold text-foreground">{count(item.key)}</p>
            <p className="text-[11px] text-muted-foreground leading-tight mt-1">{item.label}</p>
          </div>
        ))}
      </div>

      {THEMES.map((theme) => {
        const items = recommendations.filter((r) => r.theme === theme.key);
        if (items.length === 0) return null;
        return (
          <section key={theme.key}>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              {isAr ? theme.ar : theme.en}
            </h2>
            <div className="space-y-2">
              {items.map((record) => (
                <RecommendationCard key={record.id} record={record} isAr={isAr} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}