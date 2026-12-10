import { describe, expect, it, vi } from "vitest";
import { createFirebaseProblemSolverHttpHandler } from "../../../firebase/core/firebaseProblemSolverHttpHandler.ts";

function fakeFirestore(seed = {}, onCreate = vi.fn(async () => undefined)) {
  const queryPaths = [];
  const created = new Map();

  class Query {
    constructor(path) { this.path = path; this.max = null; }
    orderBy() { return this; }
    limit(max) { this.max = max; return this; }
    async get() {
      queryPaths.push(this.path);
      const rows = (seed[this.path] || []).slice(0, this.max ?? undefined);
      return {
        docs: rows.map((row, index) => ({
          id: row.__id || String(index + 1),
          data: () => {
            const { __id, ...data } = row;
            return data;
          },
        })),
      };
    }
  }
  class DocumentReference {
    constructor(path) { this.path = path; }
    collection(name) { return new Collection(this.path + "/" + name); }
    async create(data) {
      if (created.has(this.path)) throw new Error("already exists");
      await onCreate(this.path, data);
      created.set(this.path, data);
    }
  }
  class Collection extends Query {
    doc(id) { return new DocumentReference(this.path + "/" + id); }
  }
  return {
    db: { collection: (name) => new Collection(name) },
    queryPaths,
    created,
  };
}

const verifiedToken = {
  uid: "firebase-verified-uid",
  exp: 2000,
  iat: 950,
  auth_time: 900,
  email: "patient@example.test",
  email_verified: true,
  clinic_role: "patient",
};

function makeHandler(db, verifier = vi.fn(async () => verifiedToken)) {
  return {
    verifier,
    handler: createFirebaseProblemSolverHttpHandler({
      tokenVerifier: { verifyIdToken: verifier },
      firestoreAdmin: db.db,
      nowSeconds: () => 1000,
      nowMs: () => 10_000,
      createTraceId: () => "TRACE-HTTP-001",
    }),
  };
}

function post(body, headers = {}) {
  return new Request("https://clinic.example.test/agent", {
    method: "POST",
    headers: { authorization: "Bearer firebase-token", "content-type": "application/json", ...headers },
    body,
  });
}

describe("Firebase Problem Solver HTTPS handler", () => {
  it("rejects non-POST methods before token verification", async () => {
    const db = fakeFirestore();
    const { handler, verifier } = makeHandler(db);
    const response = await handler(new Request("https://clinic.example.test/agent", { method: "GET" }));
    expect(response.status).toBe(405);
    expect(verifier).not.toHaveBeenCalled();
  });

  it("rejects missing credentials before any Firestore access", async () => {
    const db = fakeFirestore();
    const { handler } = makeHandler(db);
    const response = await handler(new Request("https://clinic.example.test/agent", {
      method: "POST",
      body: JSON.stringify({ question: "Explain skin barrier basics." }),
    }));
    expect(response.status).toBe(401);
    expect(db.queryPaths).toEqual([]);
  });

  it("requires Firebase Admin revocation checking and rejects a revoked token", async () => {
    const db = fakeFirestore();
    const verifier = vi.fn(async () => { throw new Error("revoked"); });
    const { handler } = makeHandler(db, verifier);
    const response = await handler(post(JSON.stringify({ question: "Explain skin barrier basics." })));
    expect(response.status).toBe(401);
    expect(verifier).toHaveBeenCalledWith("firebase-token", true);
    expect(db.queryPaths).toEqual([]);
  });

  it("rejects malformed JSON after authentication without querying Firestore", async () => {
    const db = fakeFirestore();
    const { handler } = makeHandler(db);
    const response = await handler(post("{invalid-json"));
    expect(response.status).toBe(400);
    expect(db.queryPaths).toEqual([]);
  });

  it("rejects oversized bodies before authentication", async () => {
    const db = fakeFirestore();
    const verifier = vi.fn(async () => verifiedToken);
    const { handler } = makeHandler(db, verifier);
    const largeBody = "x".repeat(17 * 1024);
    const response = await handler(post(largeBody, { "content-length": String(largeBody.length) }));
    expect(response.status).toBe(413);
    expect(verifier).not.toHaveBeenCalled();
    expect(db.queryPaths).toEqual([]);
  });

  it("derives the patient data path from verified token UID, not a client-supplied UID", async () => {
    const db = fakeFirestore({
      "users/firebase-verified-uid/skinProfiles": [
        { __id: "verified-profile", created_date: "2026-12-01", skin_type: "dry" },
      ],
      "users/attacker-selected-uid/skinProfiles": [
        { __id: "attacker-profile", created_date: "2026-12-02", skin_type: "oily" },
      ],
    });
    const { handler } = makeHandler(db);
    const response = await handler(post(JSON.stringify({
      uid: "attacker-selected-uid",
      userId: "attacker-selected-uid",
      question: "Can you review my skin and my routine?",
      language: "en",
    })));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.decision).toBe("INSUFFICIENT_EVIDENCE");
    expect(db.queryPaths).toContain("users/firebase-verified-uid/skinProfiles");
    expect(db.queryPaths).not.toContain("users/attacker-selected-uid/skinProfiles");
    expect(db.created.has("problemSolverTraces/TRACE-HTTP-001")).toBe(true);
    expect(JSON.stringify(body)).not.toContain("attacker-selected-uid");
  });

  it("returns only the deterministic decision result and does not return private profile fields", async () => {
    const db = fakeFirestore({
      "users/firebase-verified-uid/skinProfiles": [
        { __id: "profile-1", created_date: "2026-12-01", allergies: ["private-allergy"] },
      ],
    });
    const { handler } = makeHandler(db);
    const response = await handler(post(JSON.stringify({
      question: "Can you review my skin and my routine?",
    })));
    const body = await response.json();
    expect(body).toHaveProperty("decision");
    expect(body).not.toHaveProperty("patient_context");
    expect(JSON.stringify(body)).not.toContain("private-allergy");
  });

  it("rejects a missing or oversized question through the deterministic service", async () => {
    const db = fakeFirestore();
    const { handler } = makeHandler(db);
    const missing = await handler(post(JSON.stringify({ language: "en" })));
    expect(missing.status).toBe(400);
    const tooLong = await handler(post(JSON.stringify({ question: "x".repeat(2501) })));
    expect(tooLong.status).toBe(400);
  });
});
