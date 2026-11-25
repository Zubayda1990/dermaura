import { useEffect, useRef } from "react";
import { dueReminders } from "@/lib/careReminders";

/**
 * @typedef {{
 *   settings: Record<string, any> | null | undefined;
 *   lastFired?: Record<string, string | boolean | number | undefined> | null;
 *   tempC?: number | null;
 *   uvIndex?: number | null;
 *   anchor?: string | null;
 *   enabled: boolean;
 *   onFire?: (due: string[]) => void;
 * }} CareReminderInputs
 */

/**
 * Mutable snapshot read by the interval callback. Keeping the latest inputs in
 * a ref avoids recreating the minute timer whenever weather/profile values change.
 * @typedef {CareReminderInputs & {settings: Record<string, any> | null}} CareReminderState
 */

/**
 * Checks every minute while the app is open which care reminders are due.
 * Background delivery would need a scheduled workflow; this hook only runs in
 * the open app, so it never pretends to alert a closed browser.
 * @param {CareReminderInputs} options
 */
export function useCareReminders({ settings, lastFired, tempC, uvIndex, anchor, enabled, onFire }) {
  /** @type {import("react").MutableRefObject<CareReminderState>} */
  const ref = useRef(/** @type {CareReminderState} */ ({
    settings: null,
    lastFired: undefined,
    tempC: null,
    uvIndex: null,
    anchor: null,
    enabled: false,
    onFire: undefined,
  }));
  ref.current = { settings: settings || null, lastFired, tempC, uvIndex, anchor, onFire, enabled };

  useEffect(() => {
    const tick = () => {
      const c = ref.current;
      if (!c.enabled || !c.settings) return;
      const due = dueReminders(c.settings, c.lastFired, { tempC: c.tempC, uvIndex: c.uvIndex, anchor: c.anchor });
      if (due.length) c.onFire?.(due);
    };
    tick();
    const id = setInterval(tick, 60 * 1000);
    return () => clearInterval(id);
  }, [enabled]);
}