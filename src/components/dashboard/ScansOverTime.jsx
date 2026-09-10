import React from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useLanguage } from "@/lib/LanguageContext";
import { getLocalDateStr } from "@/lib/streakUtils";

export default function ScansOverTime({ profiles }) {
  const { t } = useLanguage();

  // Use local-calendar date strings consistently (matches streakUtils) so the
  // chart's "today" and each profile's bucket stay on the same day regardless
  // of timezone — no UTC/local mixing that shifts days near midnight.
  const days = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(getLocalDateStr(d));
  }

  const counts = {};
  profiles.forEach((p) => {
    const d = getLocalDateStr(new Date(p.created_date));
    counts[d] = (counts[d] || 0) + 1;
  });

  const data = days.map((d) => ({ date: d.slice(5), scans: counts[d] || 0 }));

  return (
    <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
      <h3 className="text-sm font-semibold mb-4">{t("dashboard.scansOverTime")}</h3>
      {profiles.length > 0 ? (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ left: -20, right: 10, top: 5, bottom: 0 }}>
            <defs>
              <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(220 100% 20%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(220 100% 20%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="date"
              stroke="hsl(var(--muted-foreground))"
              fontSize={14}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={14}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.5rem",
                fontSize: "14px",
              }}
            />
            <Area
              type="monotone"
              dataKey="scans"
              stroke="hsl(220 100% 20%)"
              strokeWidth={2}
              fill="url(#scanGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-8">{t("dashboard.noData")}</p>
      )}
    </div>
  );
}