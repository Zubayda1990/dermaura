import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, FlaskConical, MessageSquare } from "lucide-react";

export default function EvidenceGateCard({ ar }) {
  const steps = [
    {
      title: ar ? "إدخال منظّم وقائمة INCI" : "Structured intake & INCI input",
      body: ar ? "ملف بشرة وسياق مناخي وقائمة مكوّنات واضحة." : "Skin profile, climate context, and a clear ingredient list.",
    },
    {
      title: ar ? "بوابة أدلة مملوكة للكود" : "Code-owned evidence & red-flag gate",
      body: ar ? "لا تُستخدم معرفة قبل اجتياز فحص المصدر والأعلام الحمراء." : "No knowledge is used before the source and red-flag checks pass.",
    },
    {
      title: ar ? "قرار محكوم: إجابة · استيضاح · حجب · إحالة" : "Governed verdict: answer · clarify · withhold · escalate",
      body: ar ? "عند نقص الدليل لا يُخمَّن الجواب، بل يُحجب أو يُحال." : "When evidence is insufficient the answer is withheld or escalated, never guessed.",
    },
  ];

  return (
    <aside className="navy-card relative flex h-full flex-col overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-6">
      <div className="pointer-events-none absolute -end-16 -top-16 h-44 w-44 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />

      <div className="relative flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/50" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
        </span>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
          {ar ? "بوابة الدليل المباشرة" : "Live evidence gate"}
        </p>
      </div>

      <h2 className="relative mt-3 font-heading text-xl font-semibold leading-snug tracking-[-0.01em]">
        {ar ? "قرارات موثّقة، لا تخمين." : "Verified decisions, never guesses."}
      </h2>
      <p className="relative mt-2 text-[11px] leading-5 text-white/70">
        {ar
          ? "كل سؤال يمر عبر نفس المسار المحكوم قبل أن يصل إليك أي جواب."
          : "Every question runs through the same governed route before any answer reaches you."}
      </p>

      <ol className="relative mt-5 space-y-2.5">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3 rounded-2xl bg-white p-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy text-[10px] font-bold text-white">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold leading-5 text-navy">{step.title}</p>
              <p className="mt-0.5 text-[10px] leading-4 text-[#4A5B73]">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="relative mt-6 flex flex-col gap-2">
        <Link
          to="/tonight-lab"
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-white px-4 text-[12px] font-semibold text-navy transition-transform duration-300 hover:-translate-y-0.5"
        >
          <FlaskConical className="h-4 w-4" strokeWidth={1.8} />
          {ar ? "ابدأ مختبر الليلة" : "Launch Tonight's Lab"}
        </Link>
        <Link
          to="/assistant"
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
        >
          <MessageSquare className="h-4 w-4" strokeWidth={1.8} />
          {ar ? "ابدأ مساعد العيادة" : "Start Clinic Assistant"}
        </Link>
      </div>

      <p className="relative mt-4 flex items-start gap-1.5 text-[10px] leading-4 text-white/60">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
        {ar
          ? "مغلق عند الشك: لا تخرج معرفة غير مراجعة من هذه البوابة."
          : "Fail-closed: no unreviewed knowledge leaves this gate."}
      </p>
    </aside>
  );
}