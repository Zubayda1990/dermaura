import React, { useMemo } from "react";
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
import { TrendingUp, CalendarClock } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

const METRIC_KEYS = ["hydration", "elasticity", "clarity", "texture", "radiance"];

const METRIC_CONCERNS = {
  hydration: ["dry", "dehydration", "tewl", "dehydrated"],
  elasticity: ["elastic", "aging", "wrinkle", "sagging", "atrophy", "collagen"],
  clarity: ["pigment", "acne", "erythema", "pih", "pie", "spot", "melasma"],
  texture: ["acne", "dull", "texture", "rough", "keratosis"],
  radiance: ["dull", "radiance", "glow", "pigment"],
};

const METRIC_COLORS = {
  hydration: "hsl(205 70% 50%)",
  elasticity: "hsl(280 55% 55%)",
  clarity: "hsl(160 55% 45%)",
  texture: "hsl(30 70% 55%)",
  radiance: "hsl(340 60% 58%)",
};

const WEEKS = [0, 2, 4, 6, 8, 10, 12];

// Parses a clinical timeframe string into a number of weeks.
// Returns null when there is no usable timeframe — the UI then shows
// "Unspecified" instead of fabricating a medical resolution week.
// Handles: "2 to 6 weeks", "6–8 weeks" (en/em dash), "2 weeks",
// "2-3 months", "Immediate to 1 week", etc.
const parseWeeks = (timeframe) => {
  if (!timeframe || !String(timeframe).trim()) return null;
  const s = String(timeframe).toLowerCase();
  const isMonth = /month|mo\b/.test(s);
  // Range: "X to Y" / "X-Y" / "X–Y" / "X—Y"
  const range = s.match(/(\d+)\s*(?:to|[-–—])\s*(\d+)/);
  if (range) {
    let high = parseInt(range[2], 10);
    if (isMonth) high = Math.round(high * 4.345);
    return Math.min(high, 12);
  }
  // Single number (e.g. "2 weeks", "4 wk", "3 months")
  const single = s.match(/(\d+)/);
  if (single) {
    let n = parseInt(single[1], 10);
    if (isMonth) n = Math.round(n * 4.345);
    return Math.min(n, 12);
  }
  if (/immediate|instant/.test(s)) return 1;
  return null;
};

export default function ProgressTimeline({ profiles }) {
  const { t, isRTL } = useLanguage();
  const unspecified = isRTL ? "غير محدد" : "Unspecified";

  const data = useMemo(() => {
    const withScores = (profiles || []).filter(
      (p) => p.analysis_result?.scores && Object.keys(p.analysis_result.scores).length > 0
    );
    if (withScores.length === 0) return null;

    const profile = withScores[0];
    const scores = profile.analysis_result.scores;
    const matches = profile.analysis_result.clinical_matches || [];
    const concerns = profile.concerns || [];

    const metricProjection = METRIC_KEYS.map((key) => {
      const baseline = typeof scores[key] === "number" ? scores[key] : 60;
      const keywords = METRIC_CONCERNS[key] || [];
      const related = matches.filter((m) =>
        keywords.some((kw) => (m.skin_concern || "").toLowerCase().includes(kw))
      );
      const relatedWeeks = related
        .map((m) => parseWeeks(m.expected_timeframe))
        .filter((w) => w != null);
      const targetWeek = relatedWeeks.length > 0 ? Math.max(...relatedWeeks) : null;
      const targetScore = Math.min(95, Math.round(baseline + (95 - baseline) * 0.45));
      const series = WEEKS.map((w) => {
        let val;
        if (targetWeek == null) {
          // No clinical timeframe available — show a neutral gradual
          // improvement across the full window without claiming a
          // specific resolution week.
          val = baseline + (targetScore - baseline) * (w / 12);
        } else if (w >= targetWeek) {
          val = targetScore + (95 - targetScore) * Math.min(1, (w - targetWeek) / 8);
        } else {
          val = baseline + (targetScore - baseline) * (w / targetWeek);
        }
        return Math.round(val);
      });
      return { key, baseline, targetScore, targetWeek, series };
    });

    const chartData = WEEKS.map((w, i) => {
      const point = { name: `${t("dashboard.weekShort")} ${w}` };
      metricProjection.forEach((m) => {
        point[m.key] = m.series[i];
      });
      return point;
    });

    const concernTimeline = concerns.map((c) => {
      const label =
        t(`concern.${c}`) !== `concern.${c}` ? t(`concern.${c}`) : c;
      const cLower = c.toLowerCase();
      const related = matches.filter((m) => {
        const sc = (m.skin_concern || "").toLowerCase();
        return sc.includes(cLower) || cLower.includes(sc.split(" ")[0]);
      });
      const relatedWeeks = related
        .map((m) => parseWeeks(m.expected_timeframe))
        .filter((w) => w != null);
      const week = relatedWeeks.length > 0 ? Math.max(...relatedWeeks) : null;
      return { key: c, label, week };
    });

    return { chartData, metricProjection, concernTimeline };
  }, [profiles, t]);

  const metricLabel = (key) => {
    const translated = t(`metric.${key}`);
    return translated !== `metric.${key}`
      ? translated
      : key.charAt(0).toUpperCase() + key.slice(1);
  };

  if (!data) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">{t("dashboard.progressTimeline")}</h3>
        </div>
        <p className="text-sm text-muted-foreground text-center py-8">
          {t("dashboard.noScores")}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl p-5 border border-border pearl-glow space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">{t("dashboard.progressTimeline")}</h3>
        </div>
        <p className="text-sm text-muted-foreground">{t("dashboard.progressSubtitle")}</p>
      </div>

      {/* Score evolution chart */}
      <ResponsiveContainer width="100%" height={230}>
        <LineChart data={data.chartData} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="name"
            stroke="hsl(var(--muted-foreground))"
            fontSize={14}
            tickLine={false}
            axisLine={false}
            interval={0}
          />
          <YAxis
            domain={[0, 100]}
            stroke="hsl(var(--muted-foreground))"
            fontSize={14}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "0.5rem",
              fontSize: "14px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 14 }} iconType="circle" />
          {METRIC_KEYS.map((key) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={metricLabel(key)}
              stroke={METRIC_COLORS[key]}
              strokeWidth={2}
              dot={{ r: 2 }}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <p className="text-xs text-muted-foreground/80 leading-relaxed">{t("results.estimatesNote")}</p>

      {/* Concern resolution timeline */}
      {data.concernTimeline.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <CalendarClock className="w-4 h-4 text-primary" />
            <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("dashboard.concernResolution")}
            </h4>
          </div>
          <div className="space-y-2.5">
            {data.concernTimeline.map((c) => (
              <div key={c.key} className="flex items-center gap-3">
                <span className="text-sm font-medium w-24 flex-shrink-0 truncate">
                  {c.label}
                </span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  {c.week != null ? (
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${(c.week / 12) * 100}%` }}
                    />
                  ) : (
                    <div className="h-full w-full bg-muted-foreground/20 rounded-full" />
                  )}
                </div>
                <span className="text-sm text-muted-foreground flex-shrink-0 w-20 text-end">
                  {c.week != null ? `${t("dashboard.resolvesBy")} ${c.week}` : unspecified}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}