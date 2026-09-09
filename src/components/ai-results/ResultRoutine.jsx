import React from "react";
import { motion } from "framer-motion";
import { FlaskConical, Leaf, Clock, Stethoscope } from "lucide-react";
import ResultCard from "@/components/ai-results/ResultCard";

export default function ResultRoutine({ row, index }) {
  const hasSymptoms = row["Symptoms"] && String(row["Symptoms"]).trim();
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className="space-y-3"
    >
      {hasSymptoms && (
        <div className="text-xs text-[#001A4D]/50 px-1 leading-relaxed">
          <span className="font-semibold text-[#001A4D]/70">Matched symptoms:</span> {row["Symptoms"]}
        </div>
      )}
      <ResultCard icon={FlaskConical} label="Active Treatment" value={row["Cosmetic Active Ingredient"]} />
      <ResultCard icon={Leaf} label="Botanical Support" value={row["Korean Herbal Extract"]} />
      <ResultCard icon={Clock} label="Expected Timeframe" value={row["Expected Timeframe"]} />
      <ResultCard icon={Stethoscope} label="Doctor's Advice" value={row["Lifestyle Recommendation"]} />
    </motion.section>
  );
}