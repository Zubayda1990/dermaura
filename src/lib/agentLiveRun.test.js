import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/api/base44Client", () => ({
  base44: {
    functions: { invoke: vi.fn() },
  },
}));

const { base44 } = await import("@/api/base44Client");
const { runLiveAgent } = await import("./agentLiveRun.js");

const clarificationResult = {
  decision: "CLARIFY",
  outcome: "CLARIFY",
  trace_id: "trace-code-agent-1",
  policy_version: "2026-11-30.1",
  safe_reply: "Please share your skin type.",
  internal_tool_trace: [{
    tool: "getAgentContext",
    status: "completed",
    outcome: "CONTEXT_AVAILABLE",
  }],
  agent_runtime: "code_owned_ai_gateway",
};

describe("code-owned live agent client", () => {
  beforeEach(() => vi.clearAllMocks());

  it("invokes only the authenticated code-owned backend route", async () => {
    base44.functions.invoke.mockResolvedValue({ data: clarificationResult });

    const run = await runLiveAgent({
      userMessage: "  What moisturizer should I use?  ",
      language: "en",
      metadata: { evaluation_id: "EVAL-002" },
    });

    expect(base44.functions.invoke).toHaveBeenCalledTimes(1);
    expect(base44.functions.invoke).toHaveBeenCalledWith("runClinicProblemSolverAgent", {
      question: "What moisturizer should I use?",
      language: "en",
    });
    expect(run.text).toBe("Please share your skin type.");
    expect(run.traceId).toBe("trace-code-agent-1");
    expect(run.conversationId).toBeNull();
    expect(run.toolCalls).toEqual([
      { tool: "runClinicProblemSolver", status: "completed", outcome: "CLARIFY" },
      { tool: "getAgentContext", status: "completed", outcome: "CONTEXT_AVAILABLE" },
    ]);
  });

  it("infers Arabic for live evaluation calls that omit an explicit language", async () => {
    base44.functions.invoke.mockResolvedValue({ data: clarificationResult });

    await runLiveAgent({ userMessage: "أي مرطب أستخدم؟" });

    expect(base44.functions.invoke).toHaveBeenCalledWith("runClinicProblemSolverAgent", {
      question: "أي مرطب أستخدم؟",
      language: "ar",
    });
  });

  it("does not accept free-form model text as an assistant response", async () => {
    base44.functions.invoke.mockResolvedValue({
      data: {
        agent_runtime: "code_owned_ai_gateway",
        text: "Use this product; it is guaranteed safe.",
      },
    });

    await expect(runLiveAgent({
      userMessage: "Can I use this product?",
      language: "en",
    })).rejects.toThrow("Code-owned agent run failed");
  });

  it("rejects overlong questions before invoking the backend", async () => {
    await expect(runLiveAgent({
      userMessage: "x".repeat(2501),
      language: "en",
    })).rejects.toThrow("A question between 1 and 2500 characters is required.");
    expect(base44.functions.invoke).not.toHaveBeenCalled();
  });
});
