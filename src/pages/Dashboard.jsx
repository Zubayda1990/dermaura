import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { ArrowLeft, ArrowRight, Users, Sparkles, Crown, Loader2, TrendingUp, Settings, MessageSquare, ScanFace, Sun, ShieldCheck, BookOpen } from "lucide-react";
import { useTheme } from "next-themes";
import BrandLogo from "@/components/BrandLogo";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WhatsAppButton from "@/components/WhatsAppButton";
import PullToRefresh from "@/components/PullToRefresh";
import { goBack } from "@/lib/navBack";
import CompletionFunnel from "@/components/dashboard/CompletionFunnel";
import ScansOverTime from "@/components/dashboard/ScansOverTime";
import ConcernDonut from "@/components/dashboard/ConcernDonut";
import ProgressTimeline from "@/components/dashboard/ProgressTimeline";
import DailyStreak from "@/components/dashboard/DailyStreak";
import SymptomProgress from "@/components/dashboard/SymptomProgress";

const CHART_COLORS = [
  "hsl(220 100% 20%)",
  "hsl(220 85% 30%)",
  "hsl(220 70% 40%)",
  "hsl(205 60% 48%)",
  "hsl(195 50% 52%)",
  "hsl(180 45% 48%)",
];

const DARK_CHART_COLORS = [
  "hsl(205 80% 70%)",
  "hsl(195 70% 65%)",
  "hsl(180 60% 60%)",
  "hsl(160 55% 58%)",
  "hsl(220 75% 72%)",
  "hsl(210 65% 68%)",
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { t, lang, isRTL } = useLanguage();
  const { resolvedTheme } = useTheme();
  const [profiles, setProfiles] = useState(null);

  const load = useCallback(async () => {
    try {
      const me = await base44.auth.me();
      const list = await base44.entities.SkinProfile.filter(
        { created_by_id: me.id },
        "-created_date",
        60
      );
      setProfiles(list);
    } catch {
      setProfiles([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!profiles) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const totalScans = profiles.length;
  const routinesGenerated = profiles.filter(
    (p) => p.routine?.morning || p.routine?.night
  ).length;
  const premiumUsers = profiles.filter((p) => p.is_premium).length;
  const conversionRate =
    routinesGenerated > 0 ? Math.round((premiumUsers / routinesGenerated) * 100) : 0;

  const concernCounts = {};
  profiles.forEach((p) => {
    (p.concerns || []).forEach((c) => {
      concernCounts[c] = (concernCounts[c] || 0) + 1;
    });
  });

  const concernLabel = (key) => {
    const translated = t(`concern.${key}`);
    return translated !== `concern.${key}`
      ? translated
      : key.charAt(0).toUpperCase() + key.slice(1);
  };

  const concernData = Object.entries(concernCounts)
    .map(([key, count]) => ({ key, label: concernLabel(key), count }))
    .sort((a, b) => b.count - a.count);

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const chartColors = resolvedTheme === "dark" ? DARK_CHART_COLORS : CHART_COLORS;

  const stats = [
    { icon: Users, label: t("dashboard.totalScans"), value: totalScans, color: "text-blue-500" },
    { icon: Sparkles, label: t("dashboard.routines"), value: routinesGenerated, color: "text-primary" },
    { icon: Crown, label: t("dashboard.premium"), value: premiumUsers, color: "text-amber-500" },
    { icon: TrendingUp, label: t("dashboard.conversion"), value: `${conversionRate}%`, color: "text-green-500" },
  ];

  return (
    <PullToRefresh onRefresh={load}>
    <div className="min-h-screen bg-background pb-28">
      {/* Header */}
      <div className="safe-top px-6 pt-8 pb-4 flex items-center justify-between">
        <button onClick={() => goBack(navigate, "/")} className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
          <BackIcon className="w-5 h-5" />
        </button>
        <BrandLogo className="h-8 sm:h-10" />
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <button onClick={() => navigate("/settings")} aria-label={t("settings.title")} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-heading font-semibold">{t("dashboard.title")}</h1>
          <p className="text-muted-foreground text-sm mt-1">{t("dashboard.subtitle")}</p>
        </div>

        {/* Clinic Care Hub */}
        <section className="rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/[0.06] via-card to-card p-5 pearl-glow">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === "ar" ? "مركز العناية" : "CARE HUB"}
              </div>
              <h2 className="text-lg font-heading font-semibold mt-3">
                {lang === "ar" ? "شو بدك تعملي اليوم؟" : "What would you like to do today?"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1 leading-5">
                {lang === "ar"
                  ? "اختاري المسار المناسب، وكل أداة لها وظيفة واضحة داخل العيادة."
                  : "Choose a clear care path. Each tool has a defined role inside the clinic."}
              </p>
            </div>
            {profiles.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1.5 text-[10px] text-muted-foreground">
                <Sparkles className="w-3 h-3 text-primary" />
                {lang === "ar" ? "ملفك موجود" : "Profile ready"}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-5">
            {[
              {
                href: "/assistant",
                icon: MessageSquare,
                title: lang === "ar" ? "اسألي Zabella" : "Ask Zabella",
                body: lang === "ar" ? "سؤال عن البشرة أو مكوّن" : "Ask about skin or an ingredient",
              },
              {
                href: "/scan",
                icon: ScanFace,
                title: lang === "ar" ? "فحص البشرة" : "Skin scan",
                body: lang === "ar" ? "تحليل تجميلي داعم، وليس تشخيصًا" : "Cosmetic support, not diagnosis",
              },
              {
                href: "/routine",
                icon: Sparkles,
                title: lang === "ar" ? "روتيني" : "My routine",
                body: lang === "ar" ? "راجعي خطوات روتينك" : "Review your routine",
              },
              {
                href: "/daily-care",
                icon: Sun,
                title: lang === "ar" ? "العناية اليومية" : "Daily care",
                body: lang === "ar" ? "نصائح ومتابعة يومية" : "Daily guidance and follow-up",
              },
              {
                href: "/causality-detective",
                icon: BookOpen,
                title: lang === "ar" ? "محقق أسباب التغيّر" : "Cause Detective",
                body: lang === "ar" ? "ابحثي عن أنماط زمنية في سجلاتك" : "Find temporal patterns in your logs",
              },
              {
                href: "/proactive-adjustments",
                icon: ShieldCheck,
                title: lang === "ar" ? "صندوق المراجعة" : "Review inbox",
                body: lang === "ar" ? "ملاحظات تحتاج قرارك" : "Observations waiting for your decision",
              },
            ].map(({ href, icon: Icon, title, body }) => (
              <Link
                key={href}
                to={href}
                className="rounded-2xl border border-border bg-background/75 p-3.5 hover:border-primary/35 hover:bg-primary/[0.03] transition-colors min-h-[112px] flex flex-col justify-between"
              >
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div className="mt-3">
                  <p className="text-xs font-semibold">{title}</p>
                  <p className="text-[10px] text-muted-foreground leading-4 mt-1">{body}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-3 rounded-2xl border border-border/70 bg-background/55 px-3.5 py-3 flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <p className="text-[10px] text-muted-foreground leading-5">
              {lang === "ar"
                ? "المساعد يستخدم المعرفة التي اجتازت بوابة المراجعة. عندما لا يكون الدليل كافيًا، لا يخمّن."
                : "The assistant uses knowledge that passed the review gate. When evidence is insufficient, it does not guess."}
            </p>
          </div>
        </section>

        {/* Daily Streak Tracker */}
        <DailyStreak />

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat, i) => (
            <div key={i} className="bg-card rounded-2xl p-4 border border-border pearl-glow">
              <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
              <p className="text-2xl font-heading font-bold">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Progress Timeline */}
        <ProgressTimeline profiles={profiles} />

        {/* Symptom Progress Chart */}
        <SymptomProgress />

        {/* Completion Funnel */}
        <CompletionFunnel
          totalScans={totalScans}
          routinesGenerated={routinesGenerated}
          premiumUsers={premiumUsers}
        />

        {/* Scans Over Time */}
        <ScansOverTime profiles={profiles} />

        {/* Concern Distribution Chart */}
        <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
          <h3 className="text-sm font-semibold mb-4">{t("dashboard.concernDistribution")}</h3>
          {concernData.length > 0 ? (
            <ResponsiveContainer width="100%" height={concernData.length * 44 + 20}>
              <BarChart
                data={concernData}
                layout="vertical"
                margin={{ left: 0, right: 20, top: 5, bottom: 5 }}
              >
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                <XAxis
                  type="number"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={14}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={14}
                  width={100}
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
                  cursor={{ fill: "hsl(var(--accent))" }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {concernData.map((_, i) => (
                    <Cell key={i} fill={chartColors[i % chartColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">{t("dashboard.noData")}</p>
          )}
        </div>

        {/* Clinic assistant */}
        <Link
          to="/assistant"
          className="block bg-card rounded-2xl p-5 border border-border pearl-glow hover:border-primary/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-heading font-semibold">
                {lang === "ar" ? "مساعد عيادة Zabella" : "Zabella Clinic Assistant"}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "ar"
                  ? "اسأل عن مكوّن أو ترطيب أو روتين — إجابات من ذاكرة التطبيق مع المصدر وحالة المراجعة"
                  : "Ask about an ingredient, hydration or a routine — answered from the app memory with source and review status"}
              </p>
            </div>
            {isRTL ? (
              <ArrowLeft className="w-5 h-5 text-muted-foreground shrink-0" />
            ) : (
              <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0" />
            )}
          </div>
        </Link>

        {/* Concern Breakdown Donut */}
        <ConcernDonut data={concernData} />

        {/* Recent Activity */}
        {profiles.length > 0 && (
          <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
            <h3 className="text-sm font-semibold mb-3">{t("dashboard.recent")}</h3>
            <div className="space-y-1">
              {profiles.slice(0, 10).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 text-sm py-2.5 border-b border-border last:border-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-muted-foreground flex-shrink-0">
                      {new Date(p.created_date).toLocaleDateString()}
                    </span>
                    <span className="text-foreground font-medium flex-shrink-0">{p.age_range || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-muted-foreground truncate">
                      {(p.concerns || []).map(concernLabel).join(", ")}
                    </span>
                    {p.is_premium && <Crown className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <WhatsAppButton />
    </div>
    </PullToRefresh>
  );
}