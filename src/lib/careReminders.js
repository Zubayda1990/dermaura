// Pure scheduling helpers for the daily care reminders. No side effects so the
// due-check can run on every tick without touching the backend.

export const DEFAULT_SETTINGS = {
  sunscreen_enabled: true,
  sunscreen_interval_hours: 4,
  uv_threshold: 3,
  water_enabled: true,
  water_interval_hours: 2,
  moisturizer_enabled: true,
  moisturizer_interval_hours: 6,
  night_enabled: true,
  night_time: "21:30",
  meals_enabled: true,
  meal_times: ["08:00", "13:00", "19:00"],
  heat_enabled: true,
  heat_threshold_c: 32,
};

/**
 * @param {Date} [d]
 * @returns {string}
 */
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const HOUR = 3600000;
const GRACE = HOUR;

/**
 * @param {string | null | undefined} lastIso
 * @param {string | null | undefined} anchorIso
 * @param {number} hours
 * @param {Date} [now]
 * @returns {Date}
 */
export function nextIntervalAt(lastIso, anchorIso, hours, now = new Date()) {
  const base = new Date(lastIso || anchorIso || now).getTime();
  return new Date(base + (hours || 4) * HOUR);
}

/**
 * @param {string} timeStr
 * @param {Date} [now]
 * @returns {Date}
 */
export function nextDailyAt(timeStr, now = new Date()) {
  const [h, m] = (timeStr || "21:30").split(":").map(Number);
  const d = new Date(now);
  d.setHours(h || 0, m || 0, 0, 0);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  return d;
}

/**
 * @param {string[]} mealTimes
 * @param {Date} [now]
 * @returns {Date | null}
 */
export function nextMealAt(mealTimes, now = new Date()) {
  const minutes = (mealTimes || []).map((t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  });
  if (!minutes.length) return null;
  const current = now.getHours() * 60 + now.getMinutes();
  const next = minutes.sort((a, b) => a - b).find((v) => v > current);
  const wrapsToTomorrow = next == null;
  const target = wrapsToTomorrow ? minutes[0] : next;
  const d = new Date(now);
  if (wrapsToTomorrow) d.setDate(d.getDate() + 1);
  d.setHours(Math.floor(target / 60), target % 60, 0, 0);
  return d;
}

// A once-a-day reminder is due inside a one-hour window after its time and only
// if it has not already fired today for that same time.
/**
 * @param {string} prefix
 * @param {string} timeStr
 * @param {Record<string, string | boolean | number | undefined>} fired
 * @param {Date} now
 * @returns {string | null}
 */
function dailyDue(prefix, timeStr, fired, now) {
  const [h, m] = (timeStr || "").split(":").map(Number);
  if (Number.isNaN(h)) return null;
  const at = new Date(now);
  at.setHours(h, m || 0, 0, 0);
  const key = `${prefix}_${dateKey(now)}_${timeStr}`;
  const elapsed = now.getTime() - at.getTime();
  return elapsed >= 0 && elapsed <= GRACE && !fired[key] ? key : null;
}

/**
 * @typedef {Record<string, any>} CareReminderSettings
 * @typedef {Record<string, string | boolean | number | undefined>} FiredReminderState
 * @typedef {{tempC?: number | null, uvIndex?: number | null, anchor?: string | null, now?: Date}} ReminderContext
 */

/**
 * Returns the reminder keys that are due at the supplied local time and conditions.
 * @param {CareReminderSettings | null | undefined} settings
 * @param {FiredReminderState | null | undefined} lastFired
 * @param {ReminderContext} [context]
 * @returns {string[]}
 */
export function dueReminders(settings, lastFired, { tempC, uvIndex, anchor, now = new Date() } = {}) {
  if (!settings) return [];
  const fired = lastFired || {};
  const due = [];
  const intervalDue = (lastIso, hours) => now.getTime() >= nextIntervalAt(lastIso, anchor, hours, now).getTime();

  // Sunscreen only runs while the local UV index is at or above the threshold.
  const uvActive = typeof uvIndex !== "number" || uvIndex >= (settings.uv_threshold || 3);
  if (settings.sunscreen_enabled && uvActive && intervalDue(fired.sunscreen, settings.sunscreen_interval_hours || 4)) {
    due.push("sunscreen");
  }
  if (settings.water_enabled && intervalDue(fired.water, settings.water_interval_hours || 2)) {
    due.push("water");
  }
  if (settings.moisturizer_enabled && intervalDue(fired.moisturizer, settings.moisturizer_interval_hours || 6)) {
    due.push("moisturizer");
  }
  if (settings.meals_enabled) {
    (settings.meal_times || []).forEach((t) => {
      const key = dailyDue("meal", t, fired, now);
      if (key) due.push(key);
    });
  }
  if (settings.night_enabled && settings.night_time) {
    const key = dailyDue("night", settings.night_time, fired, now);
    if (key) due.push(key);
  }
  if (settings.heat_enabled && typeof tempC === "number" && tempC >= (settings.heat_threshold_c || 32)) {
    const key = `heat_${dateKey(now)}`;
    if (!fired[key]) due.push(key);
  }
  return due;
}

// Open-Meteo UV scale, used both for the card label and the sunscreen gate.
/**
 * @param {number | null | undefined} uv
 * @returns {{key: string, en: string, ar: string} | null}
 */
export function uvStrength(uv) {
  if (typeof uv !== "number") return null;
  if (uv < 3) return { key: "low", en: "Low", ar: "منخفض" };
  if (uv < 6) return { key: "moderate", en: "Moderate", ar: "متوسط" };
  if (uv < 8) return { key: "high", en: "High", ar: "مرتفع" };
  if (uv < 11) return { key: "very_high", en: "Very high", ar: "مرتفع جدًا" };
  return { key: "extreme", en: "Extreme", ar: "شديد" };
}

/**
 * @param {Date | null | undefined} d
 * @returns {string}
 */
export function formatTime(d) {
  if (!d) return "—";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}