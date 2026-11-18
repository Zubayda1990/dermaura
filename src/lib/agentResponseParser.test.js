import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/base44Client", () => ({
  base44: { agents: {} },
}));

const { extractToolTrace, findAssistantReply } = await import("./agentResponseParser.js");

describe("live agent response parser", () => {
  it("extracts tool traces from nested runtime payloads", () => {
    const payload = {
      messages: [
        {
          role: "assistant",
          content: [{ type: "tool_use", name: "getGovernedKnowledge", input: { query: "test" } }],
        },
        {
          role: "tool_result",
          tool_name: "getGovernedKnowledge",
          status: "completed",
          output: { claims: 2 },
        },
      ],
    };

    expect(extractToolTrace(payload)).toEqual([
      {
        tool: "getGovernedKnowledge",
        status: "called",
        summary: '{"query":"test"}',
      },
      {
        tool: "getGovernedKnowledge",
        status: "completed",
        summary: '{"claims":2}',
      },
    ]);
  });

  it("finds the last readable assistant reply while preserving the runtime trace", () => {
    const messages = [
      {
        role: "assistant",
        content: [{ type: "tool_use", name: "getGovernedKnowledge", input: { query: "first" } }],
      },
      {
        role: "tool_result",
        tool_name: "getGovernedKnowledge",
        status: "completed",
        output: { claims: 1 },
      },
      {
        role: "assistant",
        content: "Evidence-backed answer.",
      },
    ];

    const result = findAssistantReply(messages);

    expect(result?.text).toBe("Evidence-backed answer.");
    expect(result?.toolCalls).toEqual([
      {
        tool: "getGovernedKnowledge",
        status: "called",
        summary: '{"query":"first"}',
      },
      {
        tool: "getGovernedKnowledge",
        status: "completed",
        summary: '{"claims":1}',
      },
    ]);
  });

  it("deduplicates the same tool event when it appears in multiple nested locations", () => {
    const payload = {
      message: {
        tool_calls: [{ name: "getGovernedKnowledge", status: "called", arguments: { query: "same" } }],
        nested: {
          tool_calls: [{ name: "getGovernedKnowledge", status: "called", arguments: { query: "same" } }],
        },
      },
    };

    expect(extractToolTrace(payload)).toHaveLength(1);
  });
});
