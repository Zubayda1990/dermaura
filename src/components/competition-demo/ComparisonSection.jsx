import React from "react";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import SectionShell from "@/components/competition-demo/SectionShell";

export default function ComparisonSection({ isAr }) {
  const { isRTL } = useLanguage();
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const rows = [
    {
      label: isAr ? "روبوت محادثة تقليدي" : "Traditional chatbot",
      steps: isAr ? ["سؤال", "إجابة"] : ["Question", "Answer"],
      tone: "border-border bg-muted/40 text-muted-foreground",
    },
    {
      label: "Zabella",
      steps: isAr
        ? ["سؤال", "دليل", "تحقق", "قرار", "استجابة", "تتبّع"]
        : ["Question", "Evidence", "Verification", "Decision", "Response", "Trace"],
      tone: "border-primary/30 bg-primary/5 text-foreground",
    },
  ];

  return (
    <SectionShell eyebrow={isAr ? "لماذا هذا مختلف" : "Why this is different"}>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.label} className={`rounded-2xl border p-4 ${row.tone}`}>
            <p className="text-[11px] font-semibold uppercase tracking-wide">{row.label}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {row.steps.map((step, index) => (
                <React.Fragment key={step + index}>
                  {index > 0 && <Arrow className="w-3 h-3 shrink-0 opacity-50" />}
                  <span className="rounded-lg bg-card border border-border px-2.5 py-1 text-[11px] font-medium">
                    {step}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 border-s-2 border-primary ps-4 text-sm font-medium leading-7">
        {isAr
          ? "هم لا يبنون ذكاءً اصطناعيًا يعطي إجابة فقط. يبنون نظامًا يقرر متى يُسمح للذكاء الاصطناعي أن يجيب."
          : "They are not just building AI that gives an answer. They are building a system that decides when AI is allowed to answer."}
      </p>
    </SectionShell>
  );
}