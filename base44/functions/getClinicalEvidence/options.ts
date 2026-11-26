function uniqueLabels(values: unknown[]): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];

  for (const value of values || []) {
    if (typeof value !== "string") continue;
    const label = value.trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);
    labels.push(label);
  }

  return labels;
}

/**
 * Legacy ClinicalEntry records have no scientific review status, source id,
 * verified locator, or evidence provenance. Only their short labels may be
 * used to populate assessment selectors. Their recommendation fields must
 * never be returned to the patient-facing application.
 */
export function buildClinicalMetadataOptions(entries: any[]) {
  const rows = Array.isArray(entries) ? entries : [];

  return {
    concerns: uniqueLabels(rows.map((entry) => entry?.skin_concern)),
    climates: uniqueLabels(rows.map((entry) => entry?.climate_type)),
    symptoms: uniqueLabels(rows.map((entry) => entry?.symptoms)),
  };
}
