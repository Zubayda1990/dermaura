import React from "react";

const TONES = {
  green: "verdict-green",
  caution: "verdict-caution",
  avoid: "verdict-avoid",
  unknown: "verdict-unknown",
};

/**
 * Clinical verdict badge. Only ever rendered for a real safety verdict or an
 * honest UNKNOWN / not-checked state — never as decoration.
 */
export default function VerdictBadge({ status = "unknown", label, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
        TONES[status] || TONES.unknown
      } ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}