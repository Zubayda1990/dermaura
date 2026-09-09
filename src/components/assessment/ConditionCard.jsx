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
          ? "border-[#001A4D] bg-[#001A4D] text-white shadow-md"
          : "border-[#001A4D]/15 bg-white text-[#001A4D] hover:border-[#001A4D]/40"
      }`}
    >
      <span className="text-sm font-medium leading-snug">{label}</span>
      {selected && <Check className="w-4 h-4 shrink-0" />}
    </motion.button>
  );
}