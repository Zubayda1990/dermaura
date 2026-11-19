import { beforeEach, describe, expect, it, vi } from "vitest";

const { invokeFunction, invokeLLM } = vi.hoisted(() => ({
  invokeFunction: vi.fn(),
  invokeLLM: vi.fn(),
}));

vi.mock("@/api/base44Client", () => ({
  base44: {
    functions: { invoke: invokeFunction },
    integrations: { Core: { InvokeLLM: invokeLLM } },
  },
}));

import { generateAnalysis } from "@/lib/generateAnalysis";

describe("generateAnalysis evidence gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invokeFunction.mockResolvedValue({ entries: [] });
  });

  it("stops before the LLM when no reviewed clinical records match", async () => {
    await expect(generateAnalysis({
      profileData: {
        concerns: ["Dryness"],
        skin_type: "dry",
        allergies: [],
        medications: "",
      },
      imageUrl: null,
    })).rejects.toMatchObject({ kind: "insufficient_evidence" });

    expect(invokeFunction).toHaveBeenCalledTimes(1);
    expect(invokeFunction).toHaveBeenCalledWith("getClinicalEvidence", {
      concerns: ["Dryness"],
      climate: undefined,
    });
    expect(invokeLLM).not.toHaveBeenCalled();
  });
});
