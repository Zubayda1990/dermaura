// Session-scoped handoff for the public guest flow.
//
// A visitor who is not signed in can still run the whole assessment, but the
// profile saved for them is owned by "anonymous" and can never be read back
// (row-level security only returns a visitor their own records). So the result
// the assessment just produced — analysis, clinical matches, climate, routine —
// is kept in this browser tab and read by the results/routine screens when no
// stored profile is available. Signed-in visitors are unaffected: their saved
// profile wins and this copy is ignored.
//
// No database records, ownership or access rules are involved or changed.

const KEY = "guestAssessmentResult";

export function saveGuestResult(result) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(result));
  } catch {}
}

export function loadGuestResult() {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}