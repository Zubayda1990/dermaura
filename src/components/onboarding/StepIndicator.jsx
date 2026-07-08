import React from "react";
import { motion } from "framer-motion";

export default function StepIndicator({ currentStep, totalSteps }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: totalSteps }, (_, i) => (
        <motion.div
          key={i}
          className="h-1 rounded-full"
          initial={false}
          animate={{
            width: i === currentStep ? 32 : 8,
            backgroundColor: i <= currentStep ? "hsl(220, 42%, 15%)" : "hsl(210, 16%, 88%)",
          }}
          transition={{ duration: 0.3 }}
        />
      ))}
    </div>
  );
}