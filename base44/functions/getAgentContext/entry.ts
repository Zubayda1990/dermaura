import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

function text(value: unknown): string { return typeof value === "string" ? value.trim() : ""; }
function arr(value: unknown): string[] { return Array.isArray(value) ? value.map(text).filter(Boolean) : []; }
function normalize(value: string): string { return value.toLowerCase().replace(/[\u064B-\u065F\u0670]/g, "").replace(/\s+/g, " ").trim(); }
function pregnancyFlag(history: string[]): boolean {
  return history.some((item) => /pregnan|حامل|حمل|breastfeed|رضاع/.test(normalize(item)));
}
function summarizeRoutine(routine: any) {
  const phases = [routine?.morning, routine?.night, routine?.morning_routine, routine?.night_routine];
  const items: string[] = [];
  for (const phase of phases) {
    if (Array.isArray(phase)) for (const step of phase) {
      const value = text(step?.active_ingredient || step?.ingredient || step?.name || step);
      if (value) items.push(value);
    }
  }
  return [...new Set(items)].slice(0, 20);
}
function analyzeTemporal(factors: any[], symptoms: any[]) {
  if (factors.length < 3 || symptoms.length < 6) return { status: "insufficient_data", insights: [] };
  const byFactor = new Map<string, any[]>();
  for (const factor of factors) {
    const key = text(factor?.factor) || "other";
    if (!byFactor.has(key)) byFactor.set(key, []);
    byFactor.get(key)!.push(factor);
  }
  const insights: any[] = [];
  for (const [factor, observations] of byFactor.entries()) {
    for (const lag of [1, 2, 3]) {
      const exposed: number[] = [];
      const exposedDates = new Set<string>();
      for (const observation of observations) {
        const base = new Date(text(observation?.logged_date) + "T00:00:00Z").getTime();
        if (!Number.isFinite(base)) continue;
        const target = new Date(base + lag * 86400000).toISOString().slice(0, 10);
        for (const match of symptoms.filter((s) => text(s?.logged_date) === target)) exposed.push(Number(match?.severity) || 0);
        exposedDates.add(target);
      }
      const baseline = symptoms.filter((s) => !exposedDates.has(text(s?.logged_date))).map((s) => Number(s?.severity) || 0);
      if (exposed.length < 2 || baseline.length < 2) continue;
      const avg = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
      const difference = avg(exposed) - avg(baseline);
      if (Math.abs(difference) < 0.6) continue;
      insights.push({
        factor, lag_days: lag, exposed_observations: exposed.length, baseline_observations: baseline.length,
        average_difference: Number(difference.toFixed(2)),
        confidence: exposed.length >= 4 && baseline.length >= 4 ? "moderate" : "low",
        interpretation: "association_only",
      });
    }
  }
  return { status: insights.length ? "reviewable_pattern" : "no_reviewable_pattern", insights: insights.slice(0, 6) };
}
export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    const base44 = createClientFromRequest(req);
    let user: any = null;
    try { user = await base44.auth.me(); } catch {}
    if (!user?.id) return Response.json({ authenticated: false, context_available: false, reason: "No authenticated patient context is available to this agent turn." });
    const [profiles, factorsResult, symptomsResult] = await Promise.all([
      base44.asServiceRole.entities.SkinProfile.filter({ created_by_id: user.id }, "-created_date", 1),
      base44.asServiceRole.entities.SkinFactorLog.filter({ created_by_id: user.id }, "-logged_date", 100),
      base44.asServiceRole.entities.SymptomLog.filter({ created_by_id: user.id }, "-logged_date", 100),
    ]);
    const profile = Array.isArray(profiles) ? profiles[0] : (profiles?.items || [])[0];
    const factors = Array.isArray(factorsResult) ? factorsResult : (factorsResult?.items || []);
    const symptoms = Array.isArray(symptomsResult) ? symptomsResult : (symptomsResult?.items || []);
    if (!profile) return Response.json({ authenticated: true, context_available: false, reason: "No saved skin profile is available." });
    const medicalHistory = arr(profile.medical_history);
    return Response.json({
      authenticated: true, context_available: true,
      patient_context: {
        skin_type: text(profile.skin_type), concerns: arr(profile.concerns).slice(0, 12),
        allergies: arr(profile.allergies).slice(0, 12),
        pregnancy_or_breastfeeding_flag: pregnancyFlag(medicalHistory),
        medication_context_present: Boolean(text(profile.medications)),
        routine_ingredients: summarizeRoutine(profile.routine),
      },
      temporal_context: {
        recent_factor_count: factors.length, recent_symptom_count: symptoms.length,
        analysis: analyzeTemporal(factors, symptoms),
      },
      governance: {
        source: "user-owned structured profile and logs",
        use_for: ["personalized_context", "safety_screening", "temporal_pattern_review"],
        do_not_use_as: ["diagnosis", "proof_of_causality", "prescription_authority"],
      },
    });
  } catch (error: any) {
    return Response.json({ error: error?.message || "Agent context retrieval failed" }, { status: 500 });
  }
}
