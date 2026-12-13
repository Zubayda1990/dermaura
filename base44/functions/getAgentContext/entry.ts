import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { analyzeTemporal } from "../../shared/temporalAnalysis.ts";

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
    // Base44 SDK filter() is typed to return arrays; do not branch into an
    // impossible { items: [...] } envelope that Deno narrows to never.
    const profile = profiles[0];
    const factors = factorsResult;
    const symptoms = symptomsResult;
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
  } catch {
    // Do not expose SDK, entity, or service-role error details to callers.
    return Response.json({ error: "Agent context retrieval failed." }, { status: 500 });
  }
}
