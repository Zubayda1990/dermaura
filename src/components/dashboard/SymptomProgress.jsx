import React, { useState, useEffect, useCallback } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { Activity, Plus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useLanguage } from "@/lib/LanguageContext";

const CHART_COLORS = [
  "#001A4D",
  "#1E40AF",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
];

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function SymptomProgress() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState(null);
  const [user, setUser] = useState(null);
  const [symptom, setSymptom] = useState("");
  const [severity, setSeverity] = useState(3);
  const [date, setDate] = useState(todayStr());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (uid) => {
    try {
      const recs = await base44.entities.SymptomLog.filter(
        { created_by_id: uid },
        "logged_date",
        500
      );
      recs.sort((a, b) => (a.logged_date || "").localeCompare(b.logged_date || ""));
      setLogs(recs);
    } catch {
      setLogs([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const me = await authService.me();
        setUser(me);
        await load(me.id);
      } catch {
        setLogs([]);
      }
    })();
  }, [load]);

  const save = async () => {
    if (!symptom.trim() || !user) return;
    setSaving(true);
    try {
      await base44.entities.SymptomLog.create({
        symptom: symptom.trim(),
        severity,
        logged_date: date,
      });
      setSymptom("");
      setSeverity(3);
      setDate(todayStr());
      await load(user.id);
    } finally {
      setSaving(false);
    }
  };

  const symptoms = logs ? [...new Set(logs.map((l) => l.symptom))] : [];
  const dates = logs ? [...new Set(logs.map((l) => l.logged_date))].sort() : [];
  const data = dates.map((d) => {
    const row = { date: d };
    symptoms.forEach((s) => {
      const entry = logs.find((l) => l.symptom === s && l.logged_date === d);
      row[s] = entry ? entry.severity : null;
    });
    return row;
  });

  const fmt = (d) => {
    const dt = new Date(d);
    if (isNaN(dt)) return d;
    return `${dt.getMonth() + 1}/${dt.getDate()}`;
  };

  const severityHint =
    severity <= 2 ? t("symptom.severity1") : severity >= 4 ? t("symptom.severity5") : "";

  return (
    <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
      <div className="flex items-center gap-2 mb-1">
        <Activity className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold">{t("symptom.title")}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4">{t("symptom.subtitle")}</p>

      {/* Inline logger */}
      <div className="rounded-xl border border-border bg-background/60 p-3 mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              {t("symptom.symptomLabel")}
            </label>
            <input
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              placeholder={t("symptom.symptomPlaceholder")}
              className="mt-1 w-full bg-card border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              {t("symptom.dateLabel")}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full bg-card border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            {t("symptom.severityLabel")}
          </label>
          <div className="mt-1 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSeverity(n)}
                className={`flex-1 h-9 rounded-lg text-sm font-semibold border transition-colors ${
                  severity === n
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:border-primary/40"
                }`}
              >
                {n}
              </button>
            ))}
            {severityHint && (
              <span className="text-sm text-muted-foreground ms-1 whitespace-nowrap">
                {severityHint}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={save}
          disabled={!symptom.trim() || saving}
          className="w-full h-10 rounded-lg bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40 transition-opacity"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {saving ? t("symptom.saving") : t("symptom.save")}
        </button>
      </div>

      {/* Chart */}
      {logs === null ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : logs.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-10">{t("symptom.empty")}</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={fmt}
              stroke="hsl(var(--muted-foreground))"
              fontSize={14}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[0, 5]}
              ticks={[1, 2, 3, 4, 5]}
              stroke="hsl(var(--muted-foreground))"
              fontSize={14}
              tickLine={false}
              axisLine={false}
              width={28}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.5rem",
                fontSize: "14px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: 14 }} />
            {symptoms.map((s, i) => (
              <Line
                key={s}
                type="monotone"
                dataKey={s}
                stroke={CHART_COLORS[i % CHART_COLORS.length]}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}