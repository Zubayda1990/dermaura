import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const isEligibleStatus = (status) => status === 'approved' || status === 'conditional';
const hasTraceableEntry = (entry) => Boolean(
  String(entry?.knowledge_id || '').trim() &&
  (String(entry?.source_title_en || '').trim() || String(entry?.source_title_ar || '').trim()) &&
  String(entry?.source_page || '').trim()
);
const isVerifiedSource = (source) => {
  if (!source || source.verification_status !== 'verified') return false;
  const identityStatus = String(source.identity_verification_status || '').trim();
  return !identityStatus || identityStatus === 'internally_verified';
};

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!user?.id) {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    const [entryResult, sourceResult] = await Promise.all([
      base44.asServiceRole.entities.KnowledgeEntry.list('-created_date', 500),
      base44.asServiceRole.entities.KnowledgeSource.list('-created_date', 500),
    ]);
    const entries = Array.isArray(entryResult) ? entryResult : (entryResult?.items || []);
    const sources = Array.isArray(sourceResult) ? sourceResult : (sourceResult?.items || []);
    const sourceByTitle = new Map(
      sources
        .filter((source) => String(source?.title || '').trim())
        .map((source) => [String(source.title).trim().toLowerCase(), source])
    );

    const safeEntries = entries
      .filter((entry) => {
        if (!isEligibleStatus(String(entry?.review_status || '').trim().toLowerCase())) return false;
        if (!hasTraceableEntry(entry)) return false;
        const title = String(entry?.source_title_en || entry?.source_title_ar || '').trim().toLowerCase();
        const source = sourceByTitle.get(title);
        return isVerifiedSource(source);
      })
      .map((entry) => ({
        id: entry.id,
        knowledge_id: entry.knowledge_id,
        category_en: entry.category_en,
        category_ar: entry.category_ar,
        topic_en: entry.topic_en,
        topic_ar: entry.topic_ar,
        scientific_information_en: entry.scientific_information_en,
        scientific_information_ar: entry.scientific_information_ar,
        practical_application_en: entry.practical_application_en,
        practical_application_ar: entry.practical_application_ar,
        safety_warnings_en: entry.safety_warnings_en,
        safety_warnings_ar: entry.safety_warnings_ar,
        source_title_en: entry.source_title_en,
        source_title_ar: entry.source_title_ar,
        source_page: entry.source_page,
        evidence_type: entry.evidence_type,
        review_status: entry.review_status,
        notes: entry.notes,
      }));

    return Response.json({ entries: safeEntries });
  } catch (error) {
    return Response.json(
      { error: error?.message || 'Reviewed knowledge lookup failed' },
      { status: 500 }
    );
  }
}
