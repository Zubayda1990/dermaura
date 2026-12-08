import React from "react";

export default function ResultCard({ icon: Icon, label, value, emptyLabel = "—" }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-4 sm:p-5 pearl-glow h-auto self-start">
      <div className="flex items-center gap-2 mb-2.5">
        <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-foreground" />
        </div>
        <span className="text-sm font-semibold tracking-[0.15em] uppercase text-muted-foreground">
          {label}
        </span>
      </div>
      <p className="text-sm font-medium whitespace-pre-wrap break-words leading-7 text-foreground">
        {value && String(value).trim() ? value : (emptyLabel || "—")}
      </p>
    </div>
  );
}