import React from "react";
import { CheckCircle2, CircleAlert, XCircle, ShieldCheck } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";
import { decisionTone } from "@/components/competition-demo/decisionTone";

const STEPS = [
  { en: "Understand", ar: "فهم" },
  { en: "Retrieve", ar: "استرجاع" },
  { en: "Verify", ar: "تحقق" },
  { en: "Decide", ar: "قرار" },
  { en: "Respond", ar: "استجابة" },
  { en: "Trace", ar: "تتبّع" },
];

const DECISIONS = [
  { key: "ANSWER", icon: CheckCircle2 },
  { key: "CLARIFY", icon: CircleAlert },
  { key: "INSUFFICIENT_EVIDENCE", icon: XCircle },
  { key: "ESCALATE", icon: ShieldCheck },
];

export default function DecisionLoop({ isAr }) {
  return (
    <SectionShell
      eyebrow={isAr ? "حلقة القرار" : "The agent decision loop"}
      title={isAr ? "كيف يتحول السؤال إلى قرار" : "How a question becomes a decision"}
    >
      <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {STEPS.map((step, index) => (
          <li
            key={step.en}
            className="rounded-2xl border border-border bg-muted/40 px-3 py-3 text-center"
          >
            <span className="text-[10px] font-bold text-primary">{index + 1}</span>
            <p className="mt-1 text-xs font-semibold leading-5">{isAr ? step.ar : step.en}</p>
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-2xl border border-primary/20 bg-primary/5 p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          {isAr ? "حد القرار المحكوم" : "Governed decision boundary"}
        </p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {isAr
            ? "إشارة أمان → إحالة. نقص السياق → استيضاح. عدم كفاية الدليل المراجَع → امتناع عن التوصية. اكتمال بوابة الدليل → إجابة ضمن النطاق."
            : "Safety signal → escalate. Missing context → clarify. Insufficient reviewed evidence → withhold. Complete evidence gate → answer within scope."}
        </p>
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {DECISIONS.map(({ key, icon: Icon }) => {
          const tone = decisionTone(key);
          return (
            <div key={key} className="flex items-center gap-3 rounded-2xl border border-border p-3.5">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tone.dot}`} />
              <Icon className="w-4 h-4 shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold tracking-wide">{isAr ? tone.labelAr : tone.labelEn}</span>
            </div>
          );
        })}
      </div>
    </SectionShell>
  );
}