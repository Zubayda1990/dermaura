import React, { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { RefreshCw, DatabaseZap } from "lucide-react";
import SectionShell from "@/components/competition-demo/SectionShell";
import DemoCaseCard from "@/components/competition-demo/DemoCaseCard";
import { buildProof } from "@/lib/judgeDemoProof";

const LABELS = ["Case A", "Case B", "Case C", "Case D"];

export default function LiveProofSection({ isAr }) {
  const [state, setState] = useState({ loading: true, runs: [] });

  const loadRuns = useCallback(async () => {
    setState((current) => ({ ...current, loading: true }));
    let runs = [];
    try {
      const page = await base44.entities.AgentEvaluationRun.filter(
        { run_mode: "live" },
        { sort: "-created_date", limit: 30 }
      );
      runs = Array.isArray(page) ? page : page?.items || [];
    } catch {
      runs = [];
    }
    setState({ loading: false, runs, refreshedAt: new Date() });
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
    </SectionShell>
  );
}