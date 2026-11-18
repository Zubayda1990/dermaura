import { analyzeCausality } from "@/lib/causalityDetective";

export function buildProactiveAdjustments({ factors = [], symptoms = [] } = {}) {
  const analysis = analyzeCausality({ factors, symptoms });
  return analysis.insights.map((item, index) => ({
    id: `${item.factor}-${item.symptom}-${item.lagHours}-${index}`,
    type: "pattern_review",
    priority: item.direction === "higher" && item.confidence === "moderate" ? "high" : "medium",
    title: `مراجعة نمط ${item.factorLabel.ar} → ${item.symptomLabel.ar}`,
    body: item.interpretation,
    detail: `ظهر النمط عند تأخر يقارب ${item.lagHours} ساعة، مع متوسط شدة ${item.exposedAverage} مقابل ${item.baselineAverage} في خط الأساس.`,
    action: "review",
    evidence: {
      lagHours: item.lagHours,
      exposedCount: item.exposedCount,
      baselineCount: item.baselineCount,
      confidence: item.confidence,
    },
    safety: "هذه ملاحظة تستحق المراجعة وليست تشخيصًا ولا إثباتًا للسببية. لا تغيّري علاجًا أو دواءً بناءً عليها وحدها.",
  }));
}
