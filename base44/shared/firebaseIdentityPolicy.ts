/**
 * Framework-independent Firebase identity policy.
 * The injected verifier MUST be Firebase Admin Auth verifyIdToken(token, true).
 * Roles are derived only from the cryptographically verified custom claims.
 */
export type ClinicRole = "patient" | "reviewer" | "admin";
export interface DecodedFirebaseToken {
  uid: string;
  exp: number;
  iat: number;
  auth_time: number;
  email?: string;
  email_verified?: boolean;
  clinic_role?: unknown;
  reviewer_disciplines?: unknown;
}
export interface FirebaseTokenVerifier {
  verifyIdToken(token: string, checkRevoked?: boolean): Promise<DecodedFirebaseToken>;
}
export interface FirebaseRequestLike {
  headers?: Record<string, unknown> | { get(name: string): string | null } | null;
}
export interface VerifiedClinicIdentity {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  role: ClinicRole;
  reviewerDisciplines: readonly string[];
  issuedAt: number;
  authTime: number;
  tokenExpiresAt: number;
}
export type AuthenticationResult =
  | { ok: true; identity: VerifiedClinicIdentity }
  | { ok: false; code: "UNAUTHENTICATED" };

const ROLES = new Set<ClinicRole>(["patient", "reviewer", "admin"]);
const isTimestamp = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

function readAuthorizationHeader(request: FirebaseRequestLike): string | null {
  const headers = request?.headers;
  if (!headers) return null;
  const getHeader = (headers as { get?: unknown }).get;
  if (typeof getHeader === "function") {
    return (getHeader as (name: string) => string | null).call(headers, "authorization");
  }
  const record = headers as Record<string, unknown>;
  const key = Object.keys(record).find((name) => name.toLowerCase() === "authorization");
  const value = key ? record[key] : null;
  return typeof value === "string" ? value : null;
}

function parseBearer(value: string | null): string | null {
  const match = value ? /^Bearer\s+([^\s]+)$/i.exec(value.trim()) : null;
  return match?.[1] || null;
}

function roleFromVerifiedClaim(value: unknown): ClinicRole {
  return typeof value === "string" && ROLES.has(value as ClinicRole)
    ? value as ClinicRole
    : "patient";
}

function disciplinesFromVerifiedClaims(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return Object.freeze([]);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const valueItem of value) {
    if (typeof valueItem !== "string") continue;
    const item = valueItem.trim();
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return Object.freeze(result);
}

/**
 * Verify a Firebase ID token with revocation checking and build the clinic
 * identity only from the verified token payload. No request-body or
 * client-writable Firestore fields are read for identity or role.
 */
export async function authenticateFirebaseBearerRequest(
  request: FirebaseRequestLike,
  verifier: FirebaseTokenVerifier,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<AuthenticationResult> {
  const token = parseBearer(readAuthorizationHeader(request));
  if (!token || typeof verifier?.verifyIdToken !== "function") {
    return { ok: false, code: "UNAUTHENTICATED" };
  }

  try {
    const decoded = await verifier.verifyIdToken(token, true);
    if (
      !decoded ||
      typeof decoded.uid !== "string" ||
      !decoded.uid.trim() ||
      !isTimestamp(decoded.exp) ||
      !isTimestamp(decoded.iat) ||
      !isTimestamp(decoded.auth_time) ||
      decoded.exp <= nowSeconds ||
      decoded.iat > nowSeconds + 60 ||
      decoded.auth_time > nowSeconds + 60
    ) {
      return { ok: false, code: "UNAUTHENTICATED" };
    }

    const role = roleFromVerifiedClaim(decoded.clinic_role);
    return {
      ok: true,
      identity: Object.freeze({
        uid: decoded.uid,
        email: typeof decoded.email === "string" ? decoded.email : null,
        emailVerified: decoded.email_verified === true,
        role,
        reviewerDisciplines: role === "reviewer"
          ? disciplinesFromVerifiedClaims(decoded.reviewer_disciplines)
          : Object.freeze([]),
        issuedAt: decoded.iat,
        authTime: decoded.auth_time,
        tokenExpiresAt: decoded.exp,
      }),
    };
  } catch {
    // Revoked, invalid, or expired tokens all fail closed without leaking details.
    return { ok: false, code: "UNAUTHENTICATED" };
  }
}

export function hasClinicRole(
  identity: VerifiedClinicIdentity,
  allowedRoles: readonly ClinicRole[],
): boolean {
  return Boolean(identity?.uid) && allowedRoles.includes(identity.role);
}

export function hasVerifiedEmail(identity: VerifiedClinicIdentity): boolean {
  return Boolean(identity?.uid) && identity.emailVerified;
}

export function hasRecentAuthentication(
  identity: VerifiedClinicIdentity,
  maxAgeSeconds: number,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!identity?.uid || !Number.isFinite(maxAgeSeconds) || maxAgeSeconds < 0) return false;
  const age = nowSeconds - identity.authTime;
  return age >= 0 && age <= maxAgeSeconds;
}
