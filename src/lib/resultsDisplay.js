/**
 * Display guards for the Results screen.
 *
 * These only shape what is printed. Nothing is added, reinterpreted or approved:
 * a blank entry is dropped, an exact repeat is printed once, and a stored record
 * is never altered — so the screen cannot show an empty, placeholder or
 * duplicated clinical line.
 */

/** Trimmed, deduplicated strings; blanks dropped. */
export function cleanList(values) {
  const list = Array.isArray(values) ? values : values ? [values] : [];
  const seen = new Set();
  const out = [];
  list.forEach((value) => {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text) return;
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(text);
  });
  return out;
}

/** Safety alerts with both sides present, printed once per identical alert. */
export function uniqueAlerts(alerts) {
  const list = Array.isArray(alerts) ? alerts : [];
  const seen = new Set();
  const out = [];
  list.forEach((alert) => {
    const symptom = String(alert?.symptom || "").trim();
    const advice = String(alert?.advice || "").trim();
    if (!symptom && !advice) return;
    const key = `${symptom}|${advice}`.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ ...alert, symptom, advice });
  });
  return out;
}

/** Clinical matches printed once per record and climate. */
export function uniqueMatches(matches) {
  const list = Array.isArray(matches) ? matches : [];
  const seen = new Set();
  const out = [];
  list.forEach((match) => {
    if (!match) return;
    const key = `${match.record_id || match.skin_concern || ""}|${match.climate_type || ""}`.toLowerCase();
    if (!key.trim() || seen.has(key)) return;
    seen.add(key);
    out.push(match);
  });
  return out;
}

/** A stored score is printed only when it is a real number. */
export function numericScore(value) {
  return typeof value === "number" && Number.isFinite(value);
}