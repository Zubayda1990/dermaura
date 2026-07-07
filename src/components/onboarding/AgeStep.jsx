import React from "react";
import { motion } from "framer-motion";

const ageRanges = ["18-24", "25-30", "31-40", "41-50", "50+"];

export default function AgeStep({ value, onChange }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
          What's your age range?
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Your skin's needs change with age. This helps us tailor your routine.
        </p>
      </div>
      <div className="grid gap-3">
        {ageRanges.map((age) => (
          <button
            key={age}
            onClick={() => onChange(age)}
            className={`w-full py-4 px-5 rounded-xl border text-left transition-all duration-200 ${
              value === age
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border bg-white hover:border-primary/40 hover:bg-accent/50"
            }`}
          >
            <span className={`text-sm font-medium ${value === age ? "text-foreground" : "text-muted-foreground"}`}>
              {age} years
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}