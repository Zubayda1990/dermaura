import React from "react";
import { Droplet, Sun, Contrast, Shield } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

const OPTIONS = [
  { value: "Oily", icon: Droplet, labelKey: "assess.skinOily", descKey: "assess.skinOilyDesc" },
  { value: "Dry", icon: Sun, labelKey: "assess.skinDry", descKey: "assess.skinDryDesc" },
  { value: "Combination", icon: Contrast, labelKey: "assess.skinCombo", descKey: "assess.skinComboDesc" },
  { value: "Sensitive", icon: Shield, labelKey: "assess.skinSensitive", descKey: "assess.skinSensitiveDesc" },
];

export default function AssessmentStep2({ value, onSelect }) {
  const { t } = useLanguage();
  return (
    <div>
      <h2 className="font-heading text-xl font-semibold mb-1">{t("assess.step2Title")}</h2>
      <p className="text-sm text-[#001A4D]/60 mb-6">{t("assess.step2Sub")}</p>
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map(({ value: v, icon: Icon, labelKey, descKey }) => {
          const active = value === v;
          return (
            <button
              key={v}
              onClick={() => onSelect(v)}
              className={`relative text-start p-4 rounded-2xl border transition-all ${
                active
                  ? "border-[#001A4D] bg-[#001A4D] text-white shadow-lg"
                  : "border-[#001A4D]/15 bg-white text-[#001A4D] hover:border-[#001A4D]/40"
              }`}
            >
              <Icon className="w-6 h-6 mb-3" />
              <div className="font-semibold text-base">{t(labelKey)}</div>
              <div className={`text-xs mt-1 ${active ? "text-white/70" : "text-[#001A4D]/50"}`}>
                {t(descKey)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}