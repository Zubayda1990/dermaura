import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createFirestoreAdminProblemSolverDataPort } from "../lib/firebase/core/firestoreAdminProblemSolverDataPort.js";

const projectId = process.env.GCLOUD_PROJECT || "demo-zabella";
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const suffix = String(process.pid);
const ownerUid = `emulator-owner-${suffix}`;
const otherUid = `emulator-other-${suffix}`;
const app = initializeApp({ projectId }, `zabella-emulator-test-${suffix}`);
const db = getFirestore(app);
const dataPort = createFirestoreAdminProblemSolverDataPort(db);

before(async () => {
  await Promise.all([
    db.doc(`users/${ownerUid}/skinProfiles/old-profile`).set({
      created_date: "2026-01-01T00:00:00.000Z",
      marker: "older synthetic profile",
    }),
    db.doc(`users/${ownerUid}/skinProfiles/new-profile`).set({
      created_date: "2026-02-01T00:00:00.000Z",
      marker: "latest synthetic profile",
    }),
    db.doc(`users/${otherUid}/skinProfiles/other-profile`).set({
      created_date: "2026-03-01T00:00:00.000Z",
      marker: "must not be visible to owner",
    }),
    db.doc(`users/${ownerUid}/skinFactorLogs/factor-1`).set({
      logged_date: "2026-02-02",
      factor: "synthetic factor",
    }),
    db.doc(`users/${otherUid}/skinFactorLogs/factor-2`).set({
      logged_date: "2026-02-03",
      factor: "other user's factor",
    }),
    db.doc(`users/${ownerUid}/symptomLogs/symptom-1`).set({
      logged_date: "2026-02-04",
      severity: 1,
    }),
  ]);
});

after(async () => {
  const paths = [
    `users/${ownerUid}/skinProfiles/old-profile`,
    `users/${ownerUid}/skinProfiles/new-profile`,
    `users/${otherUid}/skinProfiles/other-profile`,
    `users/${ownerUid}/skinFactorLogs/factor-1`,
    `users/${otherUid}/skinFactorLogs/factor-2`,
    `users/${ownerUid}/symptomLogs/symptom-1`,
    `problemSolverTraces/trace-${suffix}`,
  ];
  await Promise.all(paths.map((path) => db.doc(path).delete().catch(() => undefined)));
  await deleteApp(app);
});

test("Admin repository reads only the verified user's subcollections", async () => {
  const profile = await dataPort.readLatestSkinProfile(ownerUid);
  assert.equal(profile?.marker, "latest synthetic profile");

  const factors = await dataPort.listSkinFactorLogs(ownerUid, 10);
  assert.equal(factors.length, 1);
  assert.equal(factors[0].factor, "synthetic factor");

  const symptoms = await dataPort.listSymptomLogs(ownerUid, 10);
  assert.equal(symptoms.length, 1);
  assert.equal(symptoms[0].severity, 1);
});

test("trace writes are create-only and reject duplicate IDs", async () => {
  const trace = {
    trace_id: `trace-${suffix}`,
    policy_version: "emulator-test",
    decision: "CLARIFY",
    reason_code: "EMULATOR_TEST_ONLY",
    retrieval_decision: "NOT_RUN",
    tool_trace_json: "[]",
    evidence_record_ids_json: "[]",
    duration_ms: 0,
    audit_commit_status: "committed",
  };

  await dataPort.createProblemSolverTrace(trace);
  const stored = await db.doc(`problemSolverTraces/${trace.trace_id}`).get();
  assert.equal(stored.data()?.reason_code, "EMULATOR_TEST_ONLY");
  await assert.rejects(() => dataPort.createProblemSolverTrace(trace));
});

test("Firestore client rules deny unauthenticated REST reads", async () => {
  const url = new URL(
    `http://${emulatorHost}/v1/projects/${projectId}/databases/(default)/documents/users/${ownerUid}/skinProfiles/new-profile`,
  );
  const response = await fetch(url);
  assert.equal(response.status, 403);
});
