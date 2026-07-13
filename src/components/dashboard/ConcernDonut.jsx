import React from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { useLanguage } from "@/lib/LanguageContext";

const COLORS = [
  "hsl(220 100% 20%)",
  "hsl(220 85% 30%)",
  "hsl(220 70% 40%)",
  "hsl(205 60% 48%)",
  "hsl(195 50% 52%)",
  "hsl(180 45% 48%)",
];

export default function ConcernDonut({ data }) {
  const { t } = useLanguage();

  if (data.length === 0) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
        <h3 className="text-sm font-semibold mb-4">{t("dashboard.concernSplit")}</h3>
        <p className="text-sm text-muted-foreground text-center py-8">{t("dashboard.noData")}</p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
      <h3 className="text-sm font-semibold mb-4">{t("dashboard.concernSplit")}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "0.5rem",
              fontSize: "12px",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-3">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[10px]">
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ background: COLORS[i % COLORS.length] }}
            />
            <span className="text-muted-foreground">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}