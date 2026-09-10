import React from "react";
import { Check } from "lucide-react";
import { motion } from "framer-motion";

export default function ConditionCard({ label, selected, onClick }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.98 }}
      className={`w-full text-start px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-md"
          : "border-border bg-card text-foreground hover:border-primary/40"
      }`}
    >
      <span className="text-sm font-medium leading-snug">{label}</span>
      {selected && <Check className="w-4 h-4 shrink-0" />}
    </motion.button>
  );
}