import React from "react";
import { CircleAlert, ShieldCheck, GitBranch } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";

export default function ProblemSection({ isAr }) {
  const points = [
    {
      icon: CircleAlert,
      ar: "المعرفة غير المراجَعة قد تنتج إرشادًا غير موثوق.",
      en: "Unreviewed knowledge can produce unreliable guidance.",
    },
    {
      icon: GitBranch,
      ar: "الإجابة الواثقة ليست دائمًا إجابة مناسبة.",
      en: "A confident answer is not always an appropriate answer.",
    },
    {
      icon: ShieldCheck,
      ar: "أسئلة العناية بالبشرة قد تتطلب استيضاحًا، أو حجبًا للدليل، أو إحالة.",
      en: "Skincare questions can require clarification, evidence withholding, or escalation.",
    },
  ];

  return (
    <SectionShell
      eyebrow={isAr ? "المشكلة" : "The problem"}
      title={isAr ? "الذكاء الاصطناعي يستطيع الإجابة. السؤال الحقيقي: هل يجب أن يجيب؟" : "AI can answer. The real question is: should it?"}
    >
      <ul className="space-y-3">
        {points.map(({ icon: Icon, ar, en }) => (
          <li key={en} className="flex items-start gap-3 rounded-2xl bg-muted/50 p-4">
            <Icon className="mt-0.5 w-4 h-4 shrink-0 text-primary" />
            <span className="text-sm leading-6">{isAr ? ar : en}</span>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}