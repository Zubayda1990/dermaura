import { base44 } from "@/api/base44Client";
import { functionBody } from "@/lib/functionResponse";

/**
 * Generic review notes are written through the backend so ReviewNote can remain
 * append-only and direct client creates can be disabled. These notes are never
 * considered qualified decisions.
 */
export async function saveReviewNote(note) {
  const raw = await base44.functions.invoke("record-review-action", {
    action: "note",
    note,
  });
  const body = functionBody(raw);
  if (body?.success !== true) {
    throw Object.assign(
      new Error(body?.error || "The review note could not be saved."),
      { code: body?.code || "REVIEW_NOTE_SAVE_FAILED" }
    );
  }
  return body.note || body;
}
