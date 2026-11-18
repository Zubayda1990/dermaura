import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import SectionShell from "@/components/competition-demo/SectionShell";
import DemoCaseCard from "@/components/competition-demo/DemoCaseCard";
import { buildProof } from "@/lib/judgeDemoProof";

const LABELS = ["Case A", "Case B", "Case C", "Case D"];

export default function LiveProofSection({ isAr }) {
  const [state, setState] = useState({ loading: true, runs: [] });

  useEffect(() => {
    let alive = true;
    (async () => {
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
      if (alive) setState({ loading: false, runs });
    })();
    return () => {
      alive = false;
    };
  }, []);

  const proof = buildProof(undefined, state.runs);
  const hasValidated = proof.some((item) => item.status === "validated");

  return (
    <SectionShell
      eyebrow={isAr ? "الإثبات الحي" : "Live proof"}
      title={isAr ? "أربع حالات، أربع قرارات سلوكية" : "Four cases, four behavioral decisions"}
      note={
        isAr
          ? "النتائج أدناه مقروءة من تشغيلات الوكيل الحقيقية المحفوظة. لا تُضاف أي نتيجة يدويًا."
          : "The results below are read from stored real agent runs. No result is added by hand."
      }
    >
      {state.loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-52 rounded-2xl border border-border shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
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