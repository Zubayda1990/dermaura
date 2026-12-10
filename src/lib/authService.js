import { base44 } from "@/api/base44Client";

/**
 * Stable client authentication contract for the gradual backend migration.
 * This adapter keeps the application on Base44 until Firebase Auth and the
 * server-side role/session contract have been migrated and verified.
 */
export function createBase44AuthAdapter(base44Auth) {
  if (!base44Auth || typeof base44Auth !== "object") {
    throw new TypeError("A Base44 auth client is required.");
  }

  const invoke = (methodName) => (...args) => {
    const method = base44Auth[methodName];
    if (typeof method !== "function") {
      throw new Error(`The active authentication provider does not implement ${methodName}().`);
    }
    return method.apply(base44Auth, args);
  };

  return Object.freeze({
    provider: "base44",
    me: invoke("me"),
    isAuthenticated: invoke("isAuthenticated"),
    loginViaEmailPassword: invoke("loginViaEmailPassword"),
    loginWithProvider: invoke("loginWithProvider"),
    register: invoke("register"),
    verifyOtp: invoke("verifyOtp"),
    setToken: invoke("setToken"),
    resendOtp: invoke("resendOtp"),
    resetPasswordRequest: invoke("resetPasswordRequest"),
    resetPassword: invoke("resetPassword"),
    logout: invoke("logout"),
    redirectToLogin: invoke("redirectToLogin"),
  });
}

export const authService = createBase44AuthAdapter(base44.auth);
