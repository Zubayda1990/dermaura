import React from "react";
import { Link } from "react-router-dom";
import { Play, FlaskConical, Sparkles } from "lucide-react";

export default function DemoHero({ isAr }) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-border bg-card p-6 sm:p-10 premium-shadow">
      <div className="absolute -top-24 -end-24 w-64 h-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-semibold text-primary">
          <Sparkles className="w-3.5 h-3.5" />
          {isAr ? "عرض أمام لجنة التحكيم" : "Judge Demo"}
        </span>

        <h1 className="mt-5 text-2xl sm:text-4xl font-heading font-semibold tracking-tight leading-tight">
          Zabella Evidence-Governed AI Skincare Advisor
        </h1>
        <p className="mt-3 text-base sm:text-lg font-medium text-primary">
          {isAr
            ? "العناية بالبشرة تبدأ بالدليل، لا بالتخمين."
            : "Skincare guidance should start with evidence, not guesses."}
        </p>
        <p className="mt-3 max-w-3xl text-sm sm:text-base text-muted-foreground leading-7">
          {isAr
            ? "Zabella لا تولّد إجابة فقط. تسترجع المعرفة المراجَعة، تتحقق من كفاية الدليل، ثم تقرر: تُجيب، تستوضح، تحجب، أو تحيل."
            : "Zabella does not simply generate an answer. It retrieves reviewed knowledge, verifies whether the evidence is sufficient, and decides whether to answer, clarify, withhold, or escalate."}
        </p>

        <div className="mt-5 flex flex-wrap gap-2" aria-label={isAr ? "قرارات الوكيل" : "Agent decisions"}>
          {(isAr ? ["يُجيب", "يستوضح", "يحجب", "يُحيل"] : ["Answer", "Clarify", "Withhold", "Escalate"]).map((label) => (
            <span key={label} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[11px] font-semibold text-primary">
              {label}
            </span>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground min-h-[44px]"
          >
            <Play className="w-4 h-4" />
            {isAr ? "افتح الوكيل الحي" : "Open Live Agent"}
          </Link>
          <Link
            to="/agent-evaluation-lab"
            className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold min-h-[44px] hover:border-primary/40"
          >
            <FlaskConical className="w-4 h-4" />
            {isAr ? "افتح مختبر التقييم" : "Open Evaluation Lab"}
          </Link>
        </div>
      </div>
    </section>
  );
}