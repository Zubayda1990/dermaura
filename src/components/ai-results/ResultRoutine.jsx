import React from "react";
import { motion } from "framer-motion";
import { FlaskConical, Leaf, Clock, Stethoscope } from "lucide-react";
import ResultCard from "@/components/ai-results/ResultCard";
import { useLanguage } from "@/lib/LanguageContext";
import { splitActiveIngredients } from "@/lib/clinicalSafety";

export default function ResultRoutine({ row, index }) {
  const { t } = useLanguage();
  const actives = splitActiveIngredients(row.cosmetic_active_ingredient);
  const hasSymptoms = row.symptoms && String(row.symptoms).trim();
  const hasTimeframe = row.expected_timeframe && String(row.expected_timeframe).trim();
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className="space-y-3"
    >
      {hasSymptoms && (
        <div className="text-sm text-muted-foreground px-1 leading-relaxed">
          <span className="font-semibold text-foreground">{t("clinic.matchedSymptoms")}:</span>{" "}
          {row.symptoms}
        </div>
      )}
      {actives.cosmetic && (
        <ResultCard icon={FlaskConical} label={t("clinic.activeTreatment")} value={actives.cosmetic} />
      )}
      {actives.prescription.length > 0 && (
        <ResultCard icon={Stethoscope} label={t("clinical.prescriptionNote")} value={actives.prescriptionText} />
      )}
      <ResultCard icon={Leaf} label={t("clinical.herbQualified")} value={row.korean_herbal_extract} />
      {hasTimeframe && (
        <ResultCard icon={Clock} label={t("clinic.expectedTimeframe")} value={row.expected_timeframe} />
      )}
      <ResultCard icon={Stethoscope} label={t("clinic.doctorAdvice")} value={row.lifestyle_recommendation} />
    </motion.section>
  );
}