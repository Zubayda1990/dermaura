import { useEffect, useRef } from "react";
import { getLocalDateStr } from "@/lib/streakUtils";

// Smart reminder: if the user's local time is past 8 PM and today's routine
// (both morning + night) is not fully complete, fire a reminder once per day.
// Re-checks on mount, at the next 8 PM, and every 10 minutes while mounted.
export function useRoutineReminder(profile, persistStreak, onReminder) {
  const dsRef = useRef(profile?.daily_streak);
  dsRef.current = profile?.daily_streak;
  const persistRef = useRef(persistStreak);
  persistRef.current = persistStreak;
  const onReminderRef = useRef(onReminder);
  onReminderRef.current = onReminder;

  useEffect(() => {
    if (!profile) return;

    const check = async () => {
      const now = new Date();
      const today = getLocalDateStr(now);
      const ds = dsRef.current || {};
      const entry = (ds.history || []).find((h) => h.date === today);
      const done = !!(entry && entry.morning && entry.night);
      if (done) return;
      if (now.getHours() >= 20 && ds.last_reminder_date !== today) {
        try {
          onReminderRef.current?.();
        } catch {}
        try {
          await persistRef.current({ ...ds, last_reminder_date: today });
        } catch {}
      }
    };

    check();

    const now = new Date();
    const next8 = new Date(now);
    next8.setHours(20, 0, 0, 0);
    if (next8 <= now) next8.setDate(next8.getDate() + 1);
    const timeout = setTimeout(check, next8.getTime() - now.getTime());
    const interval = setInterval(check, 10 * 60 * 1000);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [profile]);
}