import React from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/LanguageContext";
import StepShell from "./StepShell";

export default function TextStep({ title, subtitle, placeholder, value, onChange }) {
  const { isRTL } = useLanguage();

  return (
    <motion.div
      initial={{ opacity: 0, x: isRTL ? -30 : 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: isRTL ? 30 : -30 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <StepShell title={title} subtitle={subtitle} />
      <Input
        placeholder={placeholder}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="py-6 rounded-2xl text-sm"
      />
    </motion.div>
  );
}