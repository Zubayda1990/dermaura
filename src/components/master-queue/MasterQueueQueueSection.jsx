import React from "react";

const ROLE_LABELS = {
  dermatologist: { en: "Dermatologist", ar: "طبيب جلدية" },
  cosmetic_scientist: { en: "Cosmetic scientist", ar: "اختصاصي علوم تجميل" },
  pharmacist: { en: "Pharmacist", ar: "صيدلي" },
  regulatory_specialist: { en: "Regulatory specialist", ar: "اختصاصي تنظيمي" },
  governance: { en: "Governance", ar: "حوكمة" },
};

export default function MasterQueueQueueSection({ queue, isAr }) {
  return (
    <section className={`rounded-2xl border p-3.5 ${queue.tone}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono text-muted-foreground">
            {isAr ? `الطابور ${queue.key}` : `QUEUE ${queue.key}`}
          </p>
          <h3 className="text-sm font-heading font-semibold leading-tight">{isAr ? queue.ar : queue.en}</h3>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold tabular-nums">
          {queue.count}
        </span>
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{isAr ? queue.hintAr : queue.hintEn}</p>

      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{isAr ? "معرّفات الادعاءات" : "Claim IDs"}</p>
          <p className="mt-0.5 break-words font-mono text-[10px] leading-relaxed">
            {queue.ids.length ? queue.ids.join(" · ") : "—"}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {isAr ? "التخصصات المطلوبة" : "Required disciplines"}
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed">
            {queue.disciplines.length
              ? queue.disciplines.map((role) => (ROLE_LABELS[role] ? (isAr ? ROLE_LABELS[role].ar : ROLE_LABELS[role].en) : role)).join(" · ")
              : "—"}
          </p>
        </div>
      </div>

      <div className="mt-1.5">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {isAr ? "التبعية المتبقية" : "Remaining dependency"}
        </p>
        <p className="mt-0.5 text-[10px] leading-relaxed">{isAr ? queue.dependencyAr : queue.dependencyEn}</p>
      </div>

      {queue.noteEn && (
        <p className="mt-1.5 border-t border-border/70 pt-1.5 text-[10px] leading-relaxed text-muted-foreground">
          {isAr ? queue.noteAr : queue.noteEn}
        </p>
      )}
    </section>
  );
}