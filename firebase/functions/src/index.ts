import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { defineString } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import type { FirebaseTokenVerifier } from "../../../base44/shared/firebaseIdentityPolicy.ts";
import type { FirestoreAdminDatabase } from "../../core/firestoreAdminProblemSolverDataPort.ts";
import { createFirebaseProblemSolverHttpHandler } from "../../core/firebaseProblemSolverHttpHandler.ts";

// Do not guess this value. Set it to the same region as the Firestore database
// when configuring the Firebase project or local emulator environment.
const functionRegion = defineString("ZABELLA_FUNCTION_REGION");

const app = getApps()[0] ?? initializeApp();
const auth = getAuth(app);
const firestore = getFirestore(app);

const tokenVerifier: FirebaseTokenVerifier = {
  verifyIdToken: async (token, checkRevoked) =>
    auth.verifyIdToken(token, checkRevoked) as ReturnType<FirebaseTokenVerifier["verifyIdToken"]>,
};

const handleProblemSolver = createFirebaseProblemSolverHttpHandler({
  tokenVerifier,
  firestoreAdmin: firestore as unknown as FirestoreAdminDatabase,
});

/**
 * Firebase Functions v2 HTTPS boundary.
 *
 * The endpoint is publicly invokable at the platform layer because the
 * application authenticates with Firebase ID tokens. Every request is still
 * verified (including revocation) before any Firestore access. CORS remains
 * disabled until the real application origin is registered explicitly.
 */
export const problemSolverAgent = onRequest(
  {
    region: functionRegion.value(),
    invoker: "public",
    cors: false,
    timeoutSeconds: 30,
    memory: "512MiB",
    maxInstances: 3,
    concurrency: 10,
  },
  async (req, res) => {
    try {
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers)) {
        if (value === undefined) continue;
        headers.set(name, Array.isArray(value) ? value.join(", ") : String(value));
      }

      // Cloud Functions exposes the original bytes as rawBody. Prefer those
      // bytes so the core's 16 KiB check and JSON parser see the true payload.
      const rawBody = (req as typeof req & { rawBody?: Uint8Array }).rawBody;
      const bodyText = rawBody instanceof Uint8Array
        ? Buffer.from(rawBody).toString("utf8")
        : req.body === undefined
          ? ""
          : typeof req.body === "string"
            ? req.body
            : JSON.stringify(req.body);

      const webRequest = {
        method: req.method,
        headers,
        text: async () => bodyText,
      } as Request;

      const webResponse = await handleProblemSolver(webRequest);
      res.setHeader("Cache-Control", "no-store");
      webResponse.headers.forEach((value, name) => res.setHeader(name, value));
      res.status(webResponse.status).send(
        Buffer.from(await webResponse.arrayBuffer()),
      );
    } catch {
      // Keep unexpected platform/adapter errors generic; never disclose
      // Firestore paths, patient context, tokens, or internal exception text.
      res.setHeader("Cache-Control", "no-store");
      res.status(502).json({
        error: "The governed agent could not complete this request. No answer was released.",
      });
    }
  },
);
