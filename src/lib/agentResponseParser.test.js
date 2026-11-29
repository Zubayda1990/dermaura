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


describe("tool result status normalization", () => {
  it("marks an apparently completed result failed when its payload says success=false", () => {
    const payload = {
      messages: [{
        role: "tool_result",
        tool_name: "getGovernedKnowledge",
        status: "completed",
        output: { success: false, error: "Service unavailable" },
      }],
    };
    expect(extractToolTrace(payload)).toEqual([
      {
        tool: "getGovernedKnowledge",
        status: "failed",
        summary: '{"success":false,"error":"Service unavailable"}',
      },
    ]);
  });

  it("marks a result failed when its output is a textual error", () => {
    const payload = {
      type: "tool_response",
      tool_name: "screenTonightProduct",
      output: "Error: unable to complete screening",
    };
    expect(extractToolTrace(payload)[0]).toMatchObject({
      tool: "screenTonightProduct",
      status: "failed",
    });
  });

  it("keeps successful result payloads completed", () => {
    const payload = {
      type: "tool_result",
      tool_name: "getGovernedKnowledge",
      output: { success: true, evidence: [] },
    };
    expect(extractToolTrace(payload)[0]).toMatchObject({
      tool: "getGovernedKnowledge",
      status: "completed",
    });
  });

  it("preserves an explicit failed status even without an error payload", () => {
    const payload = {
      type: "tool_response",
      tool_name: "getAgentContext",
      status: "failed",
      output: { context_available: false },
    };
    expect(extractToolTrace(payload)[0]).toMatchObject({
      tool: "getAgentContext",
      status: "failed",
    });
  });
});


describe("tool outcome extraction", () => {
  it("extracts governed retrieval decisions from result payloads", () => {
    const trace=extractToolTrace({
      type:"tool_result",
      tool_name:"getGovernedKnowledge",
      output:{decision:"INSUFFICIENT_REVIEWED_EVIDENCE",counts:{returned:0},evidence:[]}
    });
    expect(trace[0]).toMatchObject({
      tool:"getGovernedKnowledge",
      status:"completed",
      outcome:"INSUFFICIENT_REVIEWED_EVIDENCE"
    });
  });

  it("extracts product screening decisions from JSON string results", () => {
    const trace=extractToolTrace({
      type:"tool_result",
      tool_name:"screenTonightProduct",
      output:'{"decision":"YELLOW","reason":"Potential routine conflict"}'
    });
    expect(trace[0]).toMatchObject({
      tool:"screenTonightProduct",
      status:"completed",
      outcome:"YELLOW"
    });
  });

  it("does not infer a tool outcome from arbitrary assistant prose", () => {
    const trace=extractToolTrace({
      type:"tool_result",
      tool_name:"getGovernedKnowledge",
      output:{success:true,description:"This topic is unknown."}
    });
    expect(trace[0].outcome).toBeUndefined();
  });
});
