# Firestore Admin data adapter

**Status:** adapter source and fake-Firestore contract tests only. It has not been given a live Firebase Admin instance or connected to a project.

## Implemented query mapping

- Latest profile: users/{uid}/skinProfiles, ordered by created_date descending, limit 1.
- Factor logs: users/{uid}/skinFactorLogs, ordered by logged_date descending, current service limit 100.
- Symptom logs: users/{uid}/symptomLogs, ordered by logged_date descending, current service limit 100.
- Knowledge: top-level knowledgeClaims, knowledgeSources, reviewNotes, and reviewerCredentials, each ordered by created_date descending and capped at 500.
- Audit: problemSolverTraces/{trace_id}, written using the Firestore DocumentReference.create() method only. Duplicate IDs fail; no update or delete method is exposed.

The Firestore document ID is returned as the canonical id so references such as ReviewNote.claim_record_id and reviewer_credential_id remain consistent when migration preserves Base44 document IDs.

## Security boundary

- Patient paths are constructed from the UID supplied by the verified Firebase identity; path separators and invalid document segments are rejected.
- Knowledge and reviewer collections are server-only. Client Firestore rules remain deny-all.
- Firebase Admin bypasses Firestore rules; the future HTTPS entrypoint must verify the ID token with revocation checking before passing any UID to this adapter.
- Reviewer notes and credentials are used only inside the server-side eligibility calculation. They are never returned to the patient or passed to the model.
- The audit method is create-only. The decision core treats a failed create as an audit failure and withholds ANSWER.

## Not yet connected

The Firebase Functions entrypoint still needs to initialize Firebase Admin in the server runtime and pass its Firestore instance here. No Firebase SDK dependency, service account, project ID, deployment, or production data was added or used in this change.
