import React from "react";
import moment from "moment";
import { CheckCircle2, Database, Clock } from "lucide-react";
import { decisionTone } from "@/components/competition-demo/decisionTone";

const RESULT_BADGE = {
  live_pass: {
    classes: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    ar: "نجاح حي",
    en: "LIVE PASS",
  },
  live_diff: {
    classes: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    ar: "تشغيل حي · لم يطابق",
    en: "LIVE RUN · DID NOT MATCH",
  },
  validated: {
    classes: "bg-muted text-muted-foreground border-border",
    ar: "سيناريو موثّق",
    en: "VALIDATED SCENARIO",
  },
};

export default function DemoCaseCard({ label, item, isAr }) {
  const tone = decisionTone(item.observedDecision);
  const badge = RESULT_BADGE[item.status];
  const live = item.status !== "validated";

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${badge.classes}`}>
          {isAr ? badge.ar : badge.en}
        </span>
      </div>

      <p className="mt-3 text-sm font-semibold leading-6">{isAr ? item.questionAr : item.questionEn}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold text-muted-foreground">
          {isAr ? "القرار" : "Decision"}
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${tone.chip}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
          {isAr ? tone.labelAr : tone.labelEn}
        </span>
      </div>

      <p className="mt-3 text-xs leading-6 text-muted-foreground">{isAr ? item.explainAr : item.explainEn}</p>

      <div className="mt-auto pt-3">
        {live ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              {isAr ? "تشغيل محفوظ" : "Stored run"}
            </span>
            <span className="font-mono">{item.traceId}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {moment(item.runDate).format("YYYY-MM-DD HH:mm")}
            </span>
          </div>
        ) : (
          <p className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Database className="w-3 h-3" />
            {isAr
              ? "معروض من عقد الاختبار، وليس نتيجة تشغيل حي."
              : "Shown from the evaluation contract, not a live run."}
          </p>
        )}
      </div>
    </article>
  );
}