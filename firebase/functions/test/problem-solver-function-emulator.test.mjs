import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.GCLOUD_PROJECT || "demo-zabella";
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const functionsHost = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
const region = process.env.ZABELLA_FUNCTION_REGION || "us-central1";
const suffix = String(process.pid);
const email = `agent-emulator-${suffix}@example.test`;
const password = `EmulatorOnly-${suffix}-Passphrase`;
const spoofedUid = `spoofed-user-${suffix}`;
const spoofedProfilePath = `users/${spoofedUid}/skinProfiles/sentinel`;

process.env.FIREBASE_AUTH_EMULATOR_HOST ||= authHost;
process.env.FIRESTORE_EMULATOR_HOST ||= firestoreHost;

const app = initializeApp({ projectId }, `zabella-agent-http-test-${suffix}`);
const auth = getAuth(app);
const db = getFirestore(app);
const endpoint = `http://${functionsHost}/${projectId}/${region}/problemSolverAgent`;

let userUid = "";
let idToken = "";
const traceIds = [];

async function postAgent(body, token = idToken) {
  return fetch(endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function readJson(response) {
  const raw = await response.text();
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    assert.fail(`The emulator endpoint returned non-JSON content: ${raw.slice(0, 300)}`);
  }
}

async function assertCommittedTrace(traceId, expectedDecision) {
  assert.equal(typeof traceId, "string");
  assert.ok(traceId.length > 8);
  traceIds.push(traceId);

  const snapshot = await db.doc(`problemSolverTraces/${traceId}`).get();
  assert.equal(snapshot.exists, true);
  const trace = snapshot.data();
  assert.equal(trace?.decision, expectedDecision);
  assert.equal(trace?.audit_commit_status, "committed");
  assert.equal(typeof trace?.reason_code, "string");
  return trace;
}

before(async () => {
  const response = await fetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    },
  );

  const body = await readJson(response);
  assert.equal(response.status, 200, `Auth emulator sign-up failed: ${JSON.stringify(body)}`);
  assert.equal(typeof body.localId, "string");
  assert.equal(typeof body.idToken, "string");
  userUid = body.localId;
  idToken = body.idToken;
});

after(async () => {
  await Promise.all([
    ...traceIds.map((traceId) =>
      db.doc(`problemSolverTraces/${traceId}`).delete().catch(() => undefined)
    ),
    db.doc(spoofedProfilePath).delete().catch(() => undefined),
    userUid ? auth.deleteUser(userUid).catch(() => undefined) : Promise.resolve(),
  ]);
  await deleteApp(app);
});

test("the Functions endpoint rejects an invalid Firebase ID token", async () => {
  const response = await postAgent(
    { question: "ما المعلومات المتاحة؟", language: "ar" },
    "not-a-real-firebase-id-token",
  );
  assert.equal(response.status, 401);
});

test("a verified Auth Emulator token reaches the real Functions HTTP handler and commits the audit", async () => {
  const question = "ما المعلومات التي توفرها العيادة عن العناية بالبشرة؟";
  const response = await postAgent({
    question,
    language: "ar",
    uid: spoofedUid,
    userId: spoofedUid,
    role: "admin",
  });

  assert.equal(response.status, 200);
  const body = await readJson(response);
  assert.equal(body.decision, "INSUFFICIENT_EVIDENCE");
  assert.equal(body.outcome, "INSUFFICIENT_EVIDENCE");
  assert.equal(body.audit_committed, true);
  assert.deepEqual(body.evidence, []);
  assert.equal(body.uid, undefined);
  assert.equal(body.userId, undefined);
  assert.equal(body.role, undefined);

  const trace = await assertCommittedTrace(body.trace_id, "INSUFFICIENT_EVIDENCE");
  const traceText = JSON.stringify(trace);
  assert.equal(traceText.includes(question), false);
  assert.equal(traceText.includes(userUid), false);
  assert.equal(traceText.includes(email), false);
});

test("patient context is read from the token UID, never from a client-supplied UID", async () => {
  await db.doc(spoofedProfilePath).set({
    created_date: "2026-05-01T00:00:00.000Z",
    marker: "SPOOFED_PROFILE_MUST_NOT_BE_READ",
  });

  const response = await postAgent({
    question: "أريد مراجعة بشرتي",
    language: "ar",
    uid: spoofedUid,
    userId: spoofedUid,
  });

  assert.equal(response.status, 200);
  const body = await readJson(response);
  assert.equal(body.decision, "CLARIFY");
  assert.equal(body.reason_code, "PATIENT_CONTEXT_UNAVAILABLE");
  assert.equal(body.context_summary?.context_available, false);
  assert.equal(body.audit_committed, true);
  assert.equal(JSON.stringify(body).includes("SPOOFED_PROFILE_MUST_NOT_BE_READ"), false);
  assert.equal(JSON.stringify(body).includes(spoofedUid), false);

  const trace = await assertCommittedTrace(body.trace_id, "CLARIFY");
  assert.equal(JSON.stringify(trace).includes(spoofedUid), false);
});

test("the Functions endpoint rejects the user's token after Auth Emulator revocation", async () => {
  // The Auth Emulator records revocation timestamps at second precision.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await auth.revokeRefreshTokens(userUid);

  const response = await postAgent({
    question: "ما المعلومات المتاحة؟",
    language: "ar",
  });
  assert.equal(response.status, 401);
});
