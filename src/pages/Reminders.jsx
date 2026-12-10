import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Sun, Droplets, UtensilsCrossed, Thermometer, LogIn, Loader2, Bell, BellOff, Moon, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ReminderCard from "@/components/reminders/ReminderCard";
import IntervalPicker from "@/components/reminders/IntervalPicker";
import TemperatureCard from "@/components/reminders/TemperatureCard";
import UvCard from "@/components/reminders/UvCard";
import { useToast } from "@/components/ui/use-toast";
import { useCareReminders } from "@/hooks/useCareReminders";
import { DEFAULT_SETTINGS, formatTime, nextIntervalAt, nextMealAt, nextDailyAt } from "@/lib/careReminders";
import { loadCurrentProfile } from "@/lib/profileSession";
import { useLanguage } from "@/lib/LanguageContext";
import { goBack } from "@/lib/navBack";

export default function Reminders() {
  const navigate = useNavigate();
  const { lang, isRTL } = useLanguage();
  const { toast } = useToast();
  const ar = lang === "ar";
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const [authed, setAuthed] = useState(null);
  const [record, setRecord] = useState(null);
  const [tempC, setTempC] = useState(null);
  const [uvIndex, setUvIndex] = useState(null);
  const [coords, setCoords] = useState(null);
  const [perm, setPerm] = useState(typeof Notification !== "undefined" ? Notification.permission : "unsupported");
  const firing = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = await authService.isAuthenticated();
      if (!alive) return;
      setAuthed(ok);
      if (!ok) return;
      const me = await authService.me();
      const page = await base44.entities.CareReminder.filter({ created_by_id: me.id }, { limit: 1 });
      const existing = (page.items || page || [])[0];
      const rec = existing || (await base44.entities.CareReminder.create({ ...DEFAULT_SETTINGS, last_fired: {}, started_at: new Date().toISOString() }));
      if (!alive) return;
      setRecord(rec);
      const profile = await loadCurrentProfile();
      if (profile?.latitude && profile?.longitude) {
        setCoords({ lat: profile.latitude, lon: profile.longitude });
      } else if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => alive && setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
          () => {}
        );
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!coords) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,uv_index`
        );
        const json = await res.json();
        if (!alive) return;
        if (typeof json.current?.temperature_2m === "number") setTempC(json.current.temperature_2m);
        if (typeof json.current?.uv_index === "number") setUvIndex(json.current.uv_index);
      } catch {}
    })();
    return () => { alive = false; };
  }, [coords]);

  const persist = useCallback(async (patch) => {
    if (!record) return;
    setRecord((prev) => ({ ...prev, ...patch }));
    await base44.entities.CareReminder.update(record.id, patch);
  }, [record]);

  const message = useCallback((key) => {
    if (key === "sunscreen") {
      return typeof uvIndex === "number"
        ? ar
          ? `مؤشر الأشعة الآن ${Math.round(uvIndex)} — أعِد وضع واقي الشمس.`
          : `UV is ${Math.round(uvIndex)} now — reapply sunscreen.`
        : ar
          ? "حان وقت إعادة وضع واقي الشمس."
          : "Time to reapply sunscreen.";
    }
    if (key === "water") return ar ? "اشرب كوب ماء الآن." : "Have a glass of water now.";
    if (key === "moisturizer") return ar ? "رطّب بشرتك الآن." : "Moisturise your skin now.";
    if (key.startsWith("meal_")) return ar ? "حان وقت وجبتك." : "It's meal time.";
    if (key.startsWith("night_")) return ar ? "حان وقت العناية الليلية." : "Time for your evening care.";
    if (key.startsWith("heat_")) {
      return ar
        ? `الحرارة الآن ${Math.round(tempC)}° — أعِد وضع الواقي واشرب الماء.`
        : `It is ${Math.round(tempC)}° now — reapply sunscreen and drink water.`;
    }
    return "";
  }, [ar, tempC, uvIndex]);

  const handleFire = useCallback(async (keys) => {
    if (!record || firing.current) return;
    firing.current = true;
    const nowIso = new Date().toISOString();
    const updates = { ...(record.last_fired || {}) };
    keys.forEach((k) => { updates[k] = k === "sunscreen" || k === "water" ? nowIso : true; });
    const body = keys.map(message).join(" ");
    toast({ title: ar ? "تذكير العناية اليومية" : "Daily care reminder", description: body });
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(ar ? "Zabella" : "Zabella", { body });
      }
    } catch {}
    await persist({ last_fired: updates });
    firing.current = false;
  }, [record, message, persist, toast, ar]);

  useCareReminders({
    settings: record,
    lastFired: record?.last_fired,
    tempC,
    uvIndex,
    anchor: record?.started_at,
    enabled: !!record,
    onFire: handleFire,
  });

  const requestPerm = async () => {
    try {
      if ("Notification" in window && Notification.permission === "default") {
        setPerm(await Notification.requestPermission());
      }
    } catch {}
  };

  const now = new Date();
  const fired = record?.last_fired || {};
  const uvThreshold = record?.uv_threshold || 3;
  const uvLow = typeof uvIndex === "number" && uvIndex < uvThreshold;

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="safe-top px-5 pt-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => goBack(navigate, "/daily-care")}
            className="p-2 -ms-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label={ar ? "رجوع" : "Back"}
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <BrandLogo className="h-8 sm:h-10" />
        </div>
        <LanguageSwitcher />
      </div>

      <div className="max-w-3xl mx-auto px-5">
        <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground">
          {ar ? "تذكيرات العناية" : "Care reminders"}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mt-2">
          {ar
            ? "واقي الشمس كل 4 ساعات، الماء، أوقات الأكل، وتنبيه الحرارة — تُحفظ إعداداتك في حسابك."
            : "Sunscreen every 4 hours, water, meal times and heat — your settings are saved to your account."}
        </p>

        {authed === null && (
          <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        )}

        {authed === false && (
          <div className="bg-card border border-border rounded-2xl p-5 pearl-glow text-center space-y-3 mt-6">
            <p className="text-sm text-foreground">
              {ar ? "سجّل الدخول لتحفظ تذكيراتك." : "Sign in to keep your reminders."}
            </p>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium">
              <LogIn className="w-4 h-4" />
              {ar ? "تسجيل الدخول" : "Sign in"}
            </Link>
          </div>
        )}

        {authed && !record && (
          <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        )}

        {authed && record && (
          <>
            <div className="mt-5 space-y-3">
              <UvCard
                ar={ar}
                uvIndex={uvIndex}
                threshold={uvThreshold}
                loading={uvIndex === null && !!coords}
                unavailable={!coords}
              />
              <TemperatureCard
                ar={ar}
                tempC={tempC}
                thresholdC={record.heat_threshold_c || 32}
                loading={!tempC && !!coords}
                unavailable={!coords}
              />
            </div>

            <div className="space-y-3 mt-4">
              <ReminderCard
                icon={Sun}
                title={ar ? "واقي الشمس" : "Sunscreen"}
                detail={ar ? `كل ${record.sunscreen_interval_hours || 4} ساعات عند مؤشر أشعة ${uvThreshold} أو أكثر` : `Every ${record.sunscreen_interval_hours || 4} hours when UV is ${uvThreshold} or higher`}
                enabled={record.sunscreen_enabled}
                onToggle={() => persist({ sunscreen_enabled: !record.sunscreen_enabled })}
                nextLabel={uvLow
                  ? (ar ? "الأشعة منخفضة الآن — التنبيه متوقف" : "Low UV now — reminder paused")
                  : (ar ? `التالي ${formatTime(nextIntervalAt(fired.sunscreen, record.started_at, record.sunscreen_interval_hours || 4, now))}` : `Next ${formatTime(nextIntervalAt(fired.sunscreen, record.started_at, record.sunscreen_interval_hours || 4, now))}`)}
              >
                <IntervalPicker
                  ar={ar}
                  value={record.sunscreen_interval_hours || 4}
                  onChange={(hours) => persist({ sunscreen_interval_hours: hours })}
                />
              </ReminderCard>

              <ReminderCard
                icon={Droplets}
                title={ar ? "شرب الماء" : "Water"}
                detail={ar ? `كل ${record.water_interval_hours || 2} ساعات` : `Every ${record.water_interval_hours || 2} hours`}
                enabled={record.water_enabled}
                onToggle={() => persist({ water_enabled: !record.water_enabled })}
                nextLabel={ar ? `التالي ${formatTime(nextIntervalAt(fired.water, record.started_at, record.water_interval_hours || 2, now))}` : `Next ${formatTime(nextIntervalAt(fired.water, record.started_at, record.water_interval_hours || 2, now))}`}
              >
                <IntervalPicker
                  ar={ar}
                  value={record.water_interval_hours || 2}
                  onChange={(hours) => persist({ water_interval_hours: hours })}
                />
              </ReminderCard>

              <ReminderCard
                icon={Sparkles}
                title={ar ? "ترطيب البشرة" : "Moisturiser"}
                detail={ar ? `كل ${record.moisturizer_interval_hours || 6} ساعات` : `Every ${record.moisturizer_interval_hours || 6} hours`}
                enabled={record.moisturizer_enabled}
                onToggle={() => persist({ moisturizer_enabled: !record.moisturizer_enabled })}
                nextLabel={ar ? `التالي ${formatTime(nextIntervalAt(fired.moisturizer, record.started_at, record.moisturizer_interval_hours || 6, now))}` : `Next ${formatTime(nextIntervalAt(fired.moisturizer, record.started_at, record.moisturizer_interval_hours || 6, now))}`}
              >
                <IntervalPicker
                  ar={ar}
                  value={record.moisturizer_interval_hours || 6}
                  onChange={(hours) => persist({ moisturizer_interval_hours: hours })}
                />
              </ReminderCard>

              <ReminderCard
                icon={Moon}
                title={ar ? "العناية الليلية" : "Evening care"}
                detail={ar ? "تذكير يومي بوقت ثابت" : "One daily reminder at a fixed time"}
                enabled={record.night_enabled}
                onToggle={() => persist({ night_enabled: !record.night_enabled })}
                nextLabel={ar ? `التالي ${formatTime(nextDailyAt(record.night_time, now))}` : `Next ${formatTime(nextDailyAt(record.night_time, now))}`}
              >
                <div className="flex gap-2 mt-3">
                  <input
                    type="time"
                    value={record.night_time || "21:30"}
                    onChange={(e) => persist({ night_time: e.target.value })}
                    className="rounded-lg border border-input bg-background px-2 py-2 text-sm text-foreground min-h-[40px]"
                  />
                </div>
              </ReminderCard>

              <ReminderCard
                icon={UtensilsCrossed}
                title={ar ? "نمط الأكل" : "Eating pattern"}
                detail={ar ? "تذكير في كل وقت وجبة" : "A reminder at each meal time"}
                enabled={record.meals_enabled}
                onToggle={() => persist({ meals_enabled: !record.meals_enabled })}
                nextLabel={ar ? `التالي ${formatTime(nextMealAt(record.meal_times, now))}` : `Next ${formatTime(nextMealAt(record.meal_times, now))}`}
              >
                <div className="flex gap-2 mt-3">
                  {(record.meal_times || []).map((t, i) => (
                    <input
                      key={i}
                      type="time"
                      value={t}
                      onChange={(e) => {
                        const next = [...(record.meal_times || [])];
                        next[i] = e.target.value;
                        persist({ meal_times: next });
                      }}
                      className="flex-1 min-w-0 rounded-lg border border-input bg-background px-2 py-2 text-sm text-foreground min-h-[40px]"
                    />
                  ))}
                </div>
              </ReminderCard>

              <ReminderCard
                icon={Thermometer}
                title={ar ? "حرارة المكان" : "Heat here"}
                detail={ar ? `تنبيه عند تجاوز ${record.heat_threshold_c || 32}°` : `Alert above ${record.heat_threshold_c || 32}°`}
                enabled={record.heat_enabled}
                onToggle={() => persist({ heat_enabled: !record.heat_enabled })}
                nextLabel={ar ? "مرة واحدة يوميًا عند اشتداد الحرارة" : "Once a day when it gets hot"}
              />
            </div>

            <div className="mt-4 rounded-xl border border-border bg-accent/50 p-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                {ar
                  ? "تصل التذكيرات وأنت فاتح التطبيق في المتصفح. الإشعارات الخلفية تحتاج إشعارات المتصفح مفعّلة."
                  : "Reminders arrive while the app is open in your browser. Background alerts need browser notifications turned on."}
              </p>
              {perm !== "granted" && perm !== "unsupported" && (
                <button
                  onClick={requestPerm}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-xs font-medium min-h-[40px]"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {ar ? "تفعيل إشعارات المتصفح" : "Enable browser notifications"}
                </button>
              )}
              {perm === "denied" && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BellOff className="w-3.5 h-3.5" />
                  {ar ? "الإشعارات محظورة من إعدادات المتصفح." : "Notifications are blocked in your browser settings."}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}