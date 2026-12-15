import { createClientFromRequest } from "npm:@base44/sdk";
import {
  DECISION_MARKER,
  DECISION_KEYS,
  REOPEN_MARKER,
  REVIEWER_DISCIPLINES,
  approvalBlockers,
  asArray,
  credentialMatchesReviewer,
  canIndependentlyVerifyCredential,
  credentialRegistrationTarget,
  reviewerHasOtherDisciplineDecision,
  requiredRoles,
  pendingVerifiedRoles,
  pendingReviewerRoles,
  reviewerQueueClaims,
  verifiedReviewerDisciplines,
  currentReviewRoundStartedAt,
  formatDecisionNote,
  formatReopenNote,
  text,
  validateBilingualInterpretationRequest,
  validateBilingualInterpretationClaim,
  bilingualInterpretationWriteGuard,
  nextClaimVersion,
  verifiedFinalStatusFor,
  evidencePreparationOutcome,
} from "./policy.ts";
import { resolveClaimPrimaryKnowledgeSource } from "../../shared/knowledgeSourceIdentity.ts";

const NOTE_SCOPES = new Set(["source", "wording", "clinical", "regulatory", "testing", "governance"]);
const NOTE_VERDICTS = new Set(["supported", "partially_supported", "unsupported", "needs_more_evidence", "abstain"]);
const NOTE_DISCIPLINES = new Set([
  ...REVIEWER_DISCIPLINES,
  "evidence_librarian",
  "quality_lead",
  "governance",
  "other",
]);

function responseError(message: string, status = 400, code = "INVALID_REQUEST", extra = {}) {
  return Response.json({ success: false, error: message, code, ...extra }, { status });
}

function historyLine(at: string, from: string, to: string, actor: string, rationale: string) {
  return `${at} · ${from} → ${to} · ${actor} · ${rationale}`;
}

async function registerCredential(base44: any, user: any, body: any) {
  const registrationTarget = credentialRegistrationTarget(user, body.reviewerUserId);
  if (!registrationTarget.allowed) {
    return responseError(
      "A professional may register only their own credential. Administrators may register another account after confirming the professional's consent.",
      403,
      "SELF_REGISTRATION_ONLY"
    );
  }
  const reviewerUserId = registrationTarget.reviewerUserId;
  const discipline = text(body.discipline).toLowerCase();
  const credentialReference = text(body.credentialReference);
  const credentialType = text(body.credentialType);
  if (!reviewerUserId || !credentialReference || !credentialType || !REVIEWER_DISCIPLINES.includes(discipline as any)) {
    return responseError("A reviewer account, supported discipline, credential type, and credential reference are required.", 422, "CREDENTIAL_FIELDS_REQUIRED");
  }
  if (body.registrationConsent !== true) {
    return responseError(
      "The professional's explicit consent to credential registration and verification must be recorded.",
      422,
      "CREDENTIAL_CONSENT_REQUIRED"
    );
  }

  const reviewer = await base44.asServiceRole.entities.User.get(reviewerUserId);
  if (!reviewer?.id || !["admin", "user"].includes(text(reviewer.role))) {
    return responseError("The reviewer must be an existing account in this app.", 422, "REVIEWER_ACCOUNT_INVALID");
  }

  const existing = asArray(await base44.asServiceRole.entities.ReviewerCredential.filter({
    reviewer_user_id: reviewer.id,
    discipline,
    credential_reference: credentialReference,
  }));
  const activeDuplicate = existing.find((item: any) => item.verification_status !== "revoked");
  if (activeDuplicate) {
    return responseError(
      "This credential is already registered for this reviewer and discipline. Check its current verification status before submitting again.",
      409,
      "CREDENTIAL_DUPLICATE",
      { existingStatus: text(activeDuplicate.verification_status) }
    );
  }

  const consentAt = new Date().toISOString();
  const credential = await base44.asServiceRole.entities.ReviewerCredential.create({
    reviewer_user_id: reviewer.id,
    reviewer_email: text(reviewer.email).toLowerCase(),
    reviewer_display_name: text(reviewer.full_name) || text(reviewer.email),
    discipline,
    credential_reference: credentialReference,
    credential_type: credentialType,
    verification_status: "pending",
    registered_by_user_id: user.id,
    registration_notes: text(body.registrationNotes),
    registration_consent: true,
    registration_consent_at: consentAt,
    registration_consent_method: registrationTarget.mode,
    registration_consent_recorded_by_user_id: user.id,
  });

  return Response.json({
    success: true,
    credential,
    message: "Credential registered as pending. A different administrator must independently verify it before it can support a review decision.",
  }, { status: 201 });
}

async function verifyCredential(base44: any, user: any, body: any) {
  const credentialId = text(body.credentialId);
  const verificationSource = text(body.verificationSource);
  const verificationNotes = text(body.verificationNotes);
  if (!credentialId || verificationSource.length < 8 || verificationNotes.length < 15) {
    return responseError("Credential id, verification source, and a meaningful verification note are required.", 422, "VERIFICATION_DETAILS_REQUIRED");
  }

  const credential = await base44.asServiceRole.entities.ReviewerCredential.get(credentialId);
  if (!credential?.id) return responseError("Credential record not found.", 404, "CREDENTIAL_NOT_FOUND");
  if (credential.verification_status !== "pending") {
    return responseError("Only pending credentials can be verified. Revoke or register a new record when appropriate.", 409, "CREDENTIAL_NOT_PENDING");
  }
  if (!canIndependentlyVerifyCredential(credential, user)) {
    return responseError(
      "The verifier must be different from both the reviewer and the administrator who registered the credential.",
      403,
      "INDEPENDENT_VERIFIER_REQUIRED"
    );
  }

  const reviewer = await base44.asServiceRole.entities.User.get(credential.reviewer_user_id);
  if (!reviewer?.id || !["admin", "user"].includes(text(reviewer.role)) || text(reviewer.email).toLowerCase() !== text(credential.reviewer_email).toLowerCase()) {
    return responseError("The registered reviewer account no longer matches the credential record.", 409, "REVIEWER_ACCOUNT_MISMATCH");
  }

  const updated = await base44.asServiceRole.entities.ReviewerCredential.update(credential.id, {
    verification_status: "verified",
    verified_by_user_id: user.id,
    verified_at: new Date().toISOString(),
    verification_source: verificationSource,
    verification_notes: verificationNotes,
  });

  return Response.json({ success: true, credential: updated });
}

async function revokeCredential(base44: any, user: any, body: any) {
  const credentialId = text(body.credentialId);
  const reason = text(body.reason);
  if (!credentialId || reason.length < 10) {
    return responseError("Credential id and a revocation reason are required.", 422, "REVOCATION_REASON_REQUIRED");
  }
  const credential = await base44.asServiceRole.entities.ReviewerCredential.get(credentialId);
  if (!credential?.id) return responseError("Credential record not found.", 404, "CREDENTIAL_NOT_FOUND");

  const updated = await base44.asServiceRole.entities.ReviewerCredential.update(credential.id, {
    verification_status: "revoked",
    revoked_by_user_id: user.id,
    revoked_at: new Date().toISOString(),
    revocation_reason: reason,
  });
  return Response.json({ success: true, credential: updated });
}

async function getMyCredentials(base44: any, user: any) {
  const items = asArray(await base44.asServiceRole.entities.ReviewerCredential.filter({
    reviewer_user_id: user.id,
  }));
  return Response.json({
    success: true,
    credentials: items.map((item: any) => ({
      id: item.id,
      discipline: item.discipline,
      credential_type: item.credential_type,
      credential_reference: item.credential_reference,
      verification_status: item.verification_status,
      registration_consent_at: item.registration_consent_at,
      verified_at: item.verified_at,
      revocation_reason: item.revocation_reason,
    })),
  });
}

async function getReviewerQueue(base44: any, user: any) {
  const currentUserCredentials = asArray(await base44.asServiceRole.entities.ReviewerCredential.filter({
    reviewer_user_id: user.id,
    verification_status: "verified",
  }));
  const disciplines = verifiedReviewerDisciplines(currentUserCredentials, user);
  if (!disciplines.length) {
    return responseError(
      "No independently verified reviewer discipline is linked to this account.",
      403,
      "VERIFIED_CREDENTIAL_REQUIRED"
    );
  }

  const [allClaims, allNotes, allSources, allPreparations, allCredentials] = await Promise.all([
    base44.asServiceRole.entities.KnowledgeClaim.list(),
    base44.asServiceRole.entities.ReviewNote.list("-created_date"),
    base44.asServiceRole.entities.KnowledgeSource.list(),
    base44.asServiceRole.entities.EvidencePreparation.list("-created_date", 500),
    base44.asServiceRole.entities.ReviewerCredential.list("-created_date", 500),
  ]);

  const credentialRegistry = asArray(allCredentials);
  const claims = reviewerQueueClaims(
    asArray(allClaims),
    asArray(allNotes),
    disciplines,
    credentialRegistry
  );
  const claimIds = new Set(claims.map((claim) => text(claim.claim_id)));
  const notes = asArray(allNotes).filter((note) => claimIds.has(text(note.claim_id)));
  const sourceIds = new Set(
    claims.flatMap((claim) => [
      ...(Array.isArray(claim.source_ids) ? claim.source_ids : []),
      claim.primary_source_id,
    ]).map(text).filter(Boolean)
  );
  const sources = asArray(allSources).filter((source) => sourceIds.has(text(source.source_id)));
  const evidencePreparations = asArray(allPreparations)
    .filter((item) => claimIds.has(text(item.claim_id)));
  const queue = claims.map((claim) => {
    const claimNotes = notes.filter((note) => text(note.claim_id) === text(claim.claim_id));
    return {
      claim,
      pendingDisciplines: pendingReviewerRoles(claim, claimNotes, disciplines, credentialRegistry),
    };
  });

  return Response.json({
    success: true,
    reviewerDisciplines: disciplines,
    queue,
    notes,
    sources,
    evidencePreparations,
  });
}

async function saveGenericNote(base44: any, user: any, body: any) {
  const input = body.note && typeof body.note === "object" ? body.note : {};
  const noteText = text(input.note_text);
  const scope = text(input.note_scope);
  const verdict = text(input.verdict);
  const discipline = text(input.reviewer_discipline).toLowerCase();

  if (noteText.length < 5 || !NOTE_SCOPES.has(scope) || !NOTE_VERDICTS.has(verdict) || !NOTE_DISCIPLINES.has(discipline)) {
    return responseError("The review note is incomplete or contains an unsupported scope, verdict, or discipline.", 422, "NOTE_FIELDS_INVALID");
  }
  if (noteText.startsWith(DECISION_MARKER) || noteText.startsWith("HUMAN REVIEW — decision:") || noteText.startsWith(REOPEN_MARKER)) {
    return responseError("Workflow decision markers can only be written by the protected decision workflow.", 403, "WORKFLOW_MARKER_FORBIDDEN");
  }

  const claimRecordId = text(input.claim_record_id);
  const claim = claimRecordId ? await base44.asServiceRole.entities.KnowledgeClaim.get(claimRecordId) : null;
  if (!claim?.id || text(claim.claim_id) !== text(input.claim_id)) {
    return responseError("The related claim record could not be confirmed.", 404, "CLAIM_NOT_FOUND");
  }

  const payload = {
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: Number(input.claim_version_at_note) || Number(claim.version) || 1,
    claim_status_at_note: text(input.claim_status_at_note) || text(claim.status) || "draft",
    claim_snapshot_en: text(input.claim_snapshot_en) || text(claim.claim_en),
    claim_snapshot_ar: text(claim.claim_ar),
    claim_permitted_interpretation_en_snapshot: text(claim.permitted_interpretation_en),
    claim_permitted_interpretation_ar_snapshot: text(claim.permitted_interpretation_ar),
    claim_limitations_snapshot: Array.isArray(claim.limitations)
      ? claim.limitations.map((item: any) => text(item)).filter(Boolean)
      : [],
    claim_applies_only_when_snapshot: text(claim.applies_only_when),
    note_scope: scope,
    verdict,
    reviewer_discipline: discipline,
    reviewer_qualification_ref: text(input.reviewer_qualification_ref),
    reviewer_user_id: user.id,
    reviewer_qualification_verified: false,
    reviewer_credential_id: "",
    decision_committed: false,
    audit_log_committed: false,
    workflow_event_committed: false,
    evidence_locator_checked: text(input.evidence_locator_checked),
    source_id: text(input.source_id),
    note_text: noteText,
    proposed_wording_en: text(input.proposed_wording_en),
    proposed_wording_ar: text(input.proposed_wording_ar),
    stop_gate: Boolean(input.stop_gate),
  };

  const note = await base44.asServiceRole.entities.ReviewNote.create(payload);
  return Response.json({ success: true, note });
}

async function reopenClaim(base44: any, user: any, body: any) {
  const claimRecordId = text(body.claimRecordId);
  const reason = text(body.reason);
  if (!claimRecordId || reason.length < 10) {
    return responseError("Claim record and a reason of at least 10 characters are required.", 422, "REOPEN_DETAILS_REQUIRED");
  }

  const claim = await base44.asServiceRole.entities.KnowledgeClaim.get(claimRecordId);
  if (!claim?.id) return responseError("Claim not found.", 404, "CLAIM_NOT_FOUND");

  const at = new Date().toISOString();
  const note = await base44.asServiceRole.entities.ReviewNote.create({
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: Number(claim.version) || 1,
    claim_status_at_note: text(claim.status) || "draft",
    claim_snapshot_en: text(claim.claim_en),
    claim_snapshot_ar: text(claim.claim_ar),
    claim_permitted_interpretation_en_snapshot: text(claim.permitted_interpretation_en),
    claim_permitted_interpretation_ar_snapshot: text(claim.permitted_interpretation_ar),
    claim_limitations_snapshot: Array.isArray(claim.limitations)
      ? claim.limitations.map((item: any) => text(item)).filter(Boolean)
      : [],
    claim_applies_only_when_snapshot: text(claim.applies_only_when),
    note_scope: "governance",
    verdict: "abstain",
    note_text: formatReopenNote(at, reason),
    evidence_locator_checked: text(claim.source_locator),
    source_id: text(claim.primary_source_id) || (Array.isArray(claim.source_ids) ? text(claim.source_ids[0]) : ""),
    reviewer_discipline: "governance",
    reviewer_user_id: user.id,
    reviewer_qualification_ref: "",
    reviewer_qualification_verified: false,
    reviewer_credential_id: "",
    decision_committed: false,
    workflow_event_committed: false,
    stop_gate: false,
  });

  await base44.asServiceRole.entities.ReviewLog.create({
    record_type: "KnowledgeClaim",
    record_id: claim.claim_id,
    from_status: text(claim.status) || "draft",
    to_status: "in_review",
    actor_role: "system",
    decided_at: at,
    rationale: `Human review reopened; prior decisions preserved; ${reason}`,
  });

  try {
    const updated = await base44.asServiceRole.entities.KnowledgeClaim.update(claim.id, {
      status: "in_review",
      review_round_started_at: at,
      version: nextClaimVersion(claim, "new_review_round"),
      review_history: [
        ...(Array.isArray(claim.review_history) ? claim.review_history : []),
        historyLine(at, text(claim.status) || "draft", "in_review", text(user.full_name) || text(user.email), `reopened for review: ${reason}`),
      ],
    });

    // Commit the separate workflow note only after the claim is safely moved
    // out of patient-eligible status. The claim-level round timestamp remains
    // authoritative if this final note update partially fails.
    try {
      await base44.asServiceRole.entities.ReviewNote.update(note.id, { workflow_event_committed: true });
    } catch (error: any) {
      return Response.json({
        success: true,
        claim: updated,
        reopenNoteId: note.id,
        warning: "The claim is in review and its round boundary is saved, but the reopen-note commit flag could not be updated. Reload and inspect the audit history.",
        partialWrite: true,
      }, { status: 207 });
    }

    return Response.json({ success: true, claim: updated, reopenNoteId: note.id });
  } catch (error: any) {
    return responseError(
      "The reopen note and audit log were saved, but the claim status and review-round boundary were not updated. The prior claim status remains unchanged; inspect the record before retrying.",
      500,
      "CLAIM_STATUS_UPDATE_FAILED",
      { partialWrite: true, reopenNoteId: note.id, detail: text(error?.message) }
    );
  }
}


async function setPermittedInterpretations(base44: any, user: any, body: any) {
  const request = validateBilingualInterpretationRequest(user, body);
  if (!request.ok) return responseError(request.message, request.status, request.code);

  const claim = await base44.asServiceRole.entities.KnowledgeClaim.get(request.claimRecordId);
  const target = validateBilingualInterpretationClaim(claim, request.expectedVersion);
  if (!target.ok) return responseError(target.message, target.status, target.code);

  const { english, arabic, reason } = request;
  const { previousStatus } = target;
  const currentEnglish = text(claim.permitted_interpretation_en);
  const currentArabic = text(claim.permitted_interpretation_ar);
  if (currentEnglish === english && currentArabic === arabic) {
    return Response.json({ success: true, claim, unchanged: true, message: "No permitted-interpretation change was needed." });
  }

  const at = new Date().toISOString();
  const claimUpdate = {
    permitted_interpretation_en: english,
    permitted_interpretation_ar: arabic,
    status: "in_review",
    review_round_started_at: at,
    version: nextClaimVersion(claim, "new_review_round"),
    review_history: [
      ...(Array.isArray(claim.review_history) ? claim.review_history : []),
      historyLine(at, previousStatus, "in_review", text(user.full_name) || text(user.email), `updated bilingual permitted interpretation; new review round: ${reason}`),
    ],
  };

  // Compare-and-set the claim version and status in one database operation.
  // A second administrator working from the same snapshot will update zero rows.
  let writeResult: any;
  try {
    writeResult = await base44.asServiceRole.entities.KnowledgeClaim.updateMany(
      bilingualInterpretationWriteGuard(claim, request.expectedVersion),
      { $set: claimUpdate },
    );
  } catch (error: any) {
    return responseError(
      "The claim update could not be committed. Reload the claim and retry.",
      500,
      "PERMITTED_INTERPRETATION_UPDATE_FAILED",
      { detail: text(error?.message) },
    );
  }

  if (Number(writeResult?.updated) !== 1) {
    return responseError(
      "The claim changed after this review panel was loaded. Reload it before updating the bilingual interpretation.",
      409,
      "CLAIM_VERSION_STALE",
      { updated: Number(writeResult?.updated) || 0 },
    );
  }

  const updated = { ...claim, ...claimUpdate };
  let note: any = null;
  let auditWarnings: string[] = [];

  try {
    note = await base44.asServiceRole.entities.ReviewNote.create({
      claim_id: claim.claim_id,
      claim_record_id: claim.id,
      claim_version_at_note: Number(claim.version) || 1,
      claim_status_at_note: previousStatus,
      claim_snapshot_en: text(claim.claim_en),
      claim_snapshot_ar: text(claim.claim_ar),
      claim_permitted_interpretation_en_snapshot: currentEnglish,
      claim_permitted_interpretation_ar_snapshot: currentArabic,
      claim_limitations_snapshot: Array.isArray(claim.limitations)
        ? claim.limitations.map((item: any) => text(item)).filter(Boolean)
        : [],
      claim_applies_only_when_snapshot: text(claim.applies_only_when),
      proposed_permitted_interpretation_en: english,
      proposed_permitted_interpretation_ar: arabic,
      note_scope: "wording",
      verdict: "abstain",
      note_text: `PERMITTED INTERPRETATION UPDATE — new human review round required\n${reason}`,
      evidence_locator_checked: text(claim.source_locator),
      source_id: text(claim.primary_source_id) || (Array.isArray(claim.source_ids) ? text(claim.source_ids[0]) : ""),
      reviewer_discipline: "governance",
      reviewer_user_id: user.id,
      reviewer_qualification_ref: "",
      reviewer_qualification_verified: false,
      reviewer_credential_id: "",
      decision_committed: false,
      audit_log_committed: false,
      workflow_event_committed: false,
      stop_gate: false,
    });
  } catch (error: any) {
    auditWarnings.push(`ReviewNote was not saved: ${text(error?.message)}`);
  }

  try {
    await base44.asServiceRole.entities.ReviewLog.create({
      record_type: "KnowledgeClaim",
      record_id: claim.claim_id,
      from_status: previousStatus,
      to_status: "in_review",
      actor_role: "admin",
      decided_at: at,
      rationale: `Bilingual permitted interpretation updated by an administrator; a new qualified review round is required. ${reason}`,
    });
    if (note?.id) {
      await base44.asServiceRole.entities.ReviewNote.update(note.id, { workflow_event_committed: true });
    }
  } catch (error: any) {
    auditWarnings.push(`ReviewLog/workflow audit commit was incomplete: ${text(error?.message)}`);
  }

  if (auditWarnings.length) {
    return Response.json({
      success: true,
      claim: updated,
      workflowNoteId: note?.id || null,
      warning: "The claim was moved to a new review round, but its audit trail is incomplete. Inspect the review history and audit records before any further decision.",
      auditWarnings,
      partialWrite: true,
    }, { status: 207 });
  }

  return Response.json({
    success: true,
    claim: updated,
    workflowNoteId: note.id,
    newReviewRound: true,
    message: "The bilingual interpretation was saved as a new claim snapshot. Earlier reviewer decisions remain historical and cannot approve this version.",
  });
}

async function reconcileClaimStatus(base44: any, user: any, body: any) {
  const claimRecordId = text(body.claimRecordId);
  if (!claimRecordId) return responseError("Claim record id is required.", 422, "CLAIM_ID_REQUIRED");

  const claim = await base44.asServiceRole.entities.KnowledgeClaim.get(claimRecordId);
  if (!claim?.id) return responseError("Claim not found.", 404, "CLAIM_NOT_FOUND");

  if (!["draft", "in_review"].includes(text(claim.status))) {
    return Response.json({
      success: true,
      claim,
      nextStatus: text(claim.status),
      pendingRoles: [],
      alreadyFinal: true,
    });
  }

  let reviewClaim = claim;
  if (text(claim.status) === "draft") {
    const at = new Date().toISOString();
    try {
      reviewClaim = await base44.asServiceRole.entities.KnowledgeClaim.update(claim.id, {
        status: "in_review",
        reviewer_id: text(user.full_name) || text(user.email),
        review_date: at.slice(0, 10),
        version: nextClaimVersion(claim, "status_only"),
        review_history: [
          ...(Array.isArray(claim.review_history) ? claim.review_history : []),
          historyLine(at, "draft", "in_review", text(user.full_name) || text(user.email), "Reconciled committed human review decisions."),
        ],
      });
    } catch (error: any) {
      return responseError(
        "The review ledger exists, but the claim could not be moved into review. No patient-facing approval was applied.",
        500,
        "RECONCILE_REVIEW_STATUS_FAILED",
        { partialWrite: true, detail: text(error?.message) }
      );
    }
  }

  let notes: any[] = [];
  try {
    notes = asArray(await base44.asServiceRole.entities.ReviewNote.filter({ claim_id: reviewClaim.claim_id }));
  } catch (error: any) {
    return responseError(
      "The claim is in review, but its committed decision ledger could not be loaded.",
      500,
      "RECONCILE_LEDGER_READ_FAILED",
      { partialWrite: true, detail: text(error?.message) }
    );
  }

  let credentialRegistry: any[] = [];
  try {
    credentialRegistry = asArray(await base44.asServiceRole.entities.ReviewerCredential.list("-created_date", 500));
  } catch (error: any) {
    return responseError(
      "The current reviewer credential registry could not be loaded. The claim remains in review.",
      500,
      "REVIEWER_CREDENTIAL_REGISTRY_READ_FAILED",
      { partialWrite: true, detail: text(error?.message) }
    );
  }

  const finalStatus = verifiedFinalStatusFor(reviewClaim, notes, credentialRegistry);
  if (!finalStatus) {
    return Response.json({
      success: true,
      claim: reviewClaim,
      nextStatus: "in_review",
      pendingRoles: pendingVerifiedRoles(reviewClaim, notes, credentialRegistry),
    });
  }

  if (finalStatus === "approved" || finalStatus === "conditional") {
    const sourcesResult = await base44.asServiceRole.entities.KnowledgeSource.list();
    const blockers = approvalBlockers(
      reviewClaim,
      asArray(sourcesResult),
      requiredRoles(reviewClaim),
      notes,
      credentialRegistry
    );
    if (blockers.length) return responseError(
      "Final approval is blocked until the current evidence review and all approval prerequisites are committed.",
      422,
      "APPROVAL_PREREQUISITES_MISSING",
      { blockers }
    );
  }

  const roundStart = currentReviewRoundStartedAt(reviewClaim, notes) ||
    `initial:${text(reviewClaim.created_date) || text(reviewClaim.id)}`;
  const finalizationMarker = `REVIEW_ROUND_FINALIZED:${roundStart}:${finalStatus}`;
  try {
    const finalLogs = asArray(await base44.asServiceRole.entities.ReviewLog.filter({
      record_type: "KnowledgeClaim",
      record_id: reviewClaim.claim_id,
      to_status: finalStatus,
    }));
    const alreadyLogged = finalLogs.some((item) => text(item.rationale).includes(finalizationMarker));

    if (!alreadyLogged) {
      const at = new Date().toISOString();
      await base44.asServiceRole.entities.ReviewLog.create({
        record_type: "KnowledgeClaim",
        record_id: reviewClaim.claim_id,
        from_status: "in_review",
        to_status: finalStatus,
        actor_role: "system",
        decided_at: at,
        rationale: `${finalizationMarker}; all required disciplines have committed independently verified decisions.`,
      });
    }
  } catch (error: any) {
    return responseError(
      "All required verified decisions are present, but the final status audit log could not be written. The claim remains in review and is not patient-eligible.",
      500,
      "FINAL_STATUS_LOG_FAILED",
      { partialWrite: true, finalStatus, detail: text(error?.message) }
    );
  }

  if (text(reviewClaim.status) === finalStatus) {
    return Response.json({
      success: true,
      claim: reviewClaim,
      nextStatus: finalStatus,
      pendingRoles: [],
      alreadyFinalized: true,
    });
  }

  const at = new Date().toISOString();
  try {
    const updated = await base44.asServiceRole.entities.KnowledgeClaim.update(reviewClaim.id, {
      status: finalStatus,
      review_date: at.slice(0, 10),
      version: nextClaimVersion(reviewClaim, "status_only"),
      review_history: [
        ...(Array.isArray(reviewClaim.review_history) ? reviewClaim.review_history : []),
        historyLine(at, "in_review", finalStatus, "system", "All required disciplines completed independently verified decisions."),
      ],
    });
    return Response.json({
      success: true,
      claim: updated,
      nextStatus: finalStatus,
      pendingRoles: [],
    });
  } catch (error: any) {
    return responseError(
      "The final audit log was saved, but the claim status update failed. The claim remains in review; retry the reconciliation action.",
      500,
      "FINAL_STATUS_UPDATE_FAILED",
      { partialWrite: true, finalStatus, detail: text(error?.message) }
    );
  }
}

async function recordDecision(base44: any, user: any, body: any) {
  const claimRecordId = text(body.claimRecordId);
  const decisionKey = text(body.decisionKey);
  const discipline = text(body.discipline).toLowerCase();
  const credentialReference = text(body.credentialReference);
  const evidencePreparationId = text(body.evidencePreparationId);
  const rationale = text(body.rationale);
  const workflow = body.workflow === "single" ? "single" : body.workflow === "batch" ? "batch" : "";

  if (!claimRecordId || !DECISION_KEYS.includes(decisionKey) || !REVIEWER_DISCIPLINES.includes(discipline as any) || !credentialReference || rationale.length < 10 || !workflow) {
    return responseError("Claim, decision, discipline, verified credential reference, workflow, and reviewer note are required.", 422, "DECISION_FIELDS_INVALID");
  }

  const claim = await base44.asServiceRole.entities.KnowledgeClaim.get(claimRecordId);
  if (!claim?.id) return responseError("Claim not found.", 404, "CLAIM_NOT_FOUND");
  if (!["draft", "in_review"].includes(text(claim.status))) {
    return responseError(
      "This claim is already approved, conditional, or retired. Reopen it for a new review round before recording another decision.",
      409,
      "REOPEN_REQUIRED"
    );
  }

  const required = requiredRoles(claim);
  if (!required.includes(discipline)) {
    return responseError("This discipline is not required for the selected claim.", 403, "DISCIPLINE_NOT_REQUIRED");
  }

  const credentials = asArray(await base44.asServiceRole.entities.ReviewerCredential.filter({
    reviewer_user_id: user.id,
    discipline,
    credential_reference: credentialReference,
    verification_status: "verified",
  }));
  const credential = credentials.find((item) => credentialMatchesReviewer({
    credential: item,
    user,
    discipline,
    credentialReference,
  }));
  if (!credential) {
    return responseError(
      "No independently verified credential matches this signed-in account, discipline, and reference. A reviewer cannot verify their own credential.",
      403,
      "VERIFIED_CREDENTIAL_REQUIRED"
    );
  }

  const existingNotes = asArray(await base44.asServiceRole.entities.ReviewNote.filter({
    claim_id: claim.claim_id,
  }));
  if (reviewerHasOtherDisciplineDecision(claim, existingNotes, user.id, discipline)) {
    return responseError(
      "A different authenticated reviewer must cover each required discipline. This account has already submitted a decision under another discipline in the current round.",
      403,
      "MULTIDISCIPLINARY_REVIEWER_SEPARATION_REQUIRED"
    );
  }
  const credentialRegistry = asArray(await base44.asServiceRole.entities.ReviewerCredential.list("-created_date", 500));
  if (!pendingVerifiedRoles(claim, existingNotes, credentialRegistry).includes(discipline)) {
    return responseError(
      "This discipline already has a committed decision in the current review round. Reopen the claim before recording a replacement decision.",
      409,
      "DISCIPLINE_ALREADY_REVIEWED"
    );
  }

  // Resolve legacy exact-title references to one canonical internal source ID.
  // This is identity mapping only; verification and approval gates remain separate.
  const sourceRecords = asArray(await base44.asServiceRole.entities.KnowledgeSource.list("-created_date", 500));
  const resolvedPrimarySource = resolveClaimPrimaryKnowledgeSource(claim, sourceRecords);
  const resolvedPrimarySourceId = text(resolvedPrimarySource?.source_id);

  let evidencePreparation: any = null;
  let evidenceOutcome: "direct" | "partial" | "not_found" | null = null;
  if (evidencePreparationId) {
    evidencePreparation = await base44.asServiceRole.entities.EvidencePreparation.get(evidencePreparationId);
    if (!evidencePreparation?.id) return responseError(
      "The selected evidence preparation record was not found.",
      404,
      "EVIDENCE_PREPARATION_NOT_FOUND"
    );
    const check = evidencePreparationOutcome(evidencePreparation, claim, discipline, sourceRecords);
    if (check.blockers.length || !check.outcome) return responseError(
      "The selected preparation record does not match the current claim, source, locator, discipline, or quote snapshot.",
      422,
      "EVIDENCE_PREPARATION_MISMATCH",
      { blockers: check.blockers }
    );
    evidenceOutcome = check.outcome;
  }

  if ((decisionKey === "approve" || decisionKey === "conditional")) {
    if (!evidencePreparation || evidenceOutcome !== "direct") return responseError(
      "Approval requires a current, source-linked preparation record with direct evidence for the complete claim.",
      422,
      "DIRECT_EVIDENCE_REVIEW_REQUIRED"
    );
    const claimForGate = {
      ...claim,
      evidence_status: evidenceOutcome || claim.evidence_status,
      locator_verification_status: evidencePreparation?.locator_check === "locator_verified"
        ? "verified"
        : claim.locator_verification_status,
    };
    const blockers = approvalBlockers(claimForGate, sourceRecords, required);
    if (blockers.length) {
      return responseError(
        "Approval is blocked until the required evidence and scope checks are satisfied.",
        422,
        "APPROVAL_PREREQUISITES_MISSING",
        { blockers }
      );
    }
  }

  const at = new Date().toISOString();
  const marker = workflow === "single" ? "HUMAN REVIEW — decision: " : DECISION_MARKER;
  const verdictByDecision: Record<string, string> = {
    approve: "supported",
    conditional: "partially_supported",
    reject: "unsupported",
    needs_more_evidence: "needs_more_evidence",
  };
  const verdict: string = verdictByDecision[decisionKey] || "needs_more_evidence";

  const note = await base44.asServiceRole.entities.ReviewNote.create({
    claim_id: claim.claim_id,
    claim_record_id: claim.id,
    claim_version_at_note: Number(claim.version) || 1,
    claim_status_at_note: text(claim.status) || "draft",
    claim_snapshot_en: text(claim.claim_en),
    claim_snapshot_ar: text(claim.claim_ar),
    claim_permitted_interpretation_en_snapshot: text(claim.permitted_interpretation_en),
    claim_permitted_interpretation_ar_snapshot: text(claim.permitted_interpretation_ar),
    claim_limitations_snapshot: Array.isArray(claim.limitations)
      ? claim.limitations.map((item: any) => text(item)).filter(Boolean)
      : [],
    claim_applies_only_when_snapshot: text(claim.applies_only_when),
    note_scope: evidencePreparation ? "source" : "governance",
    evidence_preparation_id: text(evidencePreparation?.id),
    evidence_outcome: evidenceOutcome || undefined,
    evidence_preparation_snapshot: evidencePreparation ? {
      claim_wording: text(evidencePreparation.claim_wording),
      source_id: text(evidencePreparation.source_id),
      scope: text(evidencePreparation.scope),
      scope_detail: text(evidencePreparation.scope_detail),
      recorded_locator: text(evidencePreparation.recorded_locator),
      quote: text(evidencePreparation.quote),
      quote_second: text(evidencePreparation.quote_second),
      evidence_status: text(evidencePreparation.evidence_status),
      evidence_strength: text(evidencePreparation.evidence_strength),
      locator_check: text(evidencePreparation.locator_check),
      sufficient_for_complete_claim: evidencePreparation.sufficient_for_complete_claim === true,
      audited_at: text(evidencePreparation.audited_at),
    } : undefined,
    evidence_quote_snapshot: evidencePreparation ? text(claim.quoted_evidence) : undefined,
    evidence_outcome_committed: false,
    verdict,
    note_text: formatDecisionNote(marker, decisionKey, verdict, rationale),
    evidence_locator_checked: text(claim.source_locator),
    // Store the stable internal source ID in the review ledger.
    source_id: resolvedPrimarySourceId,
    reviewer_discipline: discipline,
    reviewer_user_id: user.id,
    reviewer_qualification_ref: credentialReference,
    reviewer_qualification_verified: true,
    reviewer_credential_id: credential.id,
    decision_committed: false,
    audit_log_committed: false,
    workflow_event_committed: false,
    stop_gate: false,
  });

  const previousStatus = text(claim.status) || "draft";
  try {
    await base44.asServiceRole.entities.ReviewLog.create({
      record_type: "KnowledgeClaim",
      record_id: claim.claim_id,
      from_status: previousStatus,
      to_status: "in_review",
      actor_role: discipline,
      decided_at: at,
      rationale: `${discipline} decision ${decisionKey} recorded for the human-review ledger; ${text(user.full_name) || text(user.email)}: ${rationale}`,
    });
  } catch (error: any) {
    return responseError(
      "The decision audit event could not be written. The review note remains uncommitted and cannot count toward approval.",
      500,
      "REVIEW_LOG_WRITE_FAILED",
      { partialWrite: true, reviewNoteId: note.id, detail: text(error?.message) }
    );
  }

  try {
    await base44.asServiceRole.entities.ReviewNote.update(note.id, {
      decision_committed: true,
      audit_log_committed: true,
      evidence_outcome_committed: Boolean(evidencePreparation && evidenceOutcome),
    });
  } catch (error: any) {
    return responseError(
      "The audit event was written, but the decision note could not be committed to the ledger. It will not count toward approval.",
      500,
      "DECISION_COMMIT_FAILED",
      { partialWrite: true, reviewNoteId: note.id, detail: text(error?.message) }
    );
  }

  if (evidencePreparation && evidenceOutcome) {
    try {
      await base44.asServiceRole.entities.KnowledgeClaim.update(claim.id, {
        evidence_status: evidenceOutcome,
        locator_verification_status: evidencePreparation.locator_check === "locator_verified"
          ? "verified"
          : claim.locator_verification_status,
      });
    } catch (error: any) {
      return responseError(
        "The credential-backed decision and evidence audit were committed, but the claim-level evidence fields could not be synchronized. The claim remains in review and is not retrievable.",
        500,
        "CLAIM_EVIDENCE_OUTCOME_UPDATE_FAILED",
        { partialWrite: true, reviewNoteId: note.id, detail: text(error?.message) }
      );
    }
  }

  const reconciled = await reconcileClaimStatus(base44, user, { claimRecordId: claim.id });
  if (!reconciled.ok) return reconciled;

  const result = await reconciled.json();
  return Response.json({
    ...result,
    decisionNoteId: note.id,
    decision: decisionKey,
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return responseError("Method not allowed.", 405, "METHOD_NOT_ALLOWED");

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user?.id) throw Object.assign(new Error("Authentication required"), { status: 401, code: "UNAUTHENTICATED" });
    const body = await req.json().catch(() => ({}));
    const action = text(body?.action);

    const adminOnlyActions = new Set([
      "verify_credential",
      "revoke_credential",
      "note",
      "reopen",
      "reconcile_claim_status",
      "set_permitted_interpretations",
    ]);
    if (adminOnlyActions.has(action) && user.role !== "admin") {
      return responseError("Administrator access is required for this action.", 403, "ADMIN_REQUIRED");
    }

    if (action === "my_credentials") return await getMyCredentials(base44, user);
    if (action === "reviewer_queue") return await getReviewerQueue(base44, user);
    if (action === "register_credential") return await registerCredential(base44, user, body);
    if (action === "verify_credential") return await verifyCredential(base44, user, body);
    if (action === "revoke_credential") return await revokeCredential(base44, user, body);
    if (action === "note") return await saveGenericNote(base44, user, body);
    if (action === "reopen") return await reopenClaim(base44, user, body);
    if (action === "set_permitted_interpretations") return await setPermittedInterpretations(base44, user, body);
    if (action === "decision") return await recordDecision(base44, user, body);
    if (action === "reconcile_claim_status") return await reconcileClaimStatus(base44, user, body);

    return responseError("Unknown review action.", 400, "UNKNOWN_ACTION");
  } catch (error: any) {
    const status = Number(error?.status) || 500;
    return responseError(
      text(error?.message) || "Review action failed.",
      status,
      text(error?.code) || "REVIEW_ACTION_FAILED"
    );
  }
});
