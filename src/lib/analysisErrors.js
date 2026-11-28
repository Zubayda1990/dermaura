/**
 * Classifies an error from the AI analysis pipeline into a stable `kind`
 * so the UI can show an honest, specific message instead of a generic
 * "limit reached" for every failure.
 *
 * Kinds: "limit" | "network" | "timeout" | "schema" | "invalid_response" | "insufficient_evidence" | "referral_only" | "unknown"
 */
export function classifyAnalysisError(err) {
  if (err?.kind) return err.kind;
  const msg = String(err?.message || err || "").toLowerCase();

  // Integration credit / quota limits
  if (/limit|quota|credit|exceeded|429|rate limit|too many|insufficient/.test(msg)) {
    return "limit";
  }
  // Timeouts (checked before generic network)
  if (/timeout|timed out|etimedout|deadline/.test(msg)) {
    return "timeout";
  }
  // Network / connectivity
  if (/network|failed to fetch|fetch failed|offline|no internet|connection|econn|dns/.test(msg)) {
    return "network";
  }
  // Schema / validation mismatches
  if (/schema|validation|invalid|parse|json|property|required|format|did not match/.test(msg)) {
    return "schema";
  }
  // Empty / unusable AI response
  if (/empty response|no response|null response|missing|uninterpretable/.test(msg)) {
    return "invalid_response";
  }
  return "unknown";
}