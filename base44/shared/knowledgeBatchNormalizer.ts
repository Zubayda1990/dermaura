type AnyRecord = Record<string, any>;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function array(value: unknown): AnyRecord[] {
  return Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];
}

function unique(values: unknown[]): string[] {
  return [...new Set(values.map((value) => text(value)).filter(Boolean))];
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? unique(value) : [];
}

function batchIdOf(data: AnyRecord): string {
  return text(data?.patch_metadata?.patch_id) || text(data?.metadata?.knowledge_base_id) || "DSC-KB-UNKNOWN";
}

function sourceTypeForDocument(source: AnyRecord): string {
  const license = text(source?.copyright_license).toLowerCase();
  const author = text(source?.author).toLowerCase();
  if (license === "user_original") return "user_original";
  if (license === "unattributed" || author === "unattributed") return "unattributed_report";
  if (text(source?.language).toLowerCase() === "ko" || license === "proprietary_internal_only") {
    return "course_material";
  }
  return "scientific_reference";
}

function sourceTypeForResearch(research: AnyRecord): string {
  const design = text(research?.study_design).toLowerCase();
  if (design.includes("regulatory")) return "regulation";
  if (design.includes("guideline") || design.includes("consensus")) return "guideline";
  if (design.includes("meta_analysis") || design.includes("systematic_review")) return "systematic_review";
  if (design === "rct" || design.includes("randomized_controlled")) return "rct";
  if (design.includes("observational")) return "observational";
  if (design.includes("in_vitro") || design === "laboratory_research") return "in_vitro";
  return "scientific_reference";
}

function sourceRecord(source: AnyRecord, batchId: string, kind: "document" | "research"): AnyRecord | null {
  const sourceId = text(kind === "document" ? source?.source_doc_id : source?.research_id);
  const title = text(source?.title) || text(source?.topic) || text(source?.file_name);
  if (!sourceId || !title) return null;

  const authors = Array.isArray(source?.authors)
    ? source.authors.map(text).filter(Boolean)
    : text(source?.authors || source?.author) ? [text(source?.authors || source?.author)] : [];

  return {
    source_id: sourceId,
    source_type: kind === "document" ? sourceTypeForDocument(source) : sourceTypeForResearch(source),
    title,
    authors,
    publisher: text(source?.journal),
    publication_date: source?.publication_year != null
      ? String(source.publication_year)
      : source?.year != null ? String(source.year) : "",
    url: text(source?.official_url),
    doi: text(source?.doi),
    pmid: text(source?.pmid),
    isbn: text(source?.isbn),
    locator: "",
    verification_status: "requires_access",
    identity_verification_status: "requires_access",
    verification_scope: "Metadata intake only. The original source content and bibliographic identity must be checked by a human reviewer.",
    access_note: "Open the original file or publication, verify its identity and inspect the cited passage before preparing evidence.",
    source_file_name: text(source?.file_name),
    source_notes: [
      "Batch: " + batchId,
      "Import type: " + kind,
      text(source?.copyright_license) ? "Source classification: " + text(source.copyright_license) : "",
      text(source?.coi_flag) ? "Conflict-of-interest flag: " + text(source.coi_flag) : "",
      source?.page_count != null ? "Source page count: " + String(source.page_count) : "",
      text(source?.topic) ? "Source topic: " + text(source.topic) : "",
      "Imported metadata only; this record is not an evidence approval.",
    ].filter(Boolean).join(" "),
    extraction_notes: text(source?.qa_notes),
  };
}

function certaintyFor(classification: string): string {
  const value = classification.toLowerCase();
  if (value === "strongly_supported") return "high";
  if (value === "moderately_supported") return "moderate";
  if (value === "limited_evidence" || value === "conflicting_evidence") return "low";
  if (value === "preliminary_evidence" || value === "unable_to_verify" || value === "unsupported") return "very_low";
  return "low";
}

function claimRecord(record: AnyRecord, sourceKind: string, batchId: string): AnyRecord | null {
  const claimId = text(record?.claim_code) || text(record?.record_id);
  const sourceIds = unique([
    record?.source_doc_id,
    ...(Array.isArray(record?.source_doc_ids) ? record.source_doc_ids : []),
    record?.source_id,
  ]);
  const sourceId = sourceIds[0] || "";
  const claimEn = text(record?.verified_summary_en) || text(record?.summary_en) || text(record?.verified_statement_en);
  const claimAr = text(record?.verified_summary_ar) || text(record?.summary_ar) || text(record?.verified_statement_ar);
  if (!claimId || !sourceId || (!claimEn && !claimAr)) return null;

  const names = record?.names && typeof record.names === "object" ? record.names : {};
  const terms = record?.terms && typeof record.terms === "object" ? record.terms : {};
  const topic = text(record?.topic) || text(record?.inci_name) || text(names?.en) || claimId;
  const referralOnly = record?.requires_licensed_physician === true || record?.is_invasive === true;
  const classification = text(record?.ebm_classification);
  const limitation = text(record?.conflict_or_limitation);
  const researchIds = stringList(record?.research_ids);
  const aliases = unique([
    names?.en, names?.ar, names?.ko,
    terms?.en, terms?.ar, terms?.ko,
    record?.inci_name,
  ]);
  const reviewerRoles = ["dermatologist", "cosmetic_scientist"];

  return {
    claim_id: claimId,
    canonical_name_en: text(names?.en) || text(record?.inci_name) || topic,
    canonical_name_ar: text(names?.ar) || topic,
    aliases,
    category: sourceKind === "diagnostic"
      ? "skin_scalp_hair_assessment"
      : sourceKind === "botanical" || sourceKind === "active"
        ? "cosmetic_ingredients"
        : sourceKind === "lifestyle"
          ? "skin_lifestyle_education"
          : "skin_anatomy_physiology",
    scope: sourceKind === "active" || sourceKind === "botanical" ? "efficacy" : "mechanism",
    scope_detail: referralOnly ? "referral_only" : "cosmetic_education_candidate",
    claim_en: claimEn || claimAr,
    claim_ar: claimAr || claimEn,
    permitted_interpretation: "Educational context only. Do not diagnose, prescribe, claim disease treatment, or extend beyond the stated population, method, formulation, and limitations.",
    banned_interpretations: [
      "Do not use this record as a diagnosis or medical screening result.",
      "Do not prescribe medicines, doses, or invasive procedures.",
      "Do not generalize preliminary or laboratory findings to proven human clinical efficacy.",
    ],
    source_ids: unique([...sourceIds, ...researchIds]),
    primary_source_id: sourceId,
    source_locator: text(record?.page_or_slide_ref),
    evidence_tier: "L6",
    certainty: certaintyFor(classification),
    certainty_qualifier: classification,
    limitations: unique([limitation, text(record?.reliability_bucket), text(record?.conflict_or_limitation)]),
    known_disagreements: limitation ? [limitation] : [],
    inci: text(record?.inci_name) ? [text(record.inci_name)] : [],
    contraindications: stringList(record?.contraindications),
    allergy_considerations: stringList(record?.allergy_considerations),
    referral_criteria: referralOnly ? ["Requires licensed clinician assessment; not eligible for routine cosmetic recommendation."] : [],
    reviewer_role_required: reviewerRoles[0],
    reviewer_roles_required: reviewerRoles,
    requires_primary_verification: true,
    extraction_notes: [
      "Imported as a draft candidate from " + batchId + ".",
      "Source record: " + sourceId,
      "Original locator: " + text(record?.page_or_slide_ref),
      researchIds.length ? "Research references: " + researchIds.join(", ") : "",
      "Direct quotation, printed locator verification, and qualified reviewer decisions were not supplied by this import.",
    ].filter(Boolean).join(" "),
    notes: limitation,
  };
}

function flattenBaseClaims(data: AnyRecord, batchId: string): AnyRecord[] {
  const results: AnyRecord[] = [];
  for (const record of array(data?.skin_anatomy_and_physiology)) {
    const item = claimRecord(record, "anatomy", batchId);
    if (item) results.push(item);
  }

  const actives = array(data?.cosmetic_ingredients_and_mfds?.verified_active_monographs);
  for (const record of actives) {
    const item = claimRecord(record, "active", batchId);
    if (item) results.push(item);
  }

  for (const record of array(data?.lifestyle_and_emerging_aesthetics)) {
    const item = claimRecord(record, "lifestyle", batchId);
    if (item) results.push(item);
  }
  return results;
}

function safetyRecord(record: AnyRecord, batchId: string): AnyRecord | null {
  const id = text(record?.safety_id);
  if (!id) return null;
  const researchIds = stringList(record?.research_ids);
  const sourceDocs = unique([
    record?.source_doc_id,
    ...(Array.isArray(record?.source_doc_ids) ? record.source_doc_ids : []),
  ]);
  return {
    safety_id: id,
    batch_id: batchId,
    target: text(record?.target) || text(record?.condition),
    risk_category: text(record?.risk_category) || text(record?.severity_level),
    severity_level: text(record?.severity_level) || "caution",
    action_ar: text(record?.action_ar),
    action_en: text(record?.action_en),
    source_doc_ids: sourceDocs,
    research_ids: researchIds,
    review_status: "pending_source_and_scientific_review",
    imported_from_batch: batchId,
    patient_release_enabled: false,
  };
}

function quarantineRecord(record: AnyRecord, batchId: string): AnyRecord | null {
  const id = text(record?.claim_code);
  if (!id) return null;
  return {
    quarantine_id: id,
    batch_id: batchId,
    source_doc_id: text(record?.source_doc_id),
    source_locator: text(record?.page_or_slide_ref),
    original_claim: text(record?.original_claim),
    scientific_refutation_en: text(record?.scientific_refutation_en),
    scientific_refutation_ar: text(record?.scientific_refutation_ar),
    ebm_classification: text(record?.ebm_classification),
    research_ids: stringList(record?.research_ids),
    is_rag_eligible: false,
    quarantine_status: "quarantined",
    patient_release_enabled: false,
  };
}

function referenceTable(tableId: string, table: AnyRecord, batchId: string): AnyRecord | null {
  if (!table || typeof table !== "object") return null;
  const sourceId = text(table?.source_doc_id);
  const entries = array(table?.ingredients);
  if (!sourceId || !entries.length) return null;
  return {
    table_id: tableId,
    batch_id: batchId,
    source_doc_id: sourceId,
    source_locator: text(table?.page_or_slide_ref),
    regulatory_authority: text(table?.regulatory_authority),
    regulatory_currency_warning: text(table?.regulatory_currency_warning),
    entries_json: JSON.stringify(entries),
    review_status: "pending_current_regulatory_review",
    patient_release_enabled: false,
  };
}

export function normalizeKnowledgeBatchFiles(files: Array<{ file_name: string; content: string }>) {
  if (!Array.isArray(files) || files.length < 1 || files.length > 3) {
    throw new Error("Upload between one and three knowledge JSON files.");
  }

  const sources = new Map<string, AnyRecord>();
  const claims = new Map<string, AnyRecord>();
  const safety = new Map<string, AnyRecord>();
  const quarantined = new Map<string, AnyRecord>();
  const tables = new Map<string, AnyRecord>();
  const batchIds: string[] = [];
  const warnings: string[] = [];

  for (const file of files) {
    const name = text(file?.file_name);
    const content = text(file?.content);
    if (!name.toLowerCase().endsWith(".json") || !content) {
      throw new Error("Each upload must be a non-empty JSON file.");
    }
    if (content.length > 4_000_000) throw new Error("A knowledge JSON file exceeds the 4 MB limit.");
    let data: AnyRecord;
    try {
      data = JSON.parse(content);
    } catch {
      throw new Error("Invalid JSON in " + name + ".");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("The knowledge file must contain a JSON object: " + name);
    }

    const batchId = batchIdOf(data);
    batchIds.push(batchId);
    const documentRecords = array(data?.source_documents);
    for (const item of documentRecords) {
      const record = sourceRecord(item, batchId, "document");
      if (record && !sources.has(record.source_id)) sources.set(record.source_id, record);
    }

    for (const item of array(data?.scientific_research)) {
      const record = sourceRecord(item, batchId, "research");
      if (record && !sources.has(record.source_id)) sources.set(record.source_id, record);
    }

    const batchClaims = batchId.includes("BOTANICALS")
      ? array(data?.botanical_extracts_verified).map((item) => claimRecord(item, "botanical", batchId))
      : batchId.includes("DIAGNOSTICS")
        ? array(data?.diagnostic_devices_verified).map((item) => claimRecord(item, "diagnostic", batchId))
        : flattenBaseClaims(data, batchId);

    for (const item of batchClaims) {
      if (!item) continue;
      if (!claims.has(item.claim_id)) claims.set(item.claim_id, item);
    }

    for (const item of array(data?.safety_and_red_flags)) {
      const record = safetyRecord(item, batchId);
      if (record && !safety.has(record.safety_id)) safety.set(record.safety_id, record);
    }

    for (const item of array(data?.quarantined_and_myth_debunk)) {
      const record = quarantineRecord(item, batchId);
      if (record && !quarantined.has(record.quarantine_id)) quarantined.set(record.quarantine_id, record);
    }

    const registry = data?.cosmetic_ingredients_and_mfds;
    for (const key of ["whitening_functional_notified_table", "anti_wrinkle_functional_notified_table", "uv_filters_notified_table"]) {
      const record = referenceTable(batchId + ":" + key, registry?.[key], batchId);
      if (record && !tables.has(record.table_id)) tables.set(record.table_id, record);
    }

    if (batchId.includes("DIAGNOSTICS")) {
      const duplicates = stringList(data?.patch_metadata?.excluded_duplicates);
      if (duplicates.length) warnings.push("Excluded duplicate source file(s): " + duplicates.map((item) => text(item)).filter(Boolean).join(", "));
    }
  }

  return {
    batch_ids: unique(batchIds),
    sources: [...sources.values()],
    claims: [...claims.values()],
    safety_controls: [...safety.values()],
    quarantined: [...quarantined.values()],
    reference_tables: [...tables.values()],
    warnings: unique(warnings),
    governance: {
      claim_status_default: "draft",
      source_verification_default: "requires_access",
      quoted_evidence_added: false,
      locator_verification_added: false,
      reviewer_decisions_added: false,
      quarantined_records_retrievable: false,
      patient_facing_release: false,
    },
  };
}
