import React from "react";
import { motion } from "framer-motion";

export default function MetricBar({ label, value, delay = 0 }) {
  const getColor = (v) => {
    if (v >= 80) return "bg-[hsl(var(--chart-2))]";
    if (v >= 60) return "bg-primary";
    return "bg-[hsl(var(--destructive))]";
  };

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-sm text-muted-foreground">{value}/100</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${getColor(value)}`}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, delay, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}