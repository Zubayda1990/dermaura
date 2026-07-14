import React from "react";

export default function StepShell({ title, subtitle }) {
  return (
    <div>
      <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground leading-tight">
        {title}
      </h2>
      <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{subtitle}</p>
    </div>
  );
}