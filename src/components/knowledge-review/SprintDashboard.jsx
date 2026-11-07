import React from "react";

const ROWS = [
  { key: "ready", en: "Ready for human decision", ar: "جاهز لقرار بشري", tone: "border-emerald-500/30 bg-emerald-500/5" },
  { key: "qualification", en: "Qualification required", ar: "مؤهل مطلوب", tone: "border-amber-500/30 bg-amber-500/5" },
  { key: "regulatory", en: "Regulatory blocked", ar: "محجوب تنظيميًا", tone: "border-sky-500/30 bg-sky-500/5" },
  { key: "page", en: "Source / page blocked", ar: "محجوب بسبب الدليل/الصفحة", tone: "border-violet-500/30 bg-violet-500/5" },
  { key: "bolognia", en: "Bolognia source identity blocked", ar: "محجوب لهوية مصدر بولونيا", tone: "border-orange-500/30 bg-orange-500/5" },
  { key: "approved", en: "Approved", ar: "معتمد", tone: "border-border bg-muted/40" },
  { key: "retired", en: "Rejected / retired", ar: "مرفوض / مسحوب", tone: "border-border bg-muted/40" },
];

export default function SprintDashboard({ buckets, progress, isAr }) {
  const pct = progress.required ? Math.round((progress.submitted / progress.required) * 100) : 0;

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h3 className="text-sm font-heading font-semibold">{isAr ? "لوحة السبرنت" : "Sprint dashboard"}</h3>

      <div className="mt-3 rounded-xl border border-border bg-muted/30 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-medium">
            {isAr ? "قرارات بشرية مسجّلة" : "Recorded human decisions"}
          </span>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {progress.submitted}/{progress.required} · {progress.completeClaims}/{progress.total}{" "}
            {isAr ? "ادعاء مكتمل" : "claims complete"}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
          {isAr
            ? "يُحسب الاكتمال فقط عند تقديم قرار صريح لكل تخصص مطلوب. وجود النموذج لا يُحتسب."
            : "Completion counts only an explicitly submitted decision for every required discipline. An available form is never counted."}
        </p>
      </div>

      <div className="mt-2.5 space-y-2">
        {ROWS.map((row) => {
          const items = buckets[row.key] || [];
          return (
            <div key={row.key} className={`rounded-xl border px-3 py-2 ${row.tone}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold">{isAr ? row.ar : row.en}</span>
                <span className="text-[11px] tabular-nums text-muted-foreground">{items.length}</span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-muted-foreground break-words">
                {items.length ? items.map((claim) => claim.claim_id).join(" · ") : isAr ? "لا شيء" : "None"}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}