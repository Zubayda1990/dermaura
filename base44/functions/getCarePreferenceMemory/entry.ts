import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import {
  carePreferenceOwnerFilter,
  isCarePreferenceMemoryOperational,
  isEligibleCareProfile,
  normalizeEntityRows,
  publicCarePreferenceMemory,
  selectSingleCareMemoryRecord,
} from "../_shared/carePreferenceMemoryPolicy.ts";

export default async function(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    let user: any = null;
    try {
      user = await base44.auth.me();
    } catch {
      user = null;
    }

    if (!user?.id) {
      return Response.json({ enabled: false, available: false, reason: "authentication_required" });
    }

    if (!isCarePreferenceMemoryOperational()) {
      return Response.json({ enabled: false, available: false, reason: "privacy_review_pending" });
    }

    const profilesResult = await base44.entities.SkinProfile.filter(
      { created_by_id: user.id },
      "-created_date",
      1,
      0,
      ["id", "age_range"],
    );
    const profiles = normalizeEntityRows(profilesResult);
    if (!isEligibleCareProfile(profiles[0])) {
      return Response.json({ enabled: true, available: false, reason: "eligible_profile_required" });
    }

    const ownerFilter = carePreferenceOwnerFilter(user);
    if (!ownerFilter) return Response.json({ enabled: false, available: false, reason: "authentication_required" }, { status: 401 });
    const result = await base44.asServiceRole.entities.CarePreferenceMemory.filter(
      ownerFilter,
      "-updated_date",
      2,
      0,
    );
    const selection = selectSingleCareMemoryRecord(normalizeEntityRows(result));
    if (!selection.ok) {
      return Response.json({ enabled: true, available: false, reason: "duplicate_owner_records" }, { status: 409 });
    }

    const memory = publicCarePreferenceMemory(selection.record);
    if (memory.consent_status !== "active") {
      return Response.json({ enabled: true, available: false, reason: "consent_not_active" });
    }

    return Response.json({
      enabled: true,
      available: true,
      preferences: memory.preferences,
      usage: "communication_and_presentation_only",
    });
  } catch {
    return Response.json({ enabled: false, available: false, reason: "memory_unavailable" }, { status: 500 });
  }
}
