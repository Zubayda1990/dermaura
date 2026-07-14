import React from "react";
import { motion } from "framer-motion";
import { Check, Globe } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import StepShell from "./StepShell";

const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "ar", label: "العربية" },
];

export default function LanguageStep({ value, onChange }) {
  const { t, isRTL } = useLanguage();

  return (
    <motion.div
      initial={{ opacity: 0, x: isRTL ? -30 : 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: isRTL ? 30 : -30 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <StepShell title={t("language.title")} subtitle={t("language.subtitle")} />
      <div className="grid gap-3">
        {LANGUAGES.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onChange(opt.id)}
              className={`flex items-center justify-between py-4 px-5 rounded-2xl border transition-all duration-200 ${
                selected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border bg-card hover:border-primary/30"
              }`}
            >
              <div className="flex items-center gap-3">
                <Globe
                  className={`w-5 h-5 ${
                    selected ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span
                  className={`text-sm font-medium ${
                    selected ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {opt.label}
                </span>
              </div>
              {selected && <Check className="w-4 h-4 text-primary" />}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}