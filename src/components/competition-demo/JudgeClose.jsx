import React from "react";

export default function JudgeClose({ isAr }) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-primary/25 bg-primary/5 p-6 sm:p-10">
      <div className="absolute -bottom-24 -start-16 w-64 h-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative">
        <p className="text-lg sm:text-2xl font-heading font-semibold leading-snug tracking-tight">
          {isAr
            ? "الدليل ليس شيئًا يستشهد به الوكيل فقط. إنه جزء من طريقة اتخاذ القرار."
            : "Evidence is not just something the agent cites. It is part of the agent's decision-making."}
        </p>
        <p className="mt-4 max-w-3xl text-sm sm:text-base text-muted-foreground leading-7">
          {isAr
            ? "Zabella تحوّل الذكاء الاصطناعي للعناية بالبشرة من توليد إجابة إلى دعم قرار محكوم بالدليل."
            : "Zabella turns skincare AI from answer generation into evidence-governed decision support."}
        </p>
      </div>
    </section>
  );
}