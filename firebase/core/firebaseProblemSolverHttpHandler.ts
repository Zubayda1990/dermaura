import {
  authenticateFirebaseBearerRequest,
  type FirebaseTokenVerifier,
} from "../../base44/shared/firebaseIdentityPolicy.ts";
import {
  createFirestoreProblemSolverDependencies,
} from "./firestoreProblemSolverDependencies.ts";
import {
  createFirestoreAdminProblemSolverDataPort,
  type FirestoreAdminDatabase,
} from "./firestoreAdminProblemSolverDataPort.ts";
import { runFirebaseProblemSolverTurn } from "./firebaseProblemSolverService.ts";

const MAX_REQUEST_BYTES = 16 * 1024;

export interface FirebaseProblemSolverHttpOptions {
  tokenVerifier: FirebaseTokenVerifier;
  firestoreAdmin: FirestoreAdminDatabase;
  nowSeconds?: () => number;
  nowMs?: () => number;
  createTraceId?: () => string;
}

/**
 * Create an HTTP handler for the deterministic Firebase Problem Solver.
 *
 * The caller supplies initialized Firebase Admin Auth and Firestore objects
 * from a trusted server runtime. This module has no frontend SDK or secret
 * initialization. The handler verifies token revocation before reading the
 * body and derives the only patient UID from the verified token.
 */
export function createFirebaseProblemSolverHttpHandler(
  options: FirebaseProblemSolverHttpOptions,
): (request: Request) => Promise<Response> {
  if (!options?.tokenVerifier || !options?.firestoreAdmin) {
    throw new TypeError("Firebase Admin Auth and Firestore are required.");
  }

  const dataPort = createFirestoreAdminProblemSolverDataPort(options.firestoreAdmin);
  const dependencies = {
    ...createFirestoreProblemSolverDependencies(dataPort),
    ...(options.nowMs ? { nowMs: options.nowMs } : {}),
    ...(options.createTraceId ? { createTraceId: options.createTraceId } : {}),
  };

  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
      return Response.json({ error: "Request body is too large." }, { status: 413 });
    }

    const authentication = await authenticateFirebaseBearerRequest(
      request,
      options.tokenVerifier,
      options.nowSeconds ? options.nowSeconds() : Math.floor(Date.now() / 1000),
    );
    if (!authentication.ok) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    let parsed: unknown;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) {
        return Response.json({ error: "Request body is too large." }, { status: 413 });
      }
      parsed = raw ? JSON.parse(raw) : {};
    } catch {
      return Response.json({ error: "A valid JSON request body is required." }, { status: 400 });
    }

    const body = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : {};

    try {
      const result = await runFirebaseProblemSolverTurn(
        { question: body.question, language: body.language },
        authentication.identity,
        dependencies,
      );
      return Response.json(result.body, { status: result.httpStatus });
    } catch {
      return Response.json(
        { error: "The governed agent could not complete this request. No answer was released." },
        { status: 502 },
      );
    }
  };
}
