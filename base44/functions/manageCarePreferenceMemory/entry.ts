import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store, private");
  headers.set("Pragma", "no-cache");
  return Response.json(body, { ...init, headers });
}
import {
  CARE_PREFERENCE_MEMORY_CONSENT_VERSION,
  DEFAULT_CARE_PREFERENCES,
  carePreferenceOwnerFilter,
  isCarePreferenceMemoryOperational,
  isEligibleCareProfile,
  normalizeCarePreferencePatch,
  normalizeEntityRows,
  publicCarePreferenceMemory,
  selectSingleCareMemoryRecord,
} from "../_shared/carePreferenceMemoryPolicy.ts";

async function getEligibleProfile(base44: any, userId: string) {
  const result = await base44.entities.SkinProfile.filter(
    { created_by_id: userId },
    "-created_date",
    1,
    0,
    ["id", "age_range"],
  );
  const rows = normalizeEntityRows(result);
  return rows[0] || null;
}

async function getOwnedMemory(
  base44: any,
  authenticatedUser: any,
  includePreferences: boolean,
) {
  const ownerFilter = carePreferenceOwnerFilter(authenticatedUser);
  if (!ownerFilter) {
    return { ownerFilter: null, records: [], selection: { ok: false as const, reason: "missing_authenticated_owner" } };
  }

  const fields = includePreferences
    ? ["id", "owner_user_id", "consent_status", "consent_version", "consented_at", "withdrawn_at", "preferred_language", "answer_style", "routine_format"]
    : ["id", "owner_user_id", "consent_status", "consent_version"];

  const result = await base44.asServiceRole.entities.CarePreferenceMemory.filter(
    ownerFilter,
    "-updated_date",
    20,
    0,
    fields,
  );
  const records = normalizeEntityRows(result);
  return {
    ownerFilter,
    records,
    selection: selectSingleCareMemoryRecord(records),
  };
}

export default async function(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, { status: 405 });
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
      return jsonResponse({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const action = typeof body?.action === "string" ? body.action : "get";
    if (!["get", "save", "withdraw", "delete"].includes(action)) {
      return jsonResponse({ error: "Unsupported action." }, { status: 400 });
    }

    const includePreferences =
      isCarePreferenceMemoryOperational() && (action === "get" || action === "save");
    const lookup = await getOwnedMemory(base44, user, includePreferences);
    if (!lookup.ownerFilter) {
      return jsonResponse({ error: "Authentication required." }, { status: 401 });
    }

    if (!lookup.selection.ok) {
      if (action === "delete") {
        const result = await base44.asServiceRole.entities.CarePreferenceMemory.deleteMany(lookup.ownerFilter);
        if (result?.success === false) throw new Error("Preference memory deletion failed.");
        return jsonResponse({
          enabled: isCarePreferenceMemoryOperational(),
          deleted: true,
          duplicate_records_removed: result?.deleted ?? lookup.records.length,
        });
      }

      if (action === "withdraw") {
        const result = await base44.asServiceRole.entities.CarePreferenceMemory.updateMany(
          lookup.ownerFilter,
          {
            $set: {
              consent_status: "withdrawn",
              withdrawn_at: new Date().toISOString(),
              preferred_language: DEFAULT_CARE_PREFERENCES.preferred_language,
              answer_style: DEFAULT_CARE_PREFERENCES.answer_style,
              routine_format: DEFAULT_CARE_PREFERENCES.routine_format,
            },
          },
        );
        if (result?.success === false) throw new Error("Preference memory withdrawal failed.");
        return jsonResponse({
          enabled: isCarePreferenceMemoryOperational(),
          withdrawn: true,
          duplicate_records_resolved: true,
        });
      }

      if (action === "get") {
        return jsonResponse({
          enabled: isCarePreferenceMemoryOperational(),
          has_existing_memory: lookup.records.length > 0,
          duplicate_records: true,
          consent_status: "duplicate_conflict",
          message: "Preference memory is unavailable pending duplicate-record cleanup.",
        });
      }

      return jsonResponse({
        error: "Preference memory is unavailable pending duplicate-record review.",
        code: lookup.selection.reason,
      }, { status: 409 });
    }

    const existing = lookup.selection.record;

    if (action === "delete") {
      if (existing?.id) {
        const result = await base44.asServiceRole.entities.CarePreferenceMemory.delete(existing.id);
        if (result?.success === false) throw new Error("Preference memory deletion failed.");
      }
      return jsonResponse({ enabled: isCarePreferenceMemoryOperational(), deleted: true });
    }

    if (action === "withdraw") {
      if (!existing || existing.consent_status !== "active") {
        return jsonResponse({
          enabled: isCarePreferenceMemoryOperational(),
          withdrawn: false,
          memory: publicCarePreferenceMemory(existing),
        });
      }

      const updated = await base44.asServiceRole.entities.CarePreferenceMemory.update(existing.id, {
        consent_status: "withdrawn",
        withdrawn_at: new Date().toISOString(),
        preferred_language: DEFAULT_CARE_PREFERENCES.preferred_language,
        answer_style: DEFAULT_CARE_PREFERENCES.answer_style,
        routine_format: DEFAULT_CARE_PREFERENCES.routine_format,
      });

      return jsonResponse({
        enabled: isCarePreferenceMemoryOperational(),
        withdrawn: true,
        memory: publicCarePreferenceMemory(updated),
      });
    }

    if (!isCarePreferenceMemoryOperational()) {
      if (action === "get") {
        return jsonResponse({
          enabled: false,
          status: "disabled_pending_privacy_review",
          has_existing_memory: Boolean(existing),
          consent_status: existing?.consent_status || "not_consented",
          message: "Preference memory is disabled. Existing records can still be withdrawn or deleted.",
        });
      }
      return jsonResponse({ error: "Preference memory is not enabled." }, { status: 503 });
    }

    if (action === "get") {
      const profile = await getEligibleProfile(base44, user.id);
      const eligible = isEligibleCareProfile(profile);
      const memory = eligible
        ? publicCarePreferenceMemory(existing)
        : {
            consent_status: existing?.consent_status || "not_consented",
            preferences: { ...DEFAULT_CARE_PREFERENCES },
          };
      return jsonResponse({
        enabled: true,
        eligible,
        has_existing_memory: Boolean(existing),
        consent_version_required: CARE_PREFERENCE_MEMORY_CONSENT_VERSION,
        requires_reconsent: Boolean(
          existing?.consent_status === "active" &&
          existing?.consent_version !== CARE_PREFERENCE_MEMORY_CONSENT_VERSION
        ),
        memory,
        reason: eligible ? undefined : "eligible_profile_required",
      });
    }

    const profile = await getEligibleProfile(base44, user.id);
    if (!isEligibleCareProfile(profile)) {
      return jsonResponse({
        enabled: true,
        eligible: false,
        has_existing_memory: Boolean(existing),
        consent_status: existing?.consent_status || "not_consented",
        reason: "eligible_profile_required",
      });
    }

    const normalized = normalizeCarePreferencePatch(body?.preferences);
    if (!normalized.ok) {
      return jsonResponse({ error: normalized.error }, { status: 400 });
    }

    const needsConsent = !existing ||
      existing.consent_status !== "active" ||
      existing.consent_version !== CARE_PREFERENCE_MEMORY_CONSENT_VERSION;
    if (needsConsent && (
      body?.consentAccepted !== true ||
      body?.consentVersion !== CARE_PREFERENCE_MEMORY_CONSENT_VERSION
    )) {
      return jsonResponse({
        error: "Explicit, current consent is required before saving preference memory.",
        code: "CONSENT_REQUIRED",
      }, { status: 428 });
    }

    if (needsConsent) {
      const values = {
        ...DEFAULT_CARE_PREFERENCES,
        ...normalized.patch,
      };
      const saved = existing?.id
        ? await base44.asServiceRole.entities.CarePreferenceMemory.update(existing.id, {
            ...values,
            consent_status: "active",
            consent_version: CARE_PREFERENCE_MEMORY_CONSENT_VERSION,
            consented_at: new Date().toISOString(),
            withdrawn_at: "",
          })
        : await base44.asServiceRole.entities.CarePreferenceMemory.create({
            owner_user_id: user.id,
            consent_status: "active",
            consent_version: CARE_PREFERENCE_MEMORY_CONSENT_VERSION,
            consented_at: new Date().toISOString(),
            ...values,
          });

      return jsonResponse({
        enabled: true,
        saved: true,
        has_existing_memory: true,
        memory: publicCarePreferenceMemory(saved),
      });
    }

    const saved = await base44.asServiceRole.entities.CarePreferenceMemory.update(
      existing.id,
      normalized.patch,
    );

    return jsonResponse({
      enabled: true,
      saved: true,
      has_existing_memory: true,
      memory: publicCarePreferenceMemory(saved),
    });
  } catch {
    return jsonResponse({ error: "Preference memory operation failed." }, { status: 500 });
  }
}
