import { useEffect, useRef } from "react";
import { dueReminders } from "@/lib/careReminders";

/**
 * Checks every minute while the app is open which care reminders are due.
 * Background delivery would need a scheduled workflow; this hook only runs in
 * the open app, so it never pretends to alert a closed browser.
 */
/** @typedef {{settings:any,lastFired:any,tempC?:number,uvIndex?:number,anchor?:string,enabled:boolean,onFire?:(due:string[])=>void}} ReminderSnapshot */
/** @param {ReminderSnapshot} options */
export function useCareReminders({ settings, lastFired, tempC, uvIndex, anchor, enabled, onFire }) {
  const ref = useRef(/** @type {ReminderSnapshot} */ ({ settings: null, lastFired: {}, enabled: false }));
  ref.current = { settings, lastFired, tempC, uvIndex, anchor, onFire, enabled };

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