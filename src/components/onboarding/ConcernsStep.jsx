import React from "react";
import { motion } from "framer-motion";
import { Droplets, Sun, Sparkles, Frown, CircleDot, Zap } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

const concerns = [
  { id: "acne", key: "concern.acne", icon: CircleDot },
  { id: "aging", key: "concern.aging", icon: Sparkles },
  { id: "pigmentation", key: "concern.pigmentation", icon: Sun },
  { id: "dryness", key: "concern.dryness", icon: Droplets },
  { id: "sensitivity", key: "concern.sensitivity", icon: Frown },
  { id: "dullness", key: "concern.dullness", icon: Zap },
];

export default function ConcernsStep({ value = [], onChange }) {
  const { t, isRTL } = useLanguage();
  const toggle = (id) => {
    onChange(value.includes(id) ? value.filter((c) => c !== id) : [...value, id]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: isRTL ? -40 : 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: isRTL ? 40 : -40 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
          {t("concerns.title")}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          {t("concerns.subtitle")}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {concerns.map(({ id, key, icon: Icon }) => {
          const selected = value.includes(id);
          return (
            <button
              key={id}
              onClick={() => toggle(id)}
              className={`flex flex-col items-center gap-2 py-5 px-3 rounded-xl border text-center transition-all duration-200 ${
                selected
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-card hover:border-primary/40 hover:bg-accent/50"
              }`}
            >
              <Icon className={`w-5 h-5 ${selected ? "text-primary" : "text-muted-foreground"}`} />
              <span className={`text-xs font-medium leading-tight ${selected ? "text-foreground" : "text-muted-foreground"}`}>
                {t(key)}
              </span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}