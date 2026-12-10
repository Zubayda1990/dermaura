import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Flame, Sun, Moon, Check, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { authService } from "@/lib/authService";
import { useLanguage } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { useRoutineReminder } from "@/hooks/useRoutineReminder";
import {
  getLocalDateStr,
  computeStreak,
  upsertDay,
  addDaysStr,
} from "@/lib/streakUtils";

const WEEKDAYS_EN = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAYS_AR = ["أحد", "إثن", "ثلا", "أربع", "خمي", "جمع", "سبت"];

export default function DailyStreak() {
  const { t, isRTL } = useLanguage();
  const WEEKDAYS = isRTL ? WEEKDAYS_AR : WEEKDAYS_EN;
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifPerm, setNotifPerm] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  useEffect(() => {
    const load = async () => {
      let p = null;
      const id = sessionStorage.getItem("profileId");
      if (id) {
        try {
          p = await base44.entities.SkinProfile.get(id);
        } catch {}
      }
      if (!p) {
        try {
          const me = await authService.me();
          const list = await base44.entities.SkinProfile.filter(
            { created_by_id: me.id },
            "-created_date",
            1
          );
          p = list[0] || null;
        } catch {}
      }
      setProfile(p);
      setLoading(false);
    };
    load();
  }, []);

  const persistStreak = useCallback(
    async (newDs) => {
      if (!profile) return false;
      try {
        const updated = await base44.entities.SkinProfile.update(profile.id, {
          daily_streak: newDs,
        });
        setProfile((prev) =>
          prev ? { ...prev, daily_streak: updated.daily_streak } : prev
        );
        return true;
      } catch {
        return false;
      }
    },
    [profile]
  );

  const handleReminder = useCallback(() => {
    toast({
      title: t("streak.reminderTitle"),
      description: t("streak.reminderBody"),
    });
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(t("brand"), { body: t("streak.reminderBody") });
      }
    } catch {}
  }, [toast, t]);

  useRoutineReminder(profile, persistStreak, handleReminder);

  const requestPerm = async () => {
    try {
      if ("Notification" in window && Notification.permission === "default") {
        const res = await Notification.requestPermission();
        setNotifPerm(res);
      }
    } catch {}
  };

  if (loading) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border pearl-glow flex items-center justify-center h-32">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border pearl-glow">
        <div className="flex items-center gap-2 mb-2">
          <Flame className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-semibold">{t("streak.title")}</h3>
        </div>
        <p className="text-sm text-muted-foreground">{t("streak.noProfile")}</p>
      </div>
    );
  }

  const ds = profile.daily_streak || {};
  const history = ds.history || [];
  const today = getLocalDateStr();
  const todayEntry =
    history.find((h) => h.date === today) || {
      date: today,
      morning: false,
      night: false,
    };
  const current = ds.current_streak || 0;
  const longest = ds.longest_streak || 0;

  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const dStr = addDaysStr(today, -i);
    const entry = history.find((h) => h.date === dStr);
    const day = new Date(dStr + "T00:00:00");
    last7.push({
      date: dStr,
      done: !!(entry && entry.morning && entry.night),
      weekday: WEEKDAYS[day.getDay()],
    });
  }

  const toggle = async (which) => {
    const newVal = !todayEntry[which];
    const newHistory = upsertDay(history, today, { [which]: newVal });
    const { current: cur, longest: lon } = computeStreak(newHistory);
    const newDs = {
      ...ds,
      history: newHistory,
      current_streak: cur,
      longest_streak: Math.max(longest, lon),
    };
    const prevProfile = profile;
    setProfile({ ...profile, daily_streak: newDs });
    const ok = await persistStreak(newDs);
    if (!ok) {
      setProfile(prevProfile);
      toast({
        title: t("streak.reminderTitle"),
        description: t("streak.saveFailed"),
        variant: "destructive",
      });
    }
  };

  const renderToggle = (which, Icon, label, done) => (
    <button
      onClick={() => toggle(which)}
      className={`flex-1 min-w-0 flex items-center gap-3 p-4 rounded-xl border transition-all ${
        done
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-card text-foreground border-border hover:border-primary/40"
      }`}
    >
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
          done ? "bg-primary-foreground/15" : "bg-accent"
        }`}
      >
        <Icon
          className={`w-4 h-4 ${done ? "text-primary-foreground" : "text-primary"}`}
        />
      </div>
      <div className="flex-1 min-w-0 text-start">
        <p className="text-sm font-medium leading-tight">{label}</p>
        <p
          className={`text-sm ${
            done ? "text-primary-foreground/70" : "text-muted-foreground"
          }`}
        >
          {done ? t("streak.complete") : t("streak.incomplete")}
        </p>
      </div>
      <div
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
          done
            ? "border-primary-foreground bg-primary-foreground/15"
            : "border-border"
        }`}
      >
        {done && <Check className="w-3 h-3 text-primary-foreground" />}
      </div>
    </button>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl p-6 border border-border pearl-glow"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <Flame className="w-4 h-4 shrink-0 text-amber-500" />
          <h3 className="min-w-0 truncate text-sm font-semibold">{t("streak.title")}</h3>
        </div>
        <div className="shrink-0 text-end">
          <p className="text-2xl font-heading font-bold text-primary leading-none">
            {current}
          </p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {t("streak.dayStreak")}
          </p>
        </div>
      </div>

      {/* 7-day dots */}
      <div className="flex items-center justify-between gap-1 mb-5">
        {last7.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
                d.done
                  ? "bg-primary text-primary-foreground"
                  : "bg-accent text-muted-foreground"
              }`}
            >
              {d.done ? <Check className="w-3.5 h-3.5" /> : d.weekday}
            </div>
          </div>
        ))}
      </div>

      {/* Toggles */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {renderToggle("morning", Sun, t("streak.morning"), todayEntry.morning)}
        {renderToggle("night", Moon, t("streak.night"), todayEntry.night)}
      </div>

      {notifPerm === "default" && (
        <button
          onClick={requestPerm}
          className="mt-3 w-full min-h-[44px] flex items-center justify-center text-sm text-muted-foreground bg-accent/60 rounded-lg py-2 px-3 hover:bg-accent transition-colors"
        >
          {t("streak.enableReminders")}
        </button>
      )}

      {longest > 0 && (
        <p className="text-sm text-muted-foreground text-center mt-3">
          {t("streak.longest")}:{" "}
          <span className="font-semibold text-foreground">
            {longest} {t("streak.days")}
          </span>
        </p>
      )}
    </motion.div>
  );
}