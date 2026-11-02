import React from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { claimIssues, claimRisk, RISK_LEVELS } from "@/lib/reviewCenter";

export default function ClaimRow({ claim, selected, noteCount, onSelect }) {
  const { lang } = useLanguage();
  const risk = claimRisk(claim);
  const issues = claimIssues(claim);
  const level = RISK_LEVELS[risk.level];
  const name = (lang === "ar" ? claim.canonical_name_ar : claim.canonical_name_en) || claim.claim_id;

  return (
    <button
      onClick={onSelect}
      className={`w-full text-start rounded-2xl border px-4 py-3 transition-colors ${
        selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] tracking-wide text-muted-foreground">{claim.claim_id}</span>
        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${level.className}`}>
          {lang === "ar" ? level.ar : level.en}
        </span>
      </div>
      <p className="mt-1.5 text-sm font-medium leading-snug line-clamp-2">{name}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span>{claim.status || "draft"}</span>
        <span className="flex items-center gap-1">
          <ShieldAlert className="w-3 h-3" />
          {noteCount} {lang === "ar" ? "ملاحظة" : noteCount === 1 ? "note" : "notes"}
        </span>
        {issues.length > 0 && (
          <span className="flex items-center gap-1 text-destructive">
            <AlertTriangle className="w-3 h-3" />
            {issues.length} {lang === "ar" ? "فجوة" : issues.length === 1 ? "gap" : "gaps"}
          </span>
        )}
      </div>
    </button>
  );
}