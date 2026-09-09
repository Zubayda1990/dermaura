import React from "react";
import { Check, Circle, Palette, Clock, Grid } from "lucide-react";

const OPTIONS = [
  { value: "Acne", icon: Circle },
  { value: "Pigmentation", icon: Palette },
  { value: "Aging", icon: Clock },
  { value: "Pores", icon: Grid },
];

export default function AssessmentStep3({ selected, onToggle }) {
  return (
    <div>
      <h2 className="font-heading text-xl font-semibold mb-1">Main Skin Concerns</h2>
      <p className="text-sm text-[#001A4D]/60 mb-6">Select all that apply.</p>
      <div className="flex flex-wrap gap-3">
        {OPTIONS.map(({ value, icon: Icon }) => {
          const active = selected.includes(value);
          return (
            <button
              key={value}
              onClick={() => onToggle(value)}
              className={`flex items-center gap-2 px-5 py-3 rounded-full border font-medium text-sm transition-all ${
                active
                  ? "border-[#001A4D] bg-[#001A4D] text-white shadow-md"
                  : "border-[#001A4D]/15 bg-white text-[#001A4D] hover:border-[#001A4D]/40"
              }`}
            >
              <Icon className="w-4 h-4" />
              {value}
              {active && <Check className="w-4 h-4" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}