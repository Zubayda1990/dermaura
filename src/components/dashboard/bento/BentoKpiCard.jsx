import React from "react";
import { Link } from "react-router-dom";

const SIZE = 44;
const R = 18.5;
const C = 2 * Math.PI * R;

/**
 * Compact white bento KPI card with a minimal circular ring icon.
 * `ring` is 0–100 and reflects real state; pass null for no measurement.
 */
export default function BentoKpiCard({ icon: Icon, eyebrow, value, caption, ring = null, badge = null, to = "", demoKey = undefined }) {
  const pct = typeof ring === "number" ? Math.min(100, Math.max(0, ring)) : null;

  const card = (
    <div
      data-demo={demoKey}
      className="pearl-card flex h-full flex-col rounded-3xl p-4 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="relative grid h-11 w-11 shrink-0 place-items-center">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-11 w-11 -rotate-90" aria-hidden="true">
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke="hsl(var(--pearl-border))"
              strokeWidth="2.5"
            />
            {pct !== null && (
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                fill="none"
                stroke="hsl(var(--royal))"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C - (C * pct) / 100}
                className="transition-all duration-700"
              />
            )}
          </svg>
          <Icon className="h-4 w-4 text-royal" strokeWidth={1.7} />
        </div>
        {badge}
      </div>

      <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {eyebrow}
      </p>
      <p className="mt-1.5 text-[15px] font-semibold leading-5 text-navy">{value}</p>
      <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{caption}</p>
    </div>
  );

  if (!to) return card;

  return (
    <Link
      to={to}
      className="group block h-full rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-2"
    >
      {card}
    </Link>
  );
}