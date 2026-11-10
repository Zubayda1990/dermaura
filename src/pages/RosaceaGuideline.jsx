import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2, ShieldAlert, BookOpen } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";

const THEME_LABELS = {
  general: { en: "General recommendations", ar: "توصيات عامة" },
  topical: { en: "Topical therapies", ar: "العلاجات الموضعية" },
  systemic: { en: "Systemic therapies", ar: "العلاجات الجهازية" },
  procedural: { en: "Procedural therapies", ar: "العلاجات الإجرائية" },
  ocular: { en: "Ocular therapies", ar: "علاج العين" },
};

const STRENGTH_STYLES = {
  strong_for: "bg-emerald-50 text-emerald-800 border-emerald-200",
  weak_for: "bg-amber-50 text-amber-800 border-amber-200",
  good_practice_point: "bg-sky-50 text-sky-800 border-sky-200",
  strong_against: "bg-rose-50 text-rose-800 border-rose-200",
  no_recommendation: "bg-muted text-muted-foreground border-border",
};

export default function RosaceaGuideline() {
  const { lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const ar = lang === "ar";
  const [records, setRecords] = useState(null);

  useEffect(() => {
    base44.entities.GuidelineRecommendation.list({ sort: "order", limit: 100 }).then((page) =>
      setRecords(page.items)
    );
  }, []);

  const grouped = (records || []).reduce((acc, record) => {
    acc[record.theme] = [...(acc[record.theme] || []), record];
    return acc;
  }, {});

  const count = (strength) => (records || []).filter((r) => r.strength === strength).length;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="safe-top px-5 pt-8 pb-4 flex items-center gap-3">
        <button
          onClick={() => goBack(navigate, "/settings")}
          className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <BackIcon className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-heading font-semibold">
            {ar ? "توصيات دليل الوردية 2021" : "Rosacea Guideline 2021"}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {ar ? "قراءة فقط · بانتظار المراجعة البشرية" : "Read-only · pending human review"}
          </p>
        </div>
      </div>

      <div className="px-5 space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            {ar
              ? "التوصيات مسجّلة كما وردت في الدليل (Br J Dermatol 2021;185:725–735) مع درجة قوتها، ولم تُعتمد سريريًا بعد. لا تُعرض أي جرعة أو تكرار أو مدة في التطبيق."
              : "Recorded as printed in the BAD 2021 rosacea guideline (Br J Dermatol 2021;185:725–735) with each rating. Not yet clinically approved, and no dose, frequency or duration is stored in this app."}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { key: "strong_for", label: ar ? "قوية (Offer)" : "Strong (Offer)" },
            { key: "weak_for", label: ar ? "ضعيفة (Consider)" : "Weak (Consider)" },
            { key: "good_practice_point", label: "GPP" },
          ].map((item) => (
            <div key={item.key} className="rounded-xl border border-border bg-card p-3 text-center">
              <p className="text-lg font-heading font-semibold text-foreground">{count(item.key)}</p>
              <p className="text-[11px] text-muted-foreground leading-tight mt-1">{item.label}</p>
            </div>
          ))}
        </div>

        {records === null && (
          <div className="flex justify-center py-10">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        )}

        {Object.keys(THEME_LABELS).map((theme) => {
          const items = grouped[theme];
          if (!items || items.length === 0) return null;
          return (
            <section key={theme}>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                {THEME_LABELS[theme][ar ? "ar" : "en"]}
              </h2>
              <div className="space-y-3">
                {items.map((record) => (
                  <article
                    key={record.id}
                    className="bg-card rounded-2xl border border-border p-4 pearl-glow space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-foreground">{record.recommendation_id}</p>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          STRENGTH_STYLES[record.strength] || STRENGTH_STYLES.no_recommendation
                        }`}
                      >
                        {ar ? record.strength_label_ar : record.strength_label_en}
                      </span>
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">
                      {ar ? record.statement_ar || record.statement_en : record.statement_en}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <BookOpen className="w-3 h-3" />
                      <span>
                        {ar ? "الصفحة المطبوعة" : "Printed page"} {record.printed_page}
                      </span>
                      {record.consensus_based && (
                        <span className="rounded-full bg-muted px-2 py-0.5">
                          {ar ? "أدلة + توافق" : "Evidence + consensus"}
                        </span>
                      )}
                      {record.dose_content_withheld && (
                        <span className="rounded-full bg-muted px-2 py-0.5">
                          {ar ? "الجرعة غير مخزّنة" : "Dose not stored"}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}