import React from "react";
import { useLanguage } from "@/lib/LanguageContext";

const STAGE_COLORS = ["hsl(220 100% 20%)", "hsl(220 70% 40%)", "hsl(195 55% 50%)"];

export default function CompletionFunnel({ totalScans, routinesGenerated, premiumUsers }) {
  const { t } = useLanguage();

  const stages = [
    { label: t("dashboard.funnelScans"), value: totalScans, pct: 100 },
    {
      label: t("dashboard.funnelRoutines"),
      value: routinesGenerated,
      pct: totalScans > 0 ? Math.round((routinesGenerated / totalScans) * 100) : 0,
    },
    {
      label: t("dashboard.funnelPremium"),
      value: premiumUsers,
      pct: totalScans > 0 ? Math.round((premiumUsers / totalScans) * 100) : 0,
    },
  ];

  return (
    <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
      <h3 className="text-sm font-semibold mb-4">{t("dashboard.completionFunnel")}</h3>
      <div className="space-y-3">
        {stages.map((stage, i) => (
          <div key={i}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-muted-foreground font-medium">{stage.label}</span>
              <span className="text-foreground font-semibold">
                {stage.value}{" "}
                <span className="text-muted-foreground font-normal">({stage.pct}%)</span>
              </span>
            </div>
            <div className="h-8 bg-muted rounded-lg overflow-hidden">
              <div
                className="h-full rounded-lg flex items-center justify-end px-2 transition-all duration-500"
                style={{
                  width: `${Math.max(stage.pct, 8)}%`,
                  background: STAGE_COLORS[i],
                }}
              >
                <span className="text-[10px] text-white font-medium">{stage.pct}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}