import type { FirestoreProblemSolverDataPort, FirestoreDocument } from "./firestoreProblemSolverDependencies.ts";
import type { FirebaseProblemSolverTrace } from "./firebaseProblemSolverService.ts";

export interface FirestoreAdminQuerySnapshot {
  docs: Array<{ id: string; data(): unknown }>;
}
export interface FirestoreAdminQuery {
  orderBy(field: string, direction: "asc" | "desc"): FirestoreAdminQuery;
  limit(limit: number): FirestoreAdminQuery;
  get(): Promise<FirestoreAdminQuerySnapshot>;
}
export interface FirestoreAdminDocumentReference {
  collection(name: string): FirestoreAdminCollectionReference;
  create(data: Record<string, unknown>): Promise<unknown>;
}
export interface FirestoreAdminCollectionReference extends FirestoreAdminQuery {
  doc(id: string): FirestoreAdminDocumentReference;
}
export interface FirestoreAdminDatabase {
  collection(name: string): FirestoreAdminCollectionReference;
}

function safeUid(value: string): string {
  const uid = typeof value === "string" ? value.trim() : "";
  if (!uid || uid.includes("/") || uid === "." || uid === "..") {
    throw new TypeError("A valid Firebase UID path segment is required.");
  }
  return uid;
}
function safeLimit(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 500) {
    throw new RangeError("Firestore repository limit must be an integer from 1 to 500.");
  }
  return value;
}
function mapSnapshot(snapshot: FirestoreAdminQuerySnapshot): FirestoreDocument[] {
  return snapshot.docs.map((document) => {
    const raw = document.data();
    const data = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    return { ...data, id: document.id };
  });
}
async function listOrdered(
  collection: FirestoreAdminCollectionReference,
  orderField: string,
  limit: number,
): Promise<FirestoreDocument[]> {
  const snapshot = await collection.orderBy(orderField, "desc").limit(safeLimit(limit)).get();
  return mapSnapshot(snapshot);
}
function userCollection(
  db: FirestoreAdminDatabase,
  uid: string,
  collectionName: string,
): FirestoreAdminCollectionReference {
  return db.collection("users").doc(safeUid(uid)).collection(collectionName);
}

/** Create a data port from an initialized, trusted Firebase Admin Firestore instance. */
export function createFirestoreAdminProblemSolverDataPort(
  db: FirestoreAdminDatabase,
): FirestoreProblemSolverDataPort {
  if (!db || typeof db.collection !== "function") {
    throw new TypeError("An initialized Firestore Admin database is required.");
  }
  return {
    async readLatestSkinProfile(verifiedUid) {
      const profiles = await listOrdered(
        userCollection(db, verifiedUid, "skinProfiles"),
        "created_date",
        1,
      );
      return profiles[0] || null;
    },
    listSkinFactorLogs(verifiedUid, limit) {
      return listOrdered(userCollection(db, verifiedUid, "skinFactorLogs"), "logged_date", limit);
    },
    listSymptomLogs(verifiedUid, limit) {
      return listOrdered(userCollection(db, verifiedUid, "symptomLogs"), "logged_date", limit);
    },
    listKnowledgeClaims(limit) {
      return listOrdered(db.collection("knowledgeClaims"), "created_date", limit);
    },
    listKnowledgeSources(limit) {
      return listOrdered(db.collection("knowledgeSources"), "created_date", limit);
    },
    listReviewNotes(limit) {
      return listOrdered(db.collection("reviewNotes"), "created_date", limit);
    },
    listReviewerCredentials(limit) {
      return listOrdered(db.collection("reviewerCredentials"), "created_date", limit);
    },
    async createProblemSolverTrace(trace: FirebaseProblemSolverTrace) {
      const id = typeof trace?.trace_id === "string" ? trace.trace_id.trim() : "";
      if (!id || id.includes("/") || id === "." || id === "..") {
        throw new TypeError("A valid trace ID is required for the audit document.");
      }
      // DocumentReference.create() fails when the ID already exists.
      // This adapter exposes no set, merge, update, or delete path.
      await db.collection("problemSolverTraces").doc(id).create({ ...trace });
    },
  };
}
