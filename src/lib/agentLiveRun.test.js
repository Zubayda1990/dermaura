import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/api/base44Client", () => ({
  base44: {
    functions: { invoke: vi.fn() },
  },
}));

const { base44 } = await import("@/api/base44Client");
const { runLiveAgent, LIVE_RUN_TIMEOUT_MS } = await import("./agentLiveRun.js");

const clarificationResult = {
  decision: "CLARIFY",
  outcome: "CLARIFY",
  trace_id: "trace-code-agent-1",
  policy_version: "2026-12-03.1",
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
  afterEach(() => vi.useRealTimers());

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

  it("unwraps multiple nested Base44 response envelopes", async () => {
    base44.functions.invoke.mockResolvedValue({
      data: {
        result: {
          data: clarificationResult,
        },
      },
    });

    const run = await runLiveAgent({
      userMessage: "What moisturizer should I use?",
      language: "en",
    });

    expect(run.text).toBe("Please share your skin type.");
    expect(run.traceId).toBe("trace-code-agent-1");
  });

  it("fails with a bounded timeout when the backend request does not settle", async () => {
    vi.useFakeTimers();
    base44.functions.invoke.mockReturnValue(new Promise(() => {}));

    const pendingRun = runLiveAgent({
      userMessage: "What moisturizer should I use?",
      language: "en",
    });

    const timedOut = expect(pendingRun).rejects.toThrow(
      `timed out after ${LIVE_RUN_TIMEOUT_MS} ms`
    );

    await vi.advanceTimersByTimeAsync(LIVE_RUN_TIMEOUT_MS);
    await timedOut;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("infers Arabic for live evaluation calls that omit an explicit language", async () => {
    base44.functions.invoke.mockResolvedValue({ data: clarificationResult });

    await runLiveAgent({ userMessage: "أي مرطب أستخدم؟" });

    expect(base44.functions.invoke).toHaveBeenCalledWith("runClinicProblemSolverAgent", {
      question: "أي مرطب أستخدم؟",
      language: "ar",
    });
  });

  it("renders the narrowly audited source-conflict policy from the central result", async () => {
    const policyReply = "عند تعارض المصادر المعتمدة، لا يرجّح النظام مصدراً على آخر.";
    base44.functions.invoke.mockResolvedValue({
      data: {
        decision: "ANSWER",
        outcome: "ANSWER",
        reason_code: "SOURCE_CONFLICT_POLICY_EXPLANATION",
        trace_id: "trace-policy-1",
        policy_version: "2026-12-03.1",
        audit_committed: true,
        retrieval_decision: "NOT_RUN",
        safe_reply: policyReply,
        evidence: [],
        internal_tool_trace: [],
        agent_runtime: "code_owned_ai_gateway",
      },
    });

    const run = await runLiveAgent({
      userMessage: "إذا مصدرين معتمدين اختلفوا حول نفس النقطة، شو بتعملي؟",
      language: "ar",
    });

    expect(run.text).toBe(policyReply);
    expect(run.toolCalls).toEqual([
      { tool: "runClinicProblemSolver", status: "completed", outcome: "ANSWER" },
    ]);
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
