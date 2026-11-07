import React from "react";
import { Landmark } from "lucide-react";

const CARDS = {
  "ZG-ANTIP-0003": {
    preserved: {
      en: "Finding preserved: the inspected 2016 JFDA instrument does not establish a numeric 15% aluminium limit. Its text sets no numeric ingredient concentration and refers to the approved specifications (المواصفات المعتمدة) held by the Foundation.",
      ar: "النتيجة محفوظة: تعليمات المؤسسة لسنة 2016 التي فُحصت لا تثبت حدًا رقميًا 15% للألومنيوم. نصها لا يضع حدًا رقميًا لتركيز أي مادة ويحيل إلى المواصفات المعتمدة لدى المؤسسة.",
    },
    forbidden: {
      en: "No aluminium limit is calculated or inferred here.",
      ar: "لا يُحسب أو يُستنتج أي حد للألومنيوم هنا.",
    },
    required: {
      en: "Required next evidence: the applicable current approved specification, or an official current regulatory source that states the limit.",
      ar: "الدليل التالي المطلوب: المواصفات المعتمدة الحالية المعمول بها، أو مصدر تنظيمي رسمي حالي يذكر الحد.",
    },
  },
  "ZG-ANTIP-0009": {
    preserved: {
      en: "Historical U.S. OTC context preserved. The printed pages describe the U.S. OTC position as it stood in 2006 and are recorded as historical background only.",
      ar: "السياق الأمريكي التاريخي محفوظ. تصف الصفحات المطبوعة موقف الولايات المتحدة كما كان في 2006 وتُسجّل كخلفية تاريخية فقط.",
    },
    forbidden: {
      en: "The historical statement is never presented as current Jordanian regulatory guidance.",
      ar: "لا يُقدَّم النص التاريخي أبدًا كإرشاد تنظيمي أردني حالي.",
    },
    required: {
      en: "Required next evidence: current Jordanian regulatory verification remains unresolved unless a current official JFDA source supports it.",
      ar: "الدليل التالي المطلوب: التحقق التنظيمي الأردني الحالي يبقى غير محسوم ما لم يدعمه مصدر رسمي حالي من المؤسسة.",
    },
  },
};

export default function RegulatoryWorklist({ rows, isAr }) {
  return (
    <section className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
      <div className="flex items-start gap-2">
        <Landmark className="w-4 h-4 mt-0.5 shrink-0 text-destructive" />
        <div>
          <h3 className="text-sm font-heading font-semibold">{isAr ? "المجموعة ب — تنظيمي" : "Group B — Regulatory"}</h3>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">ZG-ANTIP-0003 · ZG-ANTIP-0009</p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 lg:grid-cols-2">
        {rows.map((row) => {
          const card = CARDS[row.id];
          return (
            <div key={row.id} className="rounded-xl border border-border bg-card px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] text-muted-foreground">{row.id}</span>
                <span className="text-[10px] font-medium text-destructive">
                  {isAr ? "تنظيمي غير محسوم" : "Regulatory unresolved"}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium leading-snug">{isAr ? row.titleAr : row.titleEn}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{isAr ? card.preserved.ar : card.preserved.en}</p>
              <p className="mt-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-[10px] leading-relaxed text-amber-700 dark:text-amber-400">
                {isAr ? card.forbidden.ar : card.forbidden.en}
              </p>
              <p className="mt-1.5 text-[10px] font-medium leading-relaxed">{isAr ? card.required.ar : card.required.en}</p>
              <p className="mt-1 font-mono text-[9px] text-muted-foreground" dir="ltr">
                {row.locator}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}