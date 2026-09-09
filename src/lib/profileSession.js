// Shared helpers for the unified user flow. Keeps a single SkinProfile per
// session/user, persisted via sessionStorage("profileId"), so every downstream
// page (Results, Routine, Shop, Premium) reads the same profile.

import { base44 } from "@/api/base44Client";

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

// Resolves the current profile: by stored id first, then by the logged-in
// user's most recent profile. Returns null when no profile exists yet.
export async function loadCurrentProfile() {
  const id = getProfileId();
  if (id) {
    try {
      return await base44.entities.SkinProfile.get(id);
    } catch {}
  }
  try {
    const me = await base44.auth.me();
    const list = await base44.entities.SkinProfile.filter(
      { created_by_id: me.id },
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