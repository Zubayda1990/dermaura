import React from "react";

export default function DashboardHeroRow({ greeting, ar }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{greeting}</p>
        <h1 className="mt-1.5 font-heading text-[1.6rem] font-semibold leading-tight tracking-[-0.02em] text-navy sm:text-[2rem]">
          {ar ? "سلامة العناية بالبشرة القائمة على الدليل" : "Evidence-Governed Skincare Safety"}
        </h1>
      </div>

      <div className="inline-flex w-fit items-center gap-2 rounded-full border border-pearl-border bg-white px-4 py-2.5 shadow-sm">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#157F53]/40" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#157F53]" />
        </span>
        <p className="text-[11px] font-semibold text-navy">
          {ar ? "بوابة الدليل: مفعّلة · حماية مغلقة عند الشك" : "Evidence Gate: Active · Fail-Closed Protected"}
        </p>
      </div>
    </div>
  );
}