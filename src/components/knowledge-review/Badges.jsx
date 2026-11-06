import React from "react";
import { LANES, MISSING_LABELS, laneLabel, stateMeta } from "@/lib/knowledgeReview";
import { DISCIPLINES, pick } from "@/lib/reviewCenter";

export function RoleChips({ roles, isAr }) {
  if (!roles || roles.length === 0) {
    return <span className="text-[10px] text-muted-foreground">{isAr ? "لا تخصص محدد" : "No discipline set"}</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((role) => (
        <span key={role} className="px-2 py-0.5 rounded-full border border-border bg-accent/60 text-[10px] text-foreground/80">
          {pick(DISCIPLINES, role, isAr ? "ar" : "en")}
        </span>
      ))}
    </div>
  );
}

export function StatusPill({ state, isAr }) {
  const meta = stateMeta(state);
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-medium ${meta.className}`}>
      {isAr ? meta.ar : meta.en}
    </span>
  );
}

export function LaneChips({ lanes, isAr, max = 3 }) {
  const list = (lanes || []).slice(0, max);
  const rest = (lanes || []).length - list.length;
  return (
    <div className="flex flex-wrap gap-1">
      {list.map((key) => (
        <span key={key} className="px-2 py-0.5 rounded-full border border-border bg-accent/60 text-[10px] text-foreground/80">
          {laneLabel(key, isAr)}
        </span>
      ))}
      {rest > 0 && <span className="text-[10px] text-muted-foreground">+{rest}</span>}
      {lanes && lanes.length === 0 && <span className="text-[10px] text-muted-foreground">{isAr ? "بلا تصنيف" : "Unclassified"}</span>}
    </div>
  );
}

export function MissingChips({ missing, isAr }) {
  if (!missing || missing.length === 0) {
    return <span className="text-[10px] text-emerald-700 dark:text-emerald-400">{isAr ? "مكتمل التوثيق" : "Documentation complete"}</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {missing.map((key) => (
        <span key={key} className="px-2 py-0.5 rounded-full border border-amber-500/25 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400">
          {isAr ? MISSING_LABELS[key]?.ar : MISSING_LABELS[key]?.en || key}
        </span>
      ))}
    </div>
  );
}

export const LANE_ORDER = LANES.map((lane) => lane.key);