import React from "react";
import { CheckCircle2 } from "lucide-react";

export default function WorkWeCanFinish({ tasks, isAr }) {
  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
      <h2 className="flex items-center gap-2 text-sm font-heading font-semibold">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        {isAr ? "عمل يمكن إنجازه الآن" : "Work We Can Finish Now"}
      </h2>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        {isAr
          ? "مهام لا تحتاج أي مراجع بشري ولا أي هوية أو مؤهل. لا تُغيّر أي قرار اعتماد."
          : "Tasks that need no human reviewer and no identity or qualification. They change no approval decision."}
      </p>
      <ol className="mt-3 space-y-2">
        {tasks.map((task, index) => (
          <li key={task.key} className="rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0 rounded-full border border-border bg-muted/60 px-1.5 text-[10px] font-semibold tabular-nums">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium leading-snug">{isAr ? task.ar : task.en}</p>
                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{task.claims.join(" · ")}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{isAr ? task.what.ar : task.what.en}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}