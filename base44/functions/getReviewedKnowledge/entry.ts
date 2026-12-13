import { createClientFromRequest } from "npm:@base44/sdk";

/**
 * Legacy KnowledgeEntry records do not carry a formal current-round,
 * credentialed reviewer-decision ledger linked to a KnowledgeClaim.
 * A status string, matching source title, and page locator are not enough to
 * authorize patient release. Until that linkage exists, this endpoint fails
 * closed and returns no patient-facing knowledge.
 *
 * Approved KnowledgeClaim retrieval remains centralized in getGovernedKnowledge.
 */
export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    let user: any = null;

    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    if (!user?.id) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }

    return Response.json({
      entries: [],
      decision: "INSUFFICIENT_REVIEWED_EVIDENCE",
      governance: {
        legacy_knowledge_entry_patient_release_enabled: false,
        legacy_knowledge_entries_require_current_credentialed_claim_link: true,
        source_identity_or_page_locator_alone_authorizes_release: false,
        governed_knowledge_endpoint: "getGovernedKnowledge",
        reason: "Legacy KnowledgeEntry records are withheld because they are not linked to a current approved KnowledgeClaim and credentialed review-decision ledger.",
      },
    });
  } catch {
    // Do not expose SDK or backend exception details to patient-facing callers.
    return Response.json(
      { error: "Reviewed knowledge lookup failed." },
      { status: 500 }
    );
  }
}
