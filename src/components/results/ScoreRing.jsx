import React from "react";
import { motion } from "framer-motion";

export default function ScoreRing({ score, size = 120, strokeWidth = 6, label = null }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  // Use design tokens (chart/destructive/border) instead of hardcoded hex/hsl.
  const getColor = (s) => {
    if (s >= 80) return "hsl(var(--chart-2))";
    if (s >= 60) return "hsl(var(--chart-1))";
    return "hsl(var(--destructive))";
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} style={{ stroke: "hsl(var(--border))" }} strokeWidth={strokeWidth} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          style={{ stroke: getColor(score) }}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      {label && <span className="text-xs text-muted-foreground mt-1">{label}</span>}
    </div>
  );
}