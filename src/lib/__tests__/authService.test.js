import { describe, expect, it, vi } from "vitest";
import { createBase44AuthAdapter } from "../authService";

describe("Base44 auth adapter contract", () => {
  it("delegates calls and preserves the provider method context", async () => {
    const auth = {
      token: "test-token",
      me: vi.fn(function () { return Promise.resolve({ id: this.token }); }),
      loginViaEmailPassword: vi.fn(async (email, password) => ({ email, password })),
      logout: vi.fn((returnTo) => returnTo),
    };
    const service = createBase44AuthAdapter(auth);

    await expect(service.me()).resolves.toEqual({ id: "test-token" });
    await expect(service.loginViaEmailPassword("user@example.test", "passphrase"))
      .resolves.toEqual({ email: "user@example.test", password: "passphrase" });
    expect(service.logout("/login")).toBe("/login");
    expect(auth.me).toHaveBeenCalledTimes(1);
    expect(auth.loginViaEmailPassword).toHaveBeenCalledWith("user@example.test", "passphrase");
    expect(auth.logout).toHaveBeenCalledWith("/login");
    expect(service.provider).toBe("base44");
  });

  it("fails explicitly when a provider method is not implemented", () => {
    const service = createBase44AuthAdapter({});
    expect(() => service.me()).toThrow("does not implement me()");
  });

  it("does not silently fall back when an auth client is missing", () => {
    expect(() => createBase44AuthAdapter(null)).toThrow("A Base44 auth client is required");
  });
});
