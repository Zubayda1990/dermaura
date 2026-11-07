import React from "react";
import { ClipboardList } from "lucide-react";

const TONES = {
  emerald: "border-emerald-500/25 bg-emerald-500/5",
  amber: "border-amber-500/25 bg-amber-500/5",
  red: "border-destructive/25 bg-destructive/5",
  purple: "border-violet-500/25 bg-violet-500/5",
};

export default function SubmissionEvidenceChecklist({ checklist, isAr }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-2">
        <ClipboardList className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
        <div>
          <h3 className="text-sm font-heading font-semibold">
            {isAr ? "قائمة أدلة التقديم" : "Submission Evidence Checklist"}
          </h3>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {isAr
              ? "ما يلزم بالضبط لتحريك كل ادعاء موقوف، مقسَّمًا حسب مصدر الدليل."
              : "Exactly what is needed to move each blocked claim forward, split by where the evidence comes from."}
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 lg:grid-cols-2">
        {checklist.map((group) => (
          <div key={group.key} className={`rounded-xl border p-3 ${TONES[group.tone] || "border-border bg-muted/40"}`}>
            <p className="text-[11px] font-semibold">{isAr ? group.ar : group.en}</p>
            <ul className="mt-1.5 space-y-1.5">
              {group.items.map((item) => (
                <li key={item.en} className="rounded-lg border border-border bg-card px-2.5 py-2">
                  <p className="text-[10px] leading-relaxed">{isAr ? item.ar : item.en}</p>
                  <p className="mt-1 font-mono text-[9px] text-muted-foreground">{item.claims.join(" · ")}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}