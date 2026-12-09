# Knowledge Base Integration (Public Metadata Only)

This directory contains **public-safe inventory manifests and integration notes** for the DermAura knowledge system.

## Content boundary

The repository is public. Original lecture files, proprietary course material, extracted slide text, verbatim passages, detailed lesson summaries, patient information, and private Drive exports must remain in access-controlled storage (currently the approved Google Drive workspace). They must not be committed here.

The manifests in this directory contain only high-level inventory metadata, record counts, version identifiers, and governance boundaries. They are not a copy of the source knowledge base.

## Knowledge packages

- `manifests/dsc-kb-v1.0.0.manifest.json` — metadata-only inventory for the initial multilingual knowledge package.
- `manifests/dsc-kb-patch-v1.1.0-botanicals.manifest.json` — metadata-only inventory for the botanical cosmetics patch.
- `manifests/dsc-kb-patch-v1.2.0-diagnostics.manifest.json` — metadata-only inventory for the skin, scalp, hair and biophysical diagnostic-methods patch.
- `manifests/dsc-kb-patch-v1.3.0-matrix-part1.manifest.json` — metadata-only inventory for the first 16 audited rows of the 141-row clinic condition matrix.

## Required ingestion and release controls

1. Keep each original source document in its approved, access-controlled storage location.
2. Preserve source identity, edition/version, and page/slide locators in the private ingestion system.
3. Treat extraction quality flags, OCR uncertainty, and missing locators as review blockers; never infer or invent page numbers, quotations, concentrations, study details, or regulatory requirements.
4. Keep extracted content separate from scientific claims and reviewer decisions.
5. A manifest, a source record, or a field such as `is_rag_eligible` is **not by itself an approval to serve information to users**.
6. Patient-facing retrieval must continue to enforce the application's current source-verification, printed-locator, evidence, safety, multidisciplinary-review, and audit gates.
7. Quarantined or unverified records must remain excluded from patient-facing retrieval.
8. The clinic remains educational and non-diagnostic; it must not diagnose skin disease or prescribe prescription medicines or dosages.

## Current status

The three source JSON batches have been imported into private Base44 review records: 69 source records, 31 draft claim candidates, 10 pending safety controls, 14 quarantined records, and 3 regulatory reference tables. All new source identities remain `requires_access`; claim candidates remain `draft`; evidence quotes and printed locators have not been verified; reviewer decisions were not created.

The patient-facing agent retrieves knowledge through the existing governed `KnowledgeClaim` / `KnowledgeSource` path. It serves only claims that pass the current source identity, direct evidence, verified locator, credentialed multidisciplinary review, and audit gates. The newly imported draft records are therefore in the same governed knowledge store but are not yet releasable patient answers. Quarantined records and pending safety/regulatory records remain excluded from patient-facing retrieval.

Only metadata manifests are committed to this public repository. Original proprietary lecture files and raw JSON payloads remain outside GitHub in access-controlled storage.

## Adding future knowledge batches

The three current manifests describe the inventory only. They do not mean the extracted facts have been imported into Base44 or made available to the patient-facing agent. The next step is a private, admin-only ingestion into governed draft records, followed by source and evidence verification and the existing qualified human-review workflow.

Add a new metadata-only manifest after the source batch has been inventoried and reviewed for public disclosure. Keep proprietary source payloads and detailed extracted content out of this public repository.


## Condition matrix patch V1.3.0 — Part 1

The first 16 audited rows have been imported into a separate, admin-only Base44 `ConditionMatrixRecord` table linked to `SRC-BI-MATRIX5`. The source declares 141 total rows, but rows AI-DERM-017 through AI-DERM-141 (125 rows) were not accessible in this upload and remain pending direct upload. The 16 imported rows preserve triage, approved-cosmetic-actives candidates, physician-only treatments, pregnancy/lactation notes, Fitzpatrick guidance, conflicts, quarantined legacy fields, and duplicate/merge metadata.

The source's RAG flag is stored separately from runtime eligibility. All 16 rows have runtime RAG disabled and patient release disabled. This new table is not yet connected to patient-facing retrieval; connecting it requires a reviewed mapping and safety tests. The original spreadsheet and detailed JSON row payload are not committed to the public repository.


## Formulation, cosmetic safety and Korean Hanbang patch V1.4.0

A metadata-only inventory was added for patch `DSC-KB-PATCH-V1.4.0-FORMULATION-SAFETY-HANBANG`, covering 19 processed files and 22 source-document entries. The inventory tracks formulation science, MFDS/QC standards, Korean skin-type ingredient guides, Hanbang and aroma materials, a lifestyle addendum, and three quarantined claims.

The raw JSON and Korean lecture PDFs are not committed. The source file declares 10 structured items as RAG-eligible, but this is not runtime approval: runtime eligibility remains 0 and patient release remains disabled. Private Base44 ingestion, source identity verification, and evidence-locator verification are pending. MFDS limits and OCR-corrected regulatory values require current official-source verification before any regulatory reuse. Hanbang content retains traditional/preliminary framing, and aroma content retains sensitization cautions.
