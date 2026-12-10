import { describe, expect, it } from "vitest";
import { createFirestoreAdminProblemSolverDataPort } from "../../../firebase/core/firestoreAdminProblemSolverDataPort.ts";

function makeFirestore(seed = {}) {
  const queries = [];
  const created = new Map();

  class FakeQuery {
    constructor(path) { this.path = path; this.order = null; this.max = null; }
    orderBy(field, direction) { this.order = { field, direction }; return this; }
    limit(value) { this.max = value; return this; }
    async get() {
      queries.push({ path: this.path, order: this.order, limit: this.max });
      const docs = (seed[this.path] || []).slice(0, this.max ?? undefined).map((item, index) => ({
        id: item.__id || String(index + 1),
        data: () => {
          const { __id, ...data } = item;
          return data;
        },
      }));
      return { docs };
    }
  }
  class FakeDocumentReference {
    constructor(path) { this.path = path; }
    collection(name) { return new FakeCollection(this.path + "/" + name); }
    async create(data) {
      if (created.has(this.path)) throw new Error("already exists");
      created.set(this.path, data);
      return { writeTime: "server-time" };
    }
  }
  class FakeCollection extends FakeQuery {
    doc(id) { return new FakeDocumentReference(this.path + "/" + id); }
  }
  const db = { collection(name) { return new FakeCollection(name); } };
  return { db, queries, created };
}

describe("Firestore Admin Problem Solver data port", () => {
  it("reads the newest profile from the verified UID subcollection", async () => {
    const fake = makeFirestore({
      "users/verified-uid/skinProfiles": [
        { __id: "profile-new", skin_type: "dry" },
        { __id: "profile-old", skin_type: "oily" },
      ],
    });
    const port = createFirestoreAdminProblemSolverDataPort(fake.db);
    const profile = await port.readLatestSkinProfile("verified-uid");
    expect(profile).toMatchObject({ id: "profile-new", skin_type: "dry" });
    expect(fake.queries).toEqual([{
      path: "users/verified-uid/skinProfiles",
      order: { field: "created_date", direction: "desc" },
      limit: 1,
    }]);
  });

  it("keeps factor and symptom reads inside that UID's subcollections", async () => {
    const fake = makeFirestore();
    const port = createFirestoreAdminProblemSolverDataPort(fake.db);
    await port.listSkinFactorLogs("patient-uid", 100);
    await port.listSymptomLogs("patient-uid", 100);
    expect(fake.queries.map((query) => query.path)).toEqual([
      "users/patient-uid/skinFactorLogs",
      "users/patient-uid/symptomLogs",
    ]);
    expect(fake.queries.every((query) =>
      query.order.direction === "desc" && query.limit === 100
    )).toBe(true);
  });

  it("rejects invalid UID segments and unsafe query limits", async () => {
    const port = createFirestoreAdminProblemSolverDataPort(makeFirestore().db);
    await expect(port.readLatestSkinProfile("patient/other"))
      .rejects.toThrow("valid Firebase UID path segment");
    await expect(port.listSkinFactorLogs("patient", 501))
      .rejects.toThrow("integer from 1 to 500");
  });

  it("reads only server-side evidence and reviewer collections", async () => {
    const fake = makeFirestore();
    const port = createFirestoreAdminProblemSolverDataPort(fake.db);
    await Promise.all([
      port.listKnowledgeClaims(500),
      port.listKnowledgeSources(500),
      port.listReviewNotes(500),
      port.listReviewerCredentials(500),
    ]);
    expect(fake.queries.map((query) => query.path).sort()).toEqual([
      "knowledgeClaims",
      "knowledgeSources",
      "reviewNotes",
      "reviewerCredentials",
    ]);
    expect(fake.queries.every((query) =>
      query.order.field === "created_date" && query.order.direction === "desc"
    )).toBe(true);
  });

  it("uses create-only append-only audit writes and trace ID as document ID", async () => {
    const fake = makeFirestore();
    const port = createFirestoreAdminProblemSolverDataPort(fake.db);
    const trace = {
      trace_id: "TRACE-APPEND-001",
      policy_version: "policy",
      decision: "CLARIFY",
      reason_code: "PATIENT_CONTEXT_UNAVAILABLE",
      retrieval_decision: "NOT_RUN",
      tool_trace_json: "[]",
      evidence_record_ids_json: "[]",
      duration_ms: 1,
      audit_commit_status: "committed",
    };
    await port.createProblemSolverTrace(trace);
    expect(fake.created.get("problemSolverTraces/TRACE-APPEND-001")).toEqual(trace);
    await expect(port.createProblemSolverTrace(trace)).rejects.toThrow("already exists");
  });

  it("rejects invalid audit document IDs", async () => {
    const port = createFirestoreAdminProblemSolverDataPort(makeFirestore().db);
    await expect(port.createProblemSolverTrace({ trace_id: "bad/trace" }))
      .rejects.toThrow("valid trace ID");
  });

  it("requires an initialized Firestore Admin database object", () => {
    expect(() => createFirestoreAdminProblemSolverDataPort(null))
      .toThrow("initialized Firestore Admin database");
  });
});
