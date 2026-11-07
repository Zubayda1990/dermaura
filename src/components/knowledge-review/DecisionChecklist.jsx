import React from "react";
import { Check, X } from "lucide-react";
import { decisionChecklist, canApprove } from "@/lib/knowledgeDecision";

export default function DecisionChecklist({ claim, notes, sources, isAr, showGateNote = true, pending }) {
  const items = decisionChecklist(claim, notes, sources, {
    focusDiscipline: pending?.discipline,
    reviewerName: pending?.reviewerName,
    note: pending?.note,
  });
  const gateOk = canApprove(items);
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-heading font-semibold">{isAr ? "متطلبات الاعتماد" : "Approval requirements"}</h3>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full border ${
            gateOk
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
              : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
          }`}
        >
          {gateOk ? (isAr ? "مستوفاة" : "Complete") : isAr ? `${items.filter((i) => !i.met).length} ناقص` : `${items.filter((i) => !i.met).length} missing`}
        </span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {items.map((item) => (
          <li key={item.key} className="flex items-start gap-2 text-[11px] leading-relaxed">
            <span
              className={`mt-0.5 shrink-0 rounded-full p-0.5 ${
                item.met ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"
              }`}
            >
              {item.met ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
            </span>
            <span className={item.met ? "text-muted-foreground" : "text-foreground"}>{isAr ? item.ar : item.en}</span>
          </li>
        ))}
      </ul>
      {showGateNote && (
        <p className="mt-3 text-[10px] text-muted-foreground leading-relaxed">
          {isAr
            ? "الاعتماد أو الاعتماد المشروط لا يُتاح إلا بعد استيفاء كل البنود أعلاه. لا يوجد اعتماد تلقائي."
            : "Approval or conditional approval unlocks only when every item above is met. Nothing is approved automatically."}
        </p>
      )}
    </div>
  );
}