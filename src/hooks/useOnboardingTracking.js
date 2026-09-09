import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";

const genSessionId = () => {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  } catch {}
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

/**
 * Logs onboarding progression to backend analytics on every step and maintains
 * an OnboardingDropoff record that captures exactly where a user abandons the flow.
 * Incomplete records (completed=false) with their last_step represent drop-offs.
 */
export function useOnboardingTracking(stepIdx, stepId, totalSteps) {
  const recordIdRef = useRef(null);

  // Create (or resume) a drop-off record for this onboarding session
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let sid = sessionStorage.getItem("onboarding_session_id");
        if (!sid) {
          sid = genSessionId();
          sessionStorage.setItem("onboarding_session_id", sid);
        }
        const existing = sessionStorage.getItem("onboarding_dropoff_id");
        if (existing) {
          recordIdRef.current = existing;
          return;
        }
        const rec = await base44.entities.OnboardingDropoff.create({
          session_id: sid,
          last_step: "welcome",
          last_step_index: 0,
          completed: false,
        });
        if (!cancelled && rec?.id) {
          recordIdRef.current = rec.id;
          sessionStorage.setItem("onboarding_dropoff_id", rec.id);
        }
      } catch (e) {
        console.error("[onboarding-dropoff] create failed", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Log progression on every step
  useEffect(() => {
    if (stepId == null) return;
    try {
      base44.analytics?.track?.({
        eventName: "onboarding_step_viewed",
        properties: { step: stepId, step_index: stepIdx, total_steps: totalSteps },
      });
    } catch (e) {
      // Don't let analytics break onboarding, but surface the failure to devs.
      console.warn("[onboarding-tracking] analytics track failed", e);
    }
    const rid = recordIdRef.current;
    if (rid) {
      base44.entities.OnboardingDropoff.update(rid, {
        last_step: stepId,
        last_step_index: stepIdx,
      }).catch((e) => console.warn("[onboarding-tracking] dropoff update failed", e));
    }
  }, [stepIdx, stepId, totalSteps]);

  const markCompleted = async () => {
    const rid = recordIdRef.current;
    try {
      base44.analytics?.track?.({
        eventName: "onboarding_completed",
        properties: { total_steps: totalSteps },
      });
    } catch (e) {
      console.warn("[onboarding-tracking] analytics track failed", e);
    }
    try {
      if (rid) {
        await base44.entities.OnboardingDropoff.update(rid, {
          completed: true,
          last_step: stepId,
          last_step_index: stepIdx,
        });
      }
    } catch (e) {
      console.warn("[onboarding-tracking] dropoff complete failed", e);
    }
    sessionStorage.removeItem("onboarding_session_id");
    sessionStorage.removeItem("onboarding_dropoff_id");
  };

  return { markCompleted };
}