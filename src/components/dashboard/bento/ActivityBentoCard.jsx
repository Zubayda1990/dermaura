import React from "react";
import { Link } from "react-router-dom";
import { Activity, FlaskConical, MessageSquare } from "lucide-react";

/**
 * Recent activity bento card. Renders saved records only; when there are none
 * it shows a calm empty state. No verdict badges are shown here because
 * Tonight's Lab results are not persisted in this version.
 */
export default function ActivityBentoCard({ profiles, ar, concernLabel }) {
  const rows = (profiles || []).slice(0, 5).map((p) => ({
    id: p.id,
    date: new Date(p.created_date),
    routine: Boolean(p.routine?.morning || p.routine?.night),
    concerns: (p.concerns || []).map(concernLabel).slice(0, 3).join(", "),
  }));

  return (
    <section className="pearl-card flex h-full flex-col rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-navy">
            {ar ? "آخر نشاط السلامة والروتين" : "Recent safety & routine activity"}
          </h2>
          <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
            {ar ? "سجلات محفوظة فقط — لا بيانات تجريبية." : "Saved records only — no placeholder data."}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-pearl-border px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
          {rows.length}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-pearl-border bg-pearl/70 px-5 py-6 text-center">
          <FlaskConical className="mx-auto h-5 w-5 text-royal" strokeWidth={1.7} />
          <p className="mt-3 text-[12px] font-semibold text-navy">
            {ar ? "لا يوجد سجل بعد" : "No history yet"}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-[11px] leading-5 text-muted-foreground">
            {ar
              ? "يفحص DermAura تعارضات المكوّنات مقابل قواعد مرتبطة بمصادر موثقة، ويحجب أو يُحيل بدل التخمين."
              : "DermAura screens ingredient conflicts against source-linked rules, and withholds or escalates instead of guessing."}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              to="/tonight-lab"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-navy px-4 text-[11px] font-semibold text-white transition-colors hover:bg-royal"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {ar ? "افتح مختبر الليلة" : "Open Tonight's Lab"}
            </Link>
            <Link
              to="/assistant"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-pearl-border bg-white px-4 text-[11px] font-semibold text-royal transition-colors hover:border-royal/40"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {ar ? "اسأل مساعد العيادة" : "Ask Clinic Assistant"}
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-pearl-border">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-pearl-border bg-pearl text-royal">
                  <Activity className="h-3.5 w-3.5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-navy">
                    {row.routine
                      ? ar
                        ? "تم توليد روتين"
                        : "Routine generated"
                      : ar
                        ? "تم حفظ الاستبيان السريري"
                        : "Clinical intake saved"}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {row.concerns || (ar ? "بدون مخاوف مسجّلة" : "No concerns recorded")}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[10px] text-muted-foreground">
                {row.date.toLocaleDateString(ar ? "ar" : "en-GB")}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-auto pt-4 text-[10px] leading-5 text-muted-foreground">
        {ar
          ? "نتائج فحص المكوّنات لا تُحفظ في هذه النسخة، لذلك تبقى الحالة UNKNOWN حتى تُفعّل قواعد مُراجعة."
          : "Ingredient screening results are not stored in this version, so verdicts stay UNKNOWN until reviewed rules are active."}
      </p>
    </section>
  );
}