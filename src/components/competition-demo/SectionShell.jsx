import React from "react";

export default function SectionShell({ eyebrow, title = null, note = null, children = null }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 premium-shadow">
      {eyebrow && (
        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>
      )}
      {title && (
        <h2 className="mt-2 text-xl sm:text-2xl font-heading font-semibold tracking-tight leading-snug">
          {title}
        </h2>
      )}
      {note && <p className="mt-2 max-w-3xl text-sm text-muted-foreground leading-6">{note}</p>}
      <div className={title ? "mt-5" : ""}>{children}</div>
    </section>
  );
}