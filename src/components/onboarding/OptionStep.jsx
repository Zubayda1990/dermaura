import React from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import StepShell from "./StepShell";

export default function OptionStep({
  title,
  subtitle,
  options,
  value,
  onChange,
  multi = false,
  columns = 1,
  noneId = "",
}) {
  const { t, isRTL } = useLanguage();

  const isSelected = (id) => (multi ? value.includes(id) : value === id);

  const handleSelect = (id) => {
    if (!multi) {
      onChange(id);
      return;
    }
    if (noneId && id === noneId) {
      onChange([noneId]);
      return;
    }
    let next = value.includes(id)
      ? value.filter((v) => v !== id)
      : [...value, id];
    if (noneId && next.includes(noneId)) {
      next = next.filter((v) => v !== noneId);
    }
    onChange(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: isRTL ? -30 : 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: isRTL ? 30 : -30 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-4"
    >
      <StepShell title={title} subtitle={subtitle} />
      <div className={columns === 2 ? "grid grid-cols-2 gap-3 items-start" : "grid gap-2.5"}>
        {options.map(({ id, key, icon: Icon }) => {
          const selected = isSelected(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-pressed={selected}
              className={`relative flex ${
                columns === 2
                  ? "flex-col items-center gap-2 py-4 px-3 text-center"
                  : "items-center gap-3 py-3.5 px-5 text-start"
              } rounded-2xl border transition-all duration-200 ${
                selected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border bg-card hover:border-primary/30"
              }`}
            >
              {Icon && (
                <Icon
                  className={`w-5 h-5 ${
                    selected ? "text-primary" : "text-muted-foreground"
                  } ${columns === 2 ? "" : "flex-shrink-0"}`}
                />
              )}
              <span
                className={`text-sm font-medium leading-tight ${
                  selected ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {t(key)}
              </span>
              {selected && (
                <Check
                  className={`w-4 h-4 text-primary ${
                    columns === 2 ? "absolute top-2 end-2" : "ms-auto"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
