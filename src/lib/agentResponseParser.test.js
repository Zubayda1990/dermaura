import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/base44Client", () => ({
  base44: { agents: {} },
}));

const { extractToolTrace, findAssistantReply, findClinicProblemSolverResult } = await import("./agentResponseParser.js");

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


describe("central Problem Solver route result", () => {
  it("accepts a completed, audited ANSWER only from the central function result", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: JSON.stringify({
          decision: "ANSWER",
          outcome: "ANSWER",
          trace_id: "trace-1",
          policy_version: "2026-11-29.1",
          audit_committed: true,
          retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
          evidence: [{
            record_type: "knowledge_entry",
            record_id: "ZG-TEST-001",
            status: "approved",
            source_title: "Verified source",
            source_locator: "Chapter 1, printed p. 4",
            scientific_information: "An approved educational statement.",
          }],
        }),
      }],
    }]);
    expect(result?.decision).toBe("ANSWER");
    expect(result?.audit_committed).toBe(true);
  });

  it("requires an approved retrieval decision and a non-red, traced product screen", () => {
    const missingRetrieval = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: {
          decision: "ANSWER",
          trace_id: "trace-verified",
          policy_version: "2026-11-29.3",
          audit_committed: true,
          evidence: [{
            record_type: "knowledge_entry",
            record_id: "ZG-TEST-001",
            status: "approved",
            source_title: "Verified source",
            source_locator: "Chapter 1, printed p. 4",
            scientific_information: "Approved content.",
          }],
        },
      }],
    }]);
    expect(missingRetrieval).toBeNull();

    const productAnswer = (decision, outcome) => findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: {
          decision: "ANSWER",
          trace_id: "trace-product",
          policy_version: "2026-11-29.3",
          audit_committed: true,
          retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
          product_screen: { decision },
          internal_tool_trace: [{ tool: "screenTonightProduct", status: "completed", outcome }],
          evidence: [{
            record_type: "knowledge_entry",
            record_id: "ZG-TEST-001",
            status: "approved",
            source_title: "Verified source",
            source_locator: "Chapter 1, printed p. 4",
            scientific_information: "Approved content.",
          }],
        },
      }],
    }]);
    expect(productAnswer("YELLOW", "YELLOW")?.decision).toBe("ANSWER");
    expect(productAnswer("RED", "RED")).toBeNull();
    expect(productAnswer("UNKNOWN", "UNKNOWN")).toBeNull();
    expect(productAnswer("YELLOW", "GREEN")).toBeNull();
    expect(productAnswer("GREEN", "GREEN")?.decision).toBe("ANSWER");
  });

  it("rejects an ANSWER when the required audit is missing", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: {
          decision: "ANSWER",
          trace_id: "trace-2",
          policy_version: "2026-11-29.1",
          audit_committed: false,
        },
      }],
    }]);
    expect(result).toBeNull();
  });

  it("allows a safe non-answer with no audit success but requires an explicit safe reply", () => {
    const allowed = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: {
          decision: "ESCALATE",
          trace_id: "trace-3",
          policy_version: "2026-11-29.1",
          audit_committed: false,
          safe_reply: "Please seek in-person care.",
        },
      }],
    }]);
    expect(allowed?.decision).toBe("ESCALATE");

    const blocked = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: {
          decision: "CLARIFY",
          trace_id: "trace-4",
          policy_version: "2026-11-29.1",
          audit_committed: false,
        },
      }],
    }]);
    expect(blocked).toBeNull();
  });

  it("rejects a missing, failed, or malformed central tool call", () => {
    expect(findClinicProblemSolverResult([{ role: "assistant", content: "ANSWER — made up" }])).toBeNull();
    expect(findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "failed",
        results: { decision: "ANSWER", trace_id: "t", policy_version: "p", audit_committed: true },
      }],
    }])).toBeNull();
    expect(findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [{ name: "runClinicProblemSolver", status: "completed", results: "not-json" }],
    }])).toBeNull();
  });

  it("extracts nested internal tool outcomes and retrieval failure", () => {
    const trace = extractToolTrace([{
      role: "assistant",
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: {
          decision: "INSUFFICIENT_EVIDENCE",
          outcome: "RETRIEVAL_FAILED",
          trace_id: "trace-5",
          policy_version: "2026-11-29.1",
          audit_committed: true,
          internal_tool_trace: [
            { tool: "getGovernedKnowledge", status: "failed", outcome: "RETRIEVAL_FAILED" },
          ],
        },
      }],
    }]);
    expect(trace.some((event) => event.tool === "runClinicProblemSolver" && event.outcome === "RETRIEVAL_FAILED")).toBe(true);
    expect(trace.some((event) => event.tool === "getGovernedKnowledge" && event.outcome === "RETRIEVAL_FAILED")).toBe(true);
  });
});


  it("rejects an audited ANSWER with empty or untraceable evidence", () => {
    const base = {
      decision: "ANSWER",
      trace_id: "trace-6",
      policy_version: "2026-11-29.1",
      audit_committed: true,
    };
    const empty = findClinicProblemSolverResult([{
      tool_calls: [{ name: "runClinicProblemSolver", status: "completed", results: { ...base, evidence: [] } }],
    }]);
    const untraceable = findClinicProblemSolverResult([{
      tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: { ...base, evidence: [{ record_id: "ZG-001", status: "approved" }] },
      }],
    }]);
    expect(empty).toBeNull();
    expect(untraceable).toBeNull();
  });


describe("nested central runtime trace serialization", () => {
  it("extracts internal tool events from JSON-stringified central results", () => {
    const trace=extractToolTrace([{
      role:"assistant",
      tool_calls:[{
        name:"runClinicProblemSolver",
        status:"completed",
        results:JSON.stringify({
          decision:"ANSWER",
          internal_tool_trace:[
            {tool:"getAgentContext",status:"completed",outcome:"CONTEXT_AVAILABLE"},
            {tool:"getGovernedKnowledge",status:"completed",outcome:"REVIEWED_EVIDENCE_AVAILABLE"},
          ],
        }),
      }],
    }]);
    expect(trace.some((event)=>event.tool==="getAgentContext" && event.outcome==="CONTEXT_AVAILABLE")).toBe(true);
    expect(trace.some((event)=>event.tool==="getGovernedKnowledge" && event.outcome==="REVIEWED_EVIDENCE_AVAILABLE")).toBe(true);
  });

  it("does not infer nested tools from ordinary assistant JSON text", () => {
    const trace=extractToolTrace([{
      role:"assistant",
      content:'{"tool":"getGovernedKnowledge","status":"completed","outcome":"REVIEWED_EVIDENCE_AVAILABLE"}',
    }]);
    expect(trace).toEqual([]);
  });
});
