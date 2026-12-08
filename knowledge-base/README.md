# Knowledge Base Integration (Public Metadata Only)

This directory contains **public-safe inventory manifests and integration notes** for the DermAura knowledge system.

## Content boundary

The repository is public. Original lecture files, proprietary course material, extracted slide text, verbatim passages, detailed lesson summaries, patient information, and private Drive exports must remain in access-controlled storage (currently the approved Google Drive workspace). They must not be committed here.

The manifests in this directory contain only high-level inventory metadata, record counts, version identifiers, and governance boundaries. They are not a copy of the source knowledge base.

## Knowledge packages

- `manifests/dsc-kb-v1.0.0.manifest.json` — metadata-only inventory for the initial multilingual knowledge package.
- `manifests/dsc-kb-patch-v1.1.0-botanicals.manifest.json` — metadata-only inventory for the botanical cosmetics patch.
- `manifests/dsc-kb-patch-v1.2.0-diagnostics.manifest.json` — metadata-only inventory for the skin, scalp, hair and biophysical diagnostic-methods patch.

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

These manifests document inventory only. They do not trigger Google Drive ingestion, create or approve clinical claims, change reviewer decisions, activate RAG records, or deploy application changes.

## Adding future knowledge batches

The three current manifests describe the inventory only. They do not mean the extracted facts have been imported into Base44 or made available to the patient-facing agent. The next step is a private, admin-only ingestion into governed draft records, followed by source and evidence verification and the existing qualified human-review workflow.

Add a new metadata-only manifest after the source batch has been inventoried and reviewed for public disclosure. Keep proprietary source payloads and detailed extracted content out of this public repository.
