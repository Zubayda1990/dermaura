import React from "react";

export default function ResultCard({ icon: Icon, label, value, emptyLabel }) {
  return (
    <div className="bg-white rounded-2xl border border-[#001A4D]/10 p-4 sm:p-5 pearl-glow h-auto self-start">
      <div className="flex items-center gap-2 mb-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#001A4D]/5 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-[#001A4D]" />
        </div>
        <span className="text-[11px] font-semibold tracking-[0.15em] uppercase text-[#001A4D]/60">
          {label}
        </span>
      </div>
      <p className="text-sm font-medium whitespace-pre-wrap break-words leading-7 text-[#001A4D]">
        {value && String(value).trim() ? value : (emptyLabel || "—")}
      </p>
    </div>
  );
}