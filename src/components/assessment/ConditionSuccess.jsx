import React from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

export default function ConditionSuccess({ concern, climate, symptoms }) {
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
      <h1 className="font-heading text-2xl font-semibold mb-2">Generating Your Routine</h1>
      <p className="text-sm text-[#001A4D]/60 max-w-xs mb-8">
        Your clinical profile has been captured. Your AI routine is being generated based on your selections.
      </p>
      <div className="w-full max-w-xs bg-white rounded-2xl border border-[#001A4D]/10 p-4 text-left space-y-3">
        <Row label="Primary Concern" value={concern} />
        <Row label="Climate" value={climate} />
        <Row label="Symptoms" value={symptoms.join(", ")} />
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <div className="text-xs text-[#001A4D]/50 mb-0.5">{label}</div>
      <div className="text-sm font-medium leading-snug">{value}</div>
    </div>
  );
}