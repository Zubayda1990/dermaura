import React from "react";

export default function TrustBadge({ icon: Icon, label }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="w-11 h-11 rounded-full bg-white border border-[#001A4D]/10 flex items-center justify-center pearl-glow">
        <Icon className="w-5 h-5 text-[#001A4D]" />
      </div>
      <span className="text-xs font-medium text-[#001A4D]/70">{label}</span>
    </div>
  );
}