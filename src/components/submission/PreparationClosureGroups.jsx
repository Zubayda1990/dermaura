import React, { useMemo } from "react";
import { Layers } from "lucide-react";
import { buildClosure } from "@/lib/nonBologniaClosure";

const BLOCKS = [
  {
    key: "preparation",
    en: "Completed preparation",
    ar: "تحضير مكتمل",
    hintEn: "Evidence and locators finished. This is not submission readiness and carries no decision.",
    hintAr: "الدليل والمحددات منجزة. هذا ليس جاهزية تقديم ولا يحمل أي قرار.",
    tone: "border-emerald-500/25 bg-emerald-500/10",
  },
  {
    key: "human",
    en: "Remaining human review",
    ar: "مراجعة بشرية متبقية",
    hintEn: "Reviewer identity, qualification reference and the scoped decision are still missing.",
    hintAr: "هوية المراجع ومرجع المؤهل والقرار محدّد النطاق ما زالت مفقودة.",
    tone: "border-sky-500/25 bg-sky-500/10",
  },
  {
    key: "regulatory",
    en: "Remaining regulatory dependency",
    ar: "تبعية تنظيمية متبقية",
    hintEn: "An official Jordanian document is required. No limit or classification is inferred without it.",
    hintAr: "مطلوب مستند أردني رسمي. ولا يُستنتج أي حد أو تصنيف بدونه.",
    tone: "border-destructive/25 bg-destructive/10",
  },
  {
    key: "evidence",
    en: "Remaining source/evidence dependency",
    ar: "تبعية مصدر/دليل متبقية",
    hintEn: "The textbook cites studies that are not on file, so the primary-trace requirement stays open.",
    hintAr: "يستشهد المرجع بدراسات غير متوفرة، لذا يبقى شرط التتبع إلى المصدر الأولي قائمًا.",
    tone: "border-amber-500/25 bg-amber-500/10",
  },
];

export default function PreparationClosureGroups({ claims, sources, notesByClaim, evidencePrep, isAr }) {
  const { rows } = useMemo(
    () => buildClosure(claims, sources, notesByClaim, evidencePrep),
    [claims, sources, notesByClaim, evidencePrep]
  );

  if (rows.length === 0) return null;

  const pick = {
    preparation: rows.filter((row) => row.workDone),
    human: rows.filter((row) => !row.reviewerId || !row.qualificationPresent),
    regulatory: rows.filter((row) => !!row.regulatory),
    evidence: rows.filter((row) => row.primaryTraceOpen),
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-2">
        <Layers className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
        <div>
          <h2 className="text-sm font-heading font-semibold">
            {isAr ? "ما أُنجز وما تبقّى" : "Completed preparation vs remaining dependencies"}
          </h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {isAr
              ? "أربعة أبعاد منفصلة عن السجلات الحالية. قد يظهر الادعاء في أكثر من بُعد، ولا يُحتسب أي ادعاء جاهزًا للتقديم لمجرد اكتمال تحضيره."
              : "Four separate dimensions read from current records. A claim may appear in more than one, and no claim counts as submission-ready merely because its preparation is complete."}
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {BLOCKS.map((block) => (
          <div key={block.key} className={`rounded-xl border px-3 py-2.5 ${block.tone}`}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-medium">{isAr ? block.ar : block.en}</p>
              <span className="text-xs font-semibold tabular-nums">{pick[block.key].length}</span>
            </div>
            <p className="mt-0.5 font-mono text-[10px] leading-relaxed">
              {pick[block.key].length ? pick[block.key].map((row) => row.id).join(" · ") : "—"}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
              {isAr ? block.hintAr : block.hintEn}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}