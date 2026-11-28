import React from "react";
import { Switch } from "@/components/ui/switch";

/**
 * One reminder row: icon, title, schedule detail, optional extra controls
 * (meal times) and its next-due caption.
 */
/**
 * @param {{
 *   icon: React.ComponentType<any>,
 *   title: string,
 *   detail: string,
 *   nextLabel?: string,
 *   enabled: boolean,
 *   onToggle: () => void,
 *   children?: React.ReactNode
 * }} props
 */
export default function ReminderCard({ icon: Icon, title, detail, nextLabel, enabled, onToggle, children = null }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 pearl-glow">
      <div className="flex items-start gap-4">
        <div className="shrink-0 w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{detail}</p>
            </div>
            <Switch checked={!!enabled} onCheckedChange={onToggle} aria-label={title} />
          </div>
          {children}
          {enabled && nextLabel && (
            <p className="text-[11px] text-muted-foreground mt-3 inline-flex items-center rounded-full border border-border bg-background px-2.5 py-1">
              {nextLabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}