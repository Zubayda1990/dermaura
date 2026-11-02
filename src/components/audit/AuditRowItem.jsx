import React from "react";
import { AlertTriangle, FolderOpen } from "lucide-react";
import { RISK_LEVELS } from "@/lib/reviewCenter";
import { evidenceLabel } from "@/lib/evidenceAudit";

const EVIDENCE_CLASSES = {
  supported: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  partially_supported: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  contradicted: "bg-destructive/10 text-destructive border-destructive/25",
  unable_to_verify: "bg-muted text-muted-foreground border-border",
};

export default function AuditRowItem({ row, selected, onSelect, isAr }) {
  const risk = RISK_LEVELS[row.risk.level];
  return (
    <button
      onClick={onSelect}
      className={`w-full text-start rounded-2xl border p-3.5 transition-colors ${
        selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-muted-foreground">{row.claim.claim_id}</span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${risk.className}`}>
          {isAr ? risk.ar : risk.en}
        </span>
      </div>

      <p className="mt-1.5 text-xs text-foreground leading-relaxed line-clamp-3">{row.claim.claim_en}</p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${EVIDENCE_CLASSES[row.status]}`}>
          {evidenceLabel(row.status, isAr)}
        </span>
        <span
          className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
            row.fileAvailable
              ? "bg-card text-muted-foreground border-border"
              : "bg-destructive/10 text-destructive border-destructive/25"
          }`}
        >
          {row.fileAvailable ? (isAr ? "ملف مرتبط" : "File linked") : isAr ? "لا ملف" : "No file"}
        </span>
        {row.conflicts.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="w-3 h-3" />
            {row.conflicts.length}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1 truncate">
          <FolderOpen className="w-3 h-3 shrink-0" />
          <span className="truncate">{row.sourceId || "—"}</span>
        </span>
        <span>
          {row.noteCount} {isAr ? "ملاحظة" : "notes"}
        </span>
      </div>
    </button>
  );
}