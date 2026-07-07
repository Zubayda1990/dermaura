import React from "react";
import { motion } from "framer-motion";
import { Droplets, Sun, Sparkles, Frown, CircleDot, Zap } from "lucide-react";

const concerns = [
  { id: "acne", label: "Acne & Breakouts", icon: CircleDot },
  { id: "aging", label: "Fine Lines & Wrinkles", icon: Sparkles },
  { id: "pigmentation", label: "Dark Spots & Pigmentation", icon: Sun },
  { id: "dryness", label: "Dryness & Dehydration", icon: Droplets },
  { id: "sensitivity", label: "Redness & Sensitivity", icon: Frown },
  { id: "dullness", label: "Dullness & Uneven Tone", icon: Zap },
];

export default function ConcernsStep({ value = [], onChange }) {
  const toggle = (id) => {
    onChange(value.includes(id) ? value.filter((c) => c !== id) : [...value, id]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
          What concerns you most?
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Select all that apply. We'll craft a routine targeting each one.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {concerns.map(({ id, label, icon: Icon }) => {
          const selected = value.includes(id);
          return (
            <button
              key={id}
              onClick={() => toggle(id)}
              className={`flex flex-col items-center gap-2 py-5 px-3 rounded-xl border text-center transition-all duration-200 ${
                selected
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-white hover:border-primary/40 hover:bg-accent/50"
              }`}
            >
              <Icon className={`w-5 h-5 ${selected ? "text-primary" : "text-muted-foreground"}`} />
              <span className={`text-xs font-medium leading-tight ${selected ? "text-foreground" : "text-muted-foreground"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}