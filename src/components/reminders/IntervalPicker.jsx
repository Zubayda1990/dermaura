import React from "react";

const HOURS = [1, 2, 3, 4, 6, 8, 12];

/** Hour-interval picker for a repeating reminder. */
export default function IntervalPicker({ value, onChange, ar, options = HOURS }) {
  return (
    <div className="flex items-center gap-2 mt-3">
      <span className="text-xs text-muted-foreground">{ar ? "كل" : "Every"}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-lg border border-input bg-background px-2 py-1.5 text-sm text-foreground min-h-[36px]"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <span className="text-xs text-muted-foreground">{ar ? "ساعات" : "hours"}</span>
    </div>
  );
}