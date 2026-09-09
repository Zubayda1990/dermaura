import React from "react";
import { motion } from "framer-motion";

export default function OnboardingProgressBar({ currentStep, totalSteps }) {
  const progress = ((currentStep + 1) / totalSteps) * 100;
  return (
    <div className="fixed top-0 inset-x-0 z-50 h-1.5 bg-muted/50 overflow-hidden">
      <motion.div
        className="h-full bg-primary rounded-r-full"
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}