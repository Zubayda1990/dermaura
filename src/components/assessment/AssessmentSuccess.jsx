import React from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function AssessmentSuccess({ data }) {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#001A4D] flex flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
        className="w-20 h-20 rounded-full bg-[#001A4D] flex items-center justify-center mb-6"
      >
        <CheckCircle2 className="w-10 h-10 text-white" />
      </motion.div>
      <h1 className="font-heading text-2xl font-semibold mb-2">{t("assess.successTitle")}</h1>
      <p className="text-sm text-[#001A4D]/60 max-w-xs mb-8">
        {t("assess.successThanks")} {data.name.split(" ")[0]}. {t("assess.successBody")}
      </p>
      <div className="w-full max-w-xs bg-white rounded-2xl border border-[#001A4D]/10 p-4 text-start">
        <Row label={t("assess.skinTypeLabel")} value={data.skinType} />
        <Row label={t("assess.concernsLabel")} value={data.concerns.join(", ")} />
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between py-2 text-sm">
      <span className="text-[#001A4D]/50">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}