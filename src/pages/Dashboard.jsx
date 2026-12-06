import React, { useState, useEffect, useCallback } from "react";
import { Loader2, UserRound, FlaskConical, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";
import WhatsAppButton from "@/components/WhatsAppButton";
import PullToRefresh from "@/components/PullToRefresh";
import DailyStreak from "@/components/dashboard/DailyStreak";
import DashboardTopNav from "@/components/dashboard/bento/DashboardTopNav";
import DashboardHeroRow from "@/components/dashboard/bento/DashboardHeroRow";
import BentoKpiCard from "@/components/dashboard/bento/BentoKpiCard";
import VerdictBadge from "@/components/dashboard/bento/VerdictBadge";
import ActivityBentoCard from "@/components/dashboard/bento/ActivityBentoCard";
import EvidenceGateCard from "@/components/dashboard/bento/EvidenceGateCard";
import QuickPaths from "@/components/dashboard/bento/QuickPaths";

export default function Dashboard() {
  const { t, lang } = useLanguage();
  const ar = lang === "ar";
  const [profiles, setProfiles] = useState(null);
  const [user, setUser] = useState(null);

  const load = useCallback(async () => {
    try {
      const me = await base44.auth.me();
      setUser(me);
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

  const concernLabel = (key) => {
    const translated = t(`concern.${key}`);
    return translated !== `concern.${key}`
      ? translated
      : key.charAt(0).toUpperCase() + key.slice(1);
  };

  if (!profiles) {
    return (
      <div className="derma-canvas min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-royal" />
      </div>
    );
  }

  const profile = profiles[0] || null;
  const profileChecks = profile
    ? [
        profile.age_range,
        profile.skin_type,
        profile.concerns?.length,
        profile.location || profile.latitude,
        profile.climate_data,
      ]
    : [];
  const completion = profile
    ? Math.round((profileChecks.filter(Boolean).length / profileChecks.length) * 100)
    : 0;

  const greeting = user?.full_name
    ? ar
      ? `أهلاً ${user.full_name}`
      : `Welcome back, ${user.full_name}`
    : ar
      ? "أهلاً بك في DermAura"
      : "Welcome to DermAura";

  const profileValue = !profile
    ? ar
      ? "لم يبدأ بعد"
      : "Not started"
    : completion >= 100
      ? ar
        ? "الملف مكتمل"
        : "Profile Ready"
      : ar
        ? `${completion}% مكتمل`
        : `${completion}% complete`;

  return (
    <PullToRefresh onRefresh={load}>
      <div className="derma-canvas min-h-screen pb-24">
        <DashboardTopNav ar={ar} />

        <main className="mx-auto w-full max-w-6xl px-4 pt-0 sm:px-6">
          <DashboardHeroRow greeting={greeting} ar={ar} />

          <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-8">
              <div className="grid gap-4 sm:grid-cols-3">
                <BentoKpiCard
                  icon={UserRound}
                  eyebrow={ar ? "ملف البشرة" : "Skin profile"}
                  value={profileValue}
                  caption={
                    profile
                      ? ar
                        ? "افتحي استبيانك السريري"
                        : "Open your clinical intake"
                      : ar
                        ? "أكملي الاستبيان لتفعيل الفحص"
                        : "Complete intake to unlock screening"
                  }
                  ring={completion}
                  to="/intake"
                />

                <BentoKpiCard
                  icon={FlaskConical}
                  eyebrow={ar ? "مختبر الليلة" : "Tonight's Lab"}
                  value={ar ? "لا يوجد فحص محفوظ" : "No Screen Yet"}
                  caption={
                    ar
                      ? "لا يصدر المختبر تصنيفًا حتى تُفعّل قواعد مُراجعة."
                      : "The lab issues no verdict until reviewed rules are active."
                  }
                  badge={<VerdictBadge status="unknown" label="UNKNOWN" />}
                  demoKey="tonight-lab"
                  to="/tonight-lab"
                />

                <BentoKpiCard
                  icon={ShieldCheck}
                  eyebrow={ar ? "حوكمة السلامة" : "Safety governance"}
                  value={ar ? "الحماية المغلقة: مفعّلة" : "Fail-Closed ON"}
                  caption={
                    ar
                      ? "الإحالة عند الأعلام الحمراء وبوابة الأدلة تعملان الآن."
                      : "Red-flag escalation and verified-evidence gating are active."
                  }
                  ring={100}
                  demoKey="safety"
                  badge={
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-royal/15 bg-royal/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-royal">
                      <span className="h-1.5 w-1.5 rounded-full bg-royal" />
                      {ar ? "نشط" : "Active"}
                    </span>
                  }
                />
              </div>

              <ActivityBentoCard profiles={profiles} ar={ar} concernLabel={concernLabel} />

              <DailyStreak />

              <QuickPaths ar={ar} />
            </div>

            <div className="min-w-0 lg:col-span-4">
              <EvidenceGateCard ar={ar} />
            </div>
          </div>

          <footer className="mt-6 pb-24 text-center text-[10px] leading-5 text-muted-foreground">
            {ar
              ? "إرشادات عناية وليست تشخيصًا طبيًا. عند وجود أعراض مقلقة راجعي مختصًا صحيًا."
              : "Skincare guidance, not a medical diagnosis. Concerning symptoms need a qualified healthcare professional."}
          </footer>
        </main>

        <WhatsAppButton />
      </div>
    </PullToRefresh>
  );
}