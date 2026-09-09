import React from "react";
import { Check, Circle, Palette, Clock, Grid } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

const OPTIONS = [
  { value: "Acne", icon: Circle, labelKey: "assess.concernAcne" },
  { value: "Pigmentation", icon: Palette, labelKey: "assess.concernPigmentation" },
  { value: "Aging", icon: Clock, labelKey: "assess.concernAging" },
  { value: "Pores", icon: Grid, labelKey: "assess.concernPores" },
];

export default function AssessmentStep3({ selected, onToggle }) {
  const { t } = useLanguage();
  return (
    <div>
      <h2 className="font-heading text-xl font-semibold mb-1">{t("assess.step3Title")}</h2>
      <p className="text-sm text-[#001A4D]/60 mb-6">{t("assess.step3Sub")}</p>
      <div className="flex flex-wrap gap-3">
        {OPTIONS.map(({ value, icon: Icon, labelKey }) => {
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
              {t(labelKey)}
              {active && <Check className="w-4 h-4" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}