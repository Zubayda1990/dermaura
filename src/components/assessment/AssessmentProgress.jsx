import React from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/LanguageContext";

export default function AssessmentProgress({ current, total }) {
  const { t } = useLanguage();
  const pct = (current / total) * 100;
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs font-medium text-[#001A4D]/60">{t("assess.step")} {current} {t("assess.of")} {total}</span>
        <span className="text-xs font-semibold text-[#001A4D]">{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#001A4D]/10 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-[#001A4D]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}