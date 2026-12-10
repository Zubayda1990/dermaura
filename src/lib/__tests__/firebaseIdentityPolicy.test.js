import { describe, expect, it, vi } from "vitest";
import {
  authenticateFirebaseBearerRequest,
  hasClinicRole,
  hasRecentAuthentication,
  hasVerifiedEmail,
} from "../../../base44/shared/firebaseIdentityPolicy.ts";

const NOW = 1_800_000_000;
const claims = {
  uid: "firebase-uid",
  exp: NOW + 300,
  iat: NOW - 20,
  auth_time: NOW - 60,
  email: "user@example.test",
  email_verified: true,
  clinic_role: "patient",
};
const TEST_TOKEN = "firebase-test-token";
const request = (authorization = ["Bearer", TEST_TOKEN].join(" ")) => ({
  headers: { authorization },
});
const verifier = (value = claims) => ({
  verifyIdToken: vi.fn().mockResolvedValue(value),
});

describe("Firebase verified identity policy", () => {
  it("rejects missing and malformed authorization headers before token verification", async () => {
    const admin = verifier();
    await expect(authenticateFirebaseBearerRequest(request(null), admin, NOW))
      .resolves.toEqual({ ok: false, code: "UNAUTHENTICATED" });
    await expect(authenticateFirebaseBearerRequest(request("Basic abc"), admin, NOW))
      .resolves.toEqual({ ok: false, code: "UNAUTHENTICATED" });
    expect(admin.verifyIdToken).not.toHaveBeenCalled();
  });

  it("reads authorization from Headers-like objects", async () => {
    const admin = verifier();
    const get = vi.fn().mockReturnValue(["Bearer", TEST_TOKEN].join(" "));
    const result = await authenticateFirebaseBearerRequest({ headers: { get } }, admin, NOW);

    expect(get).toHaveBeenCalledWith("authorization");
    expect(result.ok).toBe(true);
    expect(admin.verifyIdToken).toHaveBeenCalledWith(TEST_TOKEN, true);
  });

  it("requires Firebase Admin revocation checking", async () => {
    const admin = verifier();
    const result = await authenticateFirebaseBearerRequest(request(), admin, NOW);
    expect(admin.verifyIdToken).toHaveBeenCalledWith(TEST_TOKEN, true);
    expect(result.ok).toBe(true);
  });

  it("uses only verified custom role claims and defaults unknown roles to patient", async () => {
    const admin = verifier({ ...claims, clinic_role: "superadmin" });
    const result = await authenticateFirebaseBearerRequest({
      ...request(),
      body: { clinic_role: "admin", uid: "forged-user" },
    }, admin, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.identity.uid).toBe("firebase-uid");
    expect(result.identity.role).toBe("patient");
    expect(hasClinicRole(result.identity, ["admin"])).toBe(false);
  });

  it("accepts reviewer disciplines only with the verified reviewer role", async () => {
    const reviewer = verifier({
      ...claims,
      clinic_role: "reviewer",
      reviewer_disciplines: ["Dermatology", " Cosmetic Science ", "dermatology", null],
    });
    const result = await authenticateFirebaseBearerRequest(request(), reviewer, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.identity.reviewerDisciplines).toEqual(["Dermatology", "Cosmetic Science"]);
    expect(hasClinicRole(result.identity, ["reviewer"])).toBe(true);
  });

  it("fails closed on expired, future-issued, incomplete, revoked, or invalid tokens", async () => {
    const scenarios = [
      verifier({ ...claims, exp: NOW }),
      verifier({ ...claims, iat: NOW + 120 }),
      verifier({ uid: "incomplete" }),
      { verifyIdToken: vi.fn().mockRejectedValue(new Error("revoked")) },
    ];
    for (const admin of scenarios) {
      await expect(authenticateFirebaseBearerRequest(request(), admin, NOW))
        .resolves.toEqual({ ok: false, code: "UNAUTHENTICATED" });
    }
  });

  it("exposes explicit email-verification and recent-authentication gates", async () => {
    const result = await authenticateFirebaseBearerRequest(request(), verifier(), NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(hasVerifiedEmail(result.identity)).toBe(true);
    expect(hasRecentAuthentication(result.identity, 120, NOW)).toBe(true);
    expect(hasRecentAuthentication(result.identity, 10, NOW)).toBe(false);
  });

  it("does not grant reviewer disciplines to a patient", async () => {
    const admin = verifier({
      ...claims,
      clinic_role: "patient",
      reviewer_disciplines: ["Dermatology"],
    });
    const result = await authenticateFirebaseBearerRequest(request(), admin, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.identity.reviewerDisciplines).toEqual([]);
  });
});
