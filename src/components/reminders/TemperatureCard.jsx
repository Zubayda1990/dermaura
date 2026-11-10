import React from "react";
import { Thermometer, Loader2 } from "lucide-react";

/**
 * Current temperature where the user is, which drives the heat reminder.
 */
export default function TemperatureCard({ ar, tempC, thresholdC, loading, unavailable }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 pearl-glow">
      <div className="flex items-center gap-2">
        <Thermometer className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">{ar ? "حرارة المكان" : "Temperature here"}</h3>
        <span className="ms-auto text-sm font-heading font-semibold text-foreground">
          {loading ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : tempC != null ? `${Math.round(tempC)}°C` : "—"}
        </span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed mt-2">
        {unavailable
          ? ar
            ? "لم نتمكن من تحديد موقعك، لذلك تنبيه الحرارة معطّل حتى تكمل موقعك في الاستبيان."
            : "We could not locate you, so the heat reminder stays off until your location is saved in the intake."
          : ar
            ? `ينبّهك التطبيق عندما تتجاوز الحرارة ${thresholdC}° — لإعادة وضع الواقي وشرب الماء.`
            : `You are alerted when it goes above ${thresholdC}° — to reapply sunscreen and drink water.`}
      </p>
    </div>
  );
}