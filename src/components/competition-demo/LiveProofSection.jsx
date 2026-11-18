import React, { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { RefreshCw, DatabaseZap } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";
import DemoCaseCard from "@/components/competition-demo/DemoCaseCard";
import { buildProof } from "@/lib/judgeDemoProof";

const LABELS = ["Case A", "Case B", "Case C", "Case D"];

export default function LiveProofSection({ isAr }) {
  const [state, setState] = useState({ loading: true, runs: [], error: "" });

  const loadRuns = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const response = await base44.functions.invoke("getJudgeDemoProof", {});
      const cases = Array.isArray(response?.data?.cases) ? response.data.cases : [];
      const runs = cases.filter(Boolean).map((run) => ({
        ...run,
        source_trace: JSON.stringify(run.trace_steps || []),
      }));
      setState({ loading: false, runs, refreshedAt: new Date(), error: "" });
    } catch (error) {
      setState({
        loading: false,
        runs: [],
        refreshedAt: new Date(),
        error: error?.message || "Could not load judge proof.",
      });
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const proof = buildProof(undefined, state.runs);
  const hasValidated = proof.some((item) => item.status === "validated");
  const liveCount = proof.filter((item) => item.status !== "validated").length;

  return (
    <SectionShell
      eyebrow={isAr ? "الإثبات الحي" : "Live proof"}
      title={isAr ? "أربع حالات، أربع قرارات سلوكية" : "Four cases, four behavioral decisions"}
      note={
        isAr
          ? "النتائج الحية تُقرأ من تشغيلات الوكيل المحفوظة؛ والحالات التي لا تملك تشغيلًا محفوظًا تبقى موسومة بوضوح كسيناريو موثّق."
          : "Live results are read from stored agent runs; cases without a stored run remain clearly labeled as validated scenarios."
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <DatabaseZap className="h-4 w-4 text-primary" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-primary">
              {isAr ? "مصدر الحقيقة" : "Source of truth"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {isAr ? liveCount + " من 4 حالات لها تشغيل حي محفوظ" : liveCount + " of 4 cases have a stored live run"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadRuns}
          disabled={state.loading}
          className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-[10px] font-semibold disabled:opacity-50"
        >
          <RefreshCw className={"h-3.5 w-3.5 " + (state.loading ? "animate-spin" : "")} />
          {isAr ? "تحديث سجل التشغيل" : "Refresh run ledger"}
        </button>
      </div>

      {state.error && !state.loading && (
        <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-[11px] leading-5 text-muted-foreground">
          {isAr
            ? "تعذر تحميل الإسقاط الحي، لذلك لن نعرض نتائج حية غير متحقق منها."
            : "The live proof projection could not be loaded, so unverified live results are not shown."}
        </div>
      )}

      {state.loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-52 rounded-2xl border border-border shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {proof.map((item, index) => (
            <DemoCaseCard key={item.id} label={LABELS[index]} item={item} isAr={isAr} />
          ))}
        </div>
      )}

      {!state.loading && hasValidated && (
        <p className="mt-4 text-[11px] leading-5 text-muted-foreground">
          {isAr
            ? "الحالات الموسومة «سيناريو موثّق» معروضة من عقد التقييم لأن تشغيلًا حيًا محفوظًا غير متاح لها."
            : "Cases marked “Validated scenario” come from the evaluation contract because no stored live run was available for them."}
        </p>
      )}

      {!state.loading && state.refreshedAt && (
        <p className="mt-2 text-[9px] text-muted-foreground">
          {isAr ? "آخر تحديث للسجل: " : "Ledger refreshed: "}
          {state.refreshedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </p>
      )}
    </SectionShell>
  );
}