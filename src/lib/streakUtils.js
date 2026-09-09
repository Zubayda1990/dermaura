// Local-timezone date helpers and streak computation for the Daily Streak tracker.

export const getLocalDateStr = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const addDaysStr = (dateStr, delta) => {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + delta);
  return getLocalDateStr(d);
};

// Returns { current, longest } from a history of { date, morning, night }.
export const computeStreak = (history = []) => {
  const byDate = new Map((history || []).map((h) => [h.date, h]));
  let longest = 0;
  let run = 0;
  const sorted = [...(history || [])].sort((a, b) => a.date.localeCompare(b.date));
  for (const h of sorted) {
    if (h.morning && h.night) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }
  const today = getLocalDateStr();
  const todayEntry = byDate.get(today);
  let cursor =
    todayEntry && todayEntry.morning && todayEntry.night
      ? today
      : addDaysStr(today, -1);
  let current = 0;
  while (byDate.get(cursor) && byDate.get(cursor).morning && byDate.get(cursor).night) {
    current++;
    cursor = addDaysStr(cursor, -1);
  }
  return { current, longest };
};

// Inserts/updates a day entry, keeps history capped to the last 90 days.
export const upsertDay = (history = [], dateStr, partial) => {
  const map = new Map((history || []).map((h) => [h.date, h]));
  const existing = map.get(dateStr) || { date: dateStr, morning: false, night: false };
  map.set(dateStr, { ...existing, ...partial });
  const sorted = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  return sorted.slice(-90);
};