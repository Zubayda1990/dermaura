import React from "react";
import { motion } from "framer-motion";
import { FlaskConical, Leaf, Clock, Stethoscope } from "lucide-react";
import ResultCard from "@/components/ai-results/ResultCard";
import { useLanguage } from "@/lib/LanguageContext";

export default function ResultRoutine({ row, index }) {
  const { t, isRTL } = useLanguage();
  const notSpecified = isRTL ? "غير محدد" : "Not specified";
  const hasSymptoms = row.symptoms && String(row.symptoms).trim();
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className="space-y-3"
    >
      {hasSymptoms && (
        <div className="text-xs text-[#001A4D]/50 px-1 leading-relaxed">
          <span className="font-semibold text-[#001A4D]/70">{t("clinic.matchedSymptoms")}:</span>{" "}
          {row.symptoms}
        </div>
      )}
      <ResultCard icon={FlaskConical} label={t("clinic.activeTreatment")} value={row.cosmetic_active_ingredient} />
      <ResultCard icon={Leaf} label={t("clinic.botanicalSupport")} value={row.korean_herbal_extract} />
      <ResultCard icon={Clock} label={t("clinic.expectedTimeframe")} value={row.expected_timeframe} emptyLabel={notSpecified} />
      <ResultCard icon={Stethoscope} label={t("clinic.doctorAdvice")} value={row.lifestyle_recommendation} />
    </motion.section>
  );
}