import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  dueReminders,
  nextDailyAt,
  nextMealAt,
} from "@/lib/careReminders";

describe("care reminder scheduling", () => {
  it("returns no reminders when settings have not loaded", () => {
    expect(dueReminders(null, {}, { now: new Date(2026, 10, 25, 12, 0) })).toEqual([]);
  });

  it("fires sunscreen only after its interval and while UV meets the configured threshold", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      sunscreen_interval_hours: 4,
      water_enabled: false,
      moisturizer_enabled: false,
      night_enabled: false,
      meals_enabled: false,
      heat_enabled: false,
    };
    const lastFired = { sunscreen: "2026-11-25T08:00:00.000Z" };
    const now = new Date("2026-11-25T13:00:00.000Z");

    expect(dueReminders(settings, lastFired, { uvIndex: 5, now })).toEqual(["sunscreen"]);
    expect(dueReminders(settings, lastFired, { uvIndex: 2, now })).toEqual([]);
  });

  it("fires the heat reminder once per local day when the threshold is reached", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      sunscreen_enabled: false,
      water_enabled: false,
      moisturizer_enabled: false,
      night_enabled: false,
      meals_enabled: false,
      heat_enabled: true,
      heat_threshold_c: 32,
    };
    const now = new Date(2026, 10, 25, 14, 0);

    expect(dueReminders(settings, {}, { tempC: 35, now })).toEqual(["heat_2026-11-25"]);
    expect(dueReminders(settings, { "heat_2026-11-25": true }, { tempC: 35, now })).toEqual([]);
  });

  it("calculates the next daily and meal reminder times", () => {
    const now = new Date(2026, 10, 25, 20, 0);
    expect(nextDailyAt("21:30", now)).toEqual(new Date(2026, 10, 25, 21, 30));
    expect(nextMealAt(["08:00", "13:00", "19:00"], now)).toEqual(new Date(2026, 10, 26, 8, 0));
  });
});
