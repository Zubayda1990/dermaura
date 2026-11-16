export const DECISION_TONES = {
  ANSWER: {
    dot: "bg-emerald-500",
    chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    labelAr: "إجابة",
    labelEn: "ANSWER",
  },
  CLARIFY: {
    dot: "bg-amber-400",
    chip: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    labelAr: "استيضاح",
    labelEn: "CLARIFY",
  },
  INSUFFICIENT_EVIDENCE: {
    dot: "bg-orange-500",
    chip: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30",
    labelAr: "دليل غير كافٍ",
    labelEn: "INSUFFICIENT EVIDENCE",
  },
  ESCALATE: {
    dot: "bg-red-500",
    chip: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",
    labelAr: "إحالة",
    labelEn: "ESCALATE",
  },
};

export function decisionTone(decision) {
  return DECISION_TONES[decision] || DECISION_TONES.INSUFFICIENT_EVIDENCE;
}