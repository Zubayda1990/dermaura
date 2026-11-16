import React from "react";
import { ShieldCheck } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";

export default function GovernanceSection({ isAr }) {
  const rules = [
    {
      ar: "المعرفة غير المراجَعة محجوبة.",
      en: "Unreviewed knowledge is blocked.",
    },
    {
      ar: "حالة الدليل تهم.",
      en: "Evidence status matters.",
    },
    {
      ar: "نقص الدليل لا يتحول إلى تخمين.",
      en: "Insufficient evidence does not become a guess.",
    },
    {
      ar: "الحالات الحساسة للسلامة يمكن إحالتها.",
      en: "Safety-sensitive cases can escalate.",
    },
  ];

  return (
    <SectionShell
      eyebrow={isAr ? "الحوكمة" : "Governance"}
      title={isAr ? "أربع قواعد تحكم كل إجابة" : "Four rules that govern every answer"}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {rules.map((rule, index) => (
          <div key={rule.en} className="flex items-start gap-3 rounded-2xl border border-border p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="text-[10px] font-bold text-muted-foreground">{`0${index + 1}`}</p>
              <p className="mt-1 text-sm leading-6">{isAr ? rule.ar : rule.en}</p>
            </div>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}