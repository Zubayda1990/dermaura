// Pure scheduling helpers for the daily care reminders. No side effects so the
// due-check can run on every tick without touching the backend.

export const DEFAULT_SETTINGS = {
  sunscreen_enabled: true,
  sunscreen_interval_hours: 4,
  water_enabled: true,
  water_interval_hours: 2,
  meals_enabled: true,
  meal_times: ["08:00", "13:00", "19:00"],
  heat_enabled: true,
  heat_threshold_c: 32,
};

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const HOUR = 3600000;

export function nextIntervalAt(lastIso, anchorIso, hours, now = new Date()) {
  const base = new Date(lastIso || anchorIso || now).getTime();
  return new Date(base + (hours || 4) * HOUR);
}

export function nextMealAt(mealTimes, now = new Date()) {
  const minutes = (mealTimes || []).map((t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  });
  if (!minutes.length) return null;
  const current = now.getHours() * 60 + now.getMinutes();
  const next = minutes.sort((a, b) => a - b).find((v) => v > current);
  const target = next != null ? next : minutes[0] + 24 * 60;
  const d = new Date(now);
  d.setHours(Math.floor(target / 60) % 24, target % 60, 0, 0);
  return d;
}

// Which reminders are due right now. Meal and heat keys are date-scoped so they
// fire at most once per day; sunscreen and water fire once per interval.
export function dueReminders(settings, lastFired, { tempC, anchor, now = new Date() } = {}) {
  if (!settings) return [];
  const fired = lastFired || {};
  const due = [];
  const intervalDue = (lastIso, hours) => now.getTime() >= nextIntervalAt(lastIso, anchor, hours, now).getTime();

  if (settings.sunscreen_enabled && intervalDue(fired.sunscreen, settings.sunscreen_interval_hours || 4)) {
    due.push("sunscreen");
  }
  if (settings.water_enabled && intervalDue(fired.water, settings.water_interval_hours || 2)) {
    due.push("water");
  }
  if (settings.meals_enabled) {
    const day = dateKey(now);
    (settings.meal_times || []).forEach((t) => {
      const [h, m] = t.split(":").map(Number);
      const at = new Date(now);
      at.setHours(h, m, 0, 0);
      const elapsed = now.getTime() - at.getTime();
      if (elapsed >= 0 && elapsed <= HOUR && !fired[`meal_${day}_${t}`]) due.push(`meal_${day}_${t}`);
    });
  }
  if (settings.heat_enabled && typeof tempC === "number" && tempC >= (settings.heat_threshold_c || 32)) {
    const key = `heat_${dateKey(now)}`;
    if (!fired[key]) due.push(key);
  }
  return due;
}

export function formatTime(d) {
  if (!d) return "—";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}