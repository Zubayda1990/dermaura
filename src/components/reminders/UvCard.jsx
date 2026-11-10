import React from "react";
import { Sun, Loader2 } from "lucide-react";
import { uvStrength } from "@/lib/careReminders";

/**
 * Current UV index where the user is; it gates the sunscreen reminder.
 */
export default function UvCard({ ar, uvIndex, threshold, loading, unavailable }) {
  const strength = uvStrength(uvIndex);
  const active = typeof uvIndex === "number" && uvIndex >= (threshold || 3);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 pearl-glow">
      <div className="flex items-center gap-2">
        <Sun className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">{ar ? "مؤشر الأشعة (UV)" : "UV index"}</h3>
        <span className="ms-auto text-sm font-heading font-semibold text-foreground">
          {loading ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : typeof uvIndex === "number" ? `${Math.round(uvIndex)} · ${ar ? strength.ar : strength.en}` : "—"}
        </span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed mt-2">
        {unavailable
          ? ar
            ? "لم نتمكن من تحديد موقعك، لذلك تنبيه الأشعة معطّل حتى تكمل موقعك في الاستبيان."
            : "We could not locate you, so the UV reminder stays off until your location is saved in the intake."
          : active
            ? ar
              ? `الأشعة عند ${threshold || 3} أو أكثر — تذكير واقي الشمس فعّال.`
              : `UV is ${threshold || 3} or higher — the sunscreen reminder is running.`
            : ar
              ? `الأشعة أقل من ${threshold || 3} — تذكير واقي الشمس متوقف مؤقتًا.`
              : `UV is below ${threshold || 3} — the sunscreen reminder is paused.`}
      </p>
    </div>
  );
}