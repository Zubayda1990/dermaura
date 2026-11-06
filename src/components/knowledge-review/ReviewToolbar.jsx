import React from "react";
import { Search } from "lucide-react";
import { LANES, STATES } from "@/lib/knowledgeReview";

const selectClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary";

export default function ReviewToolbar({ filters, onChange, sources, isAr, resultCount }) {
  const update = (patch) => onChange({ ...filters, ...patch });
  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <div className="relative">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
          placeholder={isAr ? "ابحث بمعرّف السجل أو الموضوع أو المصدر..." : "Search by record id, topic or source..."}
          className="w-full bg-background border border-border rounded-xl ps-9 pe-3 py-2.5 text-sm focus:outline-none focus:border-primary"
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <select value={filters.state} onChange={(event) => update({ state: event.target.value })} className={selectClass}>
          <option value="all">{isAr ? "كل الحالات" : "All statuses"}</option>
          {STATES.map((state) => (
            <option key={state.key} value={state.key}>
              {isAr ? state.ar : state.en}
            </option>
          ))}
        </select>
        <select value={filters.lane} onChange={(event) => update({ lane: event.target.value })} className={selectClass}>
          <option value="all">{isAr ? "كل التخصصات" : "All disciplines"}</option>
          {LANES.map((lane) => (
            <option key={lane.key} value={lane.key}>
              {isAr ? lane.ar : lane.en}
            </option>
          ))}
        </select>
        <select value={filters.source} onChange={(event) => update({ source: event.target.value })} className={selectClass}>
          <option value="all">{isAr ? "كل المصادر" : "All sources"}</option>
          {(sources || []).map((source) => (
            <option key={source.source_id} value={source.source_id}>
              {source.source_id}
            </option>
          ))}
        </select>
        <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-muted-foreground">
          <span>{isAr ? "النتائج" : "Results"}</span>
          <span className="font-semibold text-foreground tabular-nums">{resultCount}</span>
        </div>
      </div>
    </div>
  );
}