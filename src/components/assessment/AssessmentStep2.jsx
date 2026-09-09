import React from "react";
import { Droplet, Sun, Contrast, Shield } from "lucide-react";

const OPTIONS = [
  { value: "Oily", icon: Droplet, desc: "Excess shine, prone to breakouts" },
  { value: "Dry", icon: Sun, desc: "Tight, flaky, lacks moisture" },
  { value: "Combination", icon: Contrast, desc: "Oily T-zone, dry cheeks" },
  { value: "Sensitive", icon: Shield, desc: "Reacts easily, redness-prone" },
];

export default function AssessmentStep2({ value, onSelect }) {
  return (
    <div>
      <h2 className="font-heading text-xl font-semibold mb-1">Your Skin Type</h2>
      <p className="text-sm text-[#001A4D]/60 mb-6">
        Select the option that best describes your skin.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map(({ value: v, icon: Icon, desc }) => {
          const active = value === v;
          return (
            <button
              key={v}
              onClick={() => onSelect(v)}
              className={`relative text-left p-4 rounded-2xl border transition-all ${
                active
                  ? "border-[#001A4D] bg-[#001A4D] text-white shadow-lg"
                  : "border-[#001A4D]/15 bg-white text-[#001A4D] hover:border-[#001A4D]/40"
              }`}
            >
              <Icon className="w-6 h-6 mb-3" />
              <div className="font-semibold text-base">{v}</div>
              <div className={`text-xs mt-1 ${active ? "text-white/70" : "text-[#001A4D]/50"}`}>
                {desc}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}