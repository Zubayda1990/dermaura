import React from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/LanguageContext";

const ageKeys = ["18-24", "25-30", "31-40", "41-50", "50+"];

export default function AgeStep({ value, onChange }) {
  const { t, isRTL } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, x: isRTL ? -40 : 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: isRTL ? 40 : -40 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
          {t("age.title")}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          {t("age.subtitle")}
        </p>
      </div>
      <div className="grid gap-3">
        {ageKeys.map((key) => (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`w-full py-4 px-5 rounded-xl border text-start transition-all duration-200 ${
              value === key
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border bg-card hover:border-primary/40 hover:bg-accent/50"
            }`}
          >
            <span className={`text-sm font-medium ${value === key ? "text-foreground" : "text-muted-foreground"}`}>
              {t(`age.${key}`)}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}