// Shared helpers for the unified user flow. Keeps a single SkinProfile per
// session/user, persisted via sessionStorage("profileId"), so every downstream
// page (Results, Routine, Shop, Premium) reads the same profile.

import { base44 } from "@/api/base44Client";

import { authService } from "@/lib/authService";
export function getProfileId() {
  try {
    return sessionStorage.getItem("profileId");
  } catch {
    return null;
  }
}

export function saveProfileId(id) {
  try {
    sessionStorage.setItem("profileId", id);
  } catch {}
}

// Everything the clinical flow keeps for one person in this tab. It belongs to
// whoever ran the flow, so it is dropped when that identity changes.
const FLOW_KEYS = ["clinicalIntake", "assessmentSelections", "guestAssessmentResult"];

export function clearFlowSession() {
  try {
    FLOW_KEYS.forEach((key) => sessionStorage.removeItem(key));
    sessionStorage.removeItem("profileId");
  } catch {}
  cachedUserId = undefined;
}

// The signed-in user's id, or null for a public visitor.
let cachedUserId;

async function currentUserId() {
  if (cachedUserId !== undefined) return cachedUserId;
  try {
    const me = await authService.me();
    cachedUserId = me?.id || null;
  } catch {
    cachedUserId = null;
  }
  return cachedUserId;
}

// Resolves the current profile: by stored id first, then by the logged-in
// user's most recent profile. Returns null when no profile exists yet.
// A stored id pointing at another person's record is ignored, so a stale
// session can never render someone else's report.
export async function loadCurrentProfile() {
  const id = getProfileId();
  if (id) {
    try {
      const profile = await base44.entities.SkinProfile.get(id);
      const owner = profile?.created_by_id;
      const me = await currentUserId();
      if (!owner || !me || owner === me) return profile;
    } catch {}
  }
  const me = await currentUserId();
  if (!me) return null;
  try {
    const list = await base44.entities.SkinProfile.filter(
      { created_by_id: me },
      "-created_date",
      1
    );
    if (list[0]) {
      saveProfileId(list[0].id);
      return list[0];
    }
  } catch {}
  return null;
}

// Creates a profile if none exists, otherwise updates the existing one with
// the given patch (merge — only provided fields are overwritten). Avoids
// duplicate profiles for authenticated users. Always persists the id.
export async function ensureProfile(patch) {
  const existing = await loadCurrentProfile();
  if (existing) {
    const updated = await base44.entities.SkinProfile.update(existing.id, patch);
    saveProfileId(updated.id);
    return updated;
  }
  const created = await base44.entities.SkinProfile.create(patch);
  saveProfileId(created.id);
  return created;
}