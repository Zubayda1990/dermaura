import React from "react";
import { motion } from "framer-motion";

/**
 * One daily-care step card. `citation` is optional and only rendered when the
 * underlying guideline record was actually loaded from the app memory.
 */
export default function DailyCareStep({ index, icon: Icon, title, body, citation, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className="bg-card border border-border rounded-2xl p-5 pearl-glow"
    >
      <div className="flex items-start gap-4">
        <div className="shrink-0 w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-heading font-semibold text-foreground">
              <span className="text-muted-foreground font-body font-normal me-2">{index}</span>
              {title}
            </h3>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed mt-2">{body}</p>
          {citation && (
            <p className="text-[11px] text-muted-foreground mt-3 inline-flex items-center rounded-full border border-border bg-background px-2.5 py-1">
              {citation}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}