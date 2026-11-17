import React from "react";
import { cn } from "@/lib/utils";

/**
 * Small origin label that tells the reader where a block on the Results screen
 * comes from: something they reported, an AI interpretation, an evidence-backed
 * record, or a safety / referral notice.
 */
const TONES = {
  reported: "bg-secondary text-secondary-foreground",
  ai: "bg-accent text-accent-foreground",
  evidence: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  safety: "bg-amber-50 text-amber-700 border border-amber-200",
};

export default function SourceTag({ tone = "reported", label }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap",
        TONES[tone] || TONES.reported
      )}
    >
      {label}
    </span>
  );
}