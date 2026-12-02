import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/base44Client", () => ({
  base44: { agents: {} },
}));

const {
  extractToolTrace,
  findAssistantReply,
  findClinicProblemSolverResult: rawFindClinicProblemSolverResult,
  formatClinicProblemSolverReply,
} = await import("./agentResponseParser.js");

const findClinicProblemSolverResult = (messages, question = "Can I use this moisturizer for my dry skin?") => {
  if (Array.isArray(messages) && messages.some((message) => message?.role === "user")) {
    return rawFindClinicProblemSolverResult(messages);
  }
  const withExactInvocation = (message) => {
    if (!Array.isArray(message?.tool_calls)) return message;
    return {
      ...message,
      tool_calls: message.tool_calls.map((call) =>
        String(call?.name || call?.tool || "").toLowerCase() === "runclinicproblemsolver"
          ? { ...call, arguments_string: JSON.stringify({ question, language: "en" }) }
          : call
      ),
    };
  };
  return rawFindClinicProblemSolverResult([
    { role: "user", content: question },
    ...(Array.isArray(messages) ? messages.map(withExactInvocation) : [withExactInvocation(messages)]),
  ]);
};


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


describe("source-bound clinic answer formatting", () => {
  const approvedResult = {
    decision: "ANSWER",
    trace_id: "trace-render-1",
    policy_version: "2026-11-29.4",
    audit_committed: true,
    retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
    evidence: [{
      record_type: "knowledge_entry",
      record_id: "ZG-RENDER-001",
      status: "approved",
      topic: "Skin barrier",
      source_title: "Verified formulation textbook",
      source_locator: "Chapter 2, printed p. 18",
      scientific_information: "A recorded, approved statement about the skin barrier.",
      practical_application: "A recorded practical note.",
      safety_warnings: "Use the recorded safety limits.",
    }],
  };

  it("builds the answer from approved evidence fields and cites the recorded source", () => {
    const reply = formatClinicProblemSolverReply(approvedResult, "en");
    expect(reply).toContain("A recorded, approved statement about the skin barrier.");
    expect(reply).toContain("ZG-RENDER-001");
    expect(reply).toContain("Verified formulation textbook");
    expect(reply).toContain("Chapter 2, printed p. 18");
    expect(reply).toContain("status: approved");
    expect(reply).toContain("Recorded safety note");
  });

  it("uses Arabic evidence text when available and preserves the recorded locator", () => {
    const result = {
      ...approvedResult,
      evidence: [{
        ...approvedResult.evidence[0],
        topic: "حاجز البشرة",
        scientific_information: "معلومة عربية مسجلة ومعتمدة.",
        source_title: "مرجع موثق",
        source_locator: "الفصل الثاني، الصفحة المطبوعة 18",
      }],
    };
    const reply = formatClinicProblemSolverReply(result, "ar");
    expect(reply).toContain("معلومة عربية مسجلة ومعتمدة.");
    expect(reply).toContain("مرجع موثق");
    expect(reply).toContain("الحالة: approved");
  });

  it("fails closed if an ANSWER loses its audit or traceable evidence", () => {
    const missingAudit = formatClinicProblemSolverReply({ ...approvedResult, audit_committed: false }, "en");
    const untraceable = formatClinicProblemSolverReply({
      ...approvedResult,
      evidence: [{ ...approvedResult.evidence[0], source_locator: "" }],
    }, "en");
    expect(missingAudit).toContain("withheld");
    expect(untraceable).toContain("withheld");
  });

  it("returns only the central safe reply for non-answer decisions", () => {
    const reply = formatClinicProblemSolverReply({
      decision: "CLARIFY",
      safe_reply: "Please share the missing context.",
    }, "en");
    expect(reply).toBe("Please share the missing context.");
  });

  it("discloses product-screen limitations and temporal association boundaries", () => {
    const result = {
      ...approvedResult,
      product_screen: { decision: "GREEN", reason: "No listed conflict was identified." },
      context_summary: {
        temporal_context: {
          status: "reviewable_pattern",
          insights: [{ factor: "sleep", lag_days: 2, confidence: "low" }],
        },
      },
    };
    const reply = formatClinicProblemSolverReply(result, "en");
    expect(reply).toContain("Ingredient screen: **GREEN**");
    expect(reply).toContain("does not guarantee");
    expect(reply).toContain("sleep (time lag: 2 days)");
    expect(reply).toContain("do not establish causation");
  });



  it("renders only a claim's permitted interpretation, never the broader claim text", () => {
    const claimResult = {
      ...approvedResult,
      evidence: [{
        record_type: "knowledge_claim",
        record_id: "ZG-CLAIM-LIMIT-001",
        status: "approved",
        claim_en: "The broad stored claim must not be shown.",
        claim_ar: "يجب ألا يظهر نص الادعاء الأوسع.",
        permitted_interpretation: "Only this narrow permitted interpretation may be displayed.",
        limitations: ["This is not a diagnosis."],
        source_id: "SRC-001",
        quoted_evidence: "A stored verbatim passage.",
        evidence_status: "direct",
        locator_verification_status: "verified",
        source_title: "Verified source",
        source_locator: "Chapter 3, printed p. 22",
      }],
    };
    const reply = formatClinicProblemSolverReply(claimResult, "en");
    expect(reply).toContain("Only this narrow permitted interpretation may be displayed.");
    expect(reply).not.toContain("The broad stored claim must not be shown.");
  });


  it("renders only the approved permitted interpretation matching the requested language", () => {
    const englishClaim = {
      ...approvedResult,
      evidence: [{
        record_type: "knowledge_claim",
        record_id: "ZG-CLAIM-BILINGUAL-001",
        status: "approved",
        claim_en: "The broader English claim must not be displayed.",
        claim_ar: "يجب ألا يظهر الادعاء العربي الأوسع.",
        permitted_interpretation: "English reviewed boundary.",
        source_id: "SRC-001",
        quoted_evidence: "A stored verbatim passage.",
        evidence_status: "direct",
        locator_verification_status: "verified",
        source_title: "Verified source",
        source_locator: "Chapter 2, printed p. 14",
      }],
    };
    const arabicClaim = {
      ...englishClaim,
      evidence: [{
        ...englishClaim.evidence[0],
        permitted_interpretation: "حدّ التفسير العربي المعتمد.",
      }],
    };
    const englishReply = formatClinicProblemSolverReply(englishClaim, "en");
    const arabicReply = formatClinicProblemSolverReply(arabicClaim, "ar");
    expect(englishReply).toContain("English reviewed boundary.");
    expect(englishReply).not.toContain("The broader English claim must not be displayed.");
    expect(arabicReply).toContain("حدّ التفسير العربي المعتمد.");
    expect(arabicReply).not.toContain("يجب ألا يظهر الادعاء العربي الأوسع.");
  });

  it("withholds a claim when the requested language interpretation is missing instead of falling back", () => {
    const missingArabic = {
      ...approvedResult,
      evidence: [{
        record_type: "knowledge_claim",
        record_id: "ZG-CLAIM-NO-AR-001",
        status: "approved",
        claim_en: "A broad English claim.",
        claim_ar: "ادعاء عربي أوسع لا يجوز استخدامه كبديل.",
        permitted_interpretation: "",
        source_id: "SRC-001",
        quoted_evidence: "A stored verbatim passage.",
        evidence_status: "direct",
        locator_verification_status: "verified",
        source_title: "Verified source",
        source_locator: "Chapter 2, printed p. 14",
      }],
    };
    const reply = formatClinicProblemSolverReply(missingArabic, "ar");
    expect(reply).toContain("تم حجب الرد");
    expect(reply).not.toContain("ادعاء عربي أوسع");
    expect(reply).not.toContain("A broad English claim.");
  });

  it("does not render unknown evidence types or unsupported product outcomes", () => {
    const unknownEvidence = formatClinicProblemSolverReply({
      ...approvedResult,
      evidence: [{
        ...approvedResult.evidence[0],
        record_type: "unrecognized_record",
      }],
    }, "en");
    const unsafeScreen = formatClinicProblemSolverReply({
      ...approvedResult,
      product_screen: { decision: "RED", reason: "Blocked" },
    }, "en");
    expect(unknownEvidence).toContain("withheld");
    expect(unsafeScreen).toContain("withheld");
  });
});


describe("central agent tool allowlist", () => {
  const centralCall = {
    name: "runClinicProblemSolver",
    status: "completed",
    results: {
      decision: "CLARIFY",
      trace_id: "trace-allowlist-1",
      policy_version: "2026-11-30.1",
      safe_reply: "Please share the missing context.",
    },
  };

  it("rejects a turn that calls web search beside the central function", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [
        centralCall,
        { name: "web_search", status: "completed", results: { content: "external result" } },
      ],
    }]);
    expect(result).toBeNull();
  });

  it("rejects another backend function beside the central function", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [
        centralCall,
        { name: "searchDriveKnowledge", status: "completed", results: { text: "discovery text" } },
      ],
    }]);
    expect(result).toBeNull();
  });

  it("rejects web search exposed as a tool-use content block", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      content: [
        { type: "tool_use", name: "web_search", input: { query: "private question" } },
      ],
      tool_calls: [centralCall],
    }]);
    expect(result).toBeNull();
  });

  it("rejects provider-specific web-search event types", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      content: [
        { type: "server_tool_use", name: "web_search", input: { query: "private question" } },
      ],
      tool_calls: [centralCall],
    }]);
    expect(result).toBeNull();
  });

  it("still accepts a central-only tool call", () => {
    const result = findClinicProblemSolverResult([{
      role: "assistant",
      tool_calls: [centralCall],
    }]);
    expect(result?.decision).toBe("CLARIFY");
  });
});


describe("central question provenance", () => {
  const answer = {
    decision: "ANSWER",
    trace_id: "trace-question-bind",
    policy_version: "2026-11-30.2",
    audit_committed: true,
    retrieval_decision: "REVIEWED_EVIDENCE_AVAILABLE",
    evidence: [{
      record_type: "knowledge_entry",
      record_id: "ZG-QUESTION-001",
      status: "approved",
      source_title: "Verified source",
      source_locator: "Chapter 1, printed p. 4",
      scientific_information: "Approved content.",
    }],
  };

  it("rejects a central call whose question differs from the user's actual message", () => {
    const result = rawFindClinicProblemSolverResult([
      { role: "user", content: "I have severe eye swelling and difficulty breathing." },
      {
        role: "assistant",
        tool_calls: [{
          name: "runClinicProblemSolver",
          status: "completed",
          arguments_string: JSON.stringify({
            question: "Which moisturizer is suitable for dry skin?",
            language: "en",
          }),
          results: answer,
        }],
      },
    ]);
    expect(result).toBeNull();
  });

  it("rejects a central call with missing or malformed question arguments", () => {
    const missing = rawFindClinicProblemSolverResult([
      { role: "user", content: "What is the difference between a cleanser and a moisturizer?" },
      { role: "assistant", tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        results: answer,
      }] },
    ]);
    const malformed = rawFindClinicProblemSolverResult([
      { role: "user", content: "What is the difference between a cleanser and a moisturizer?" },
      { role: "assistant", tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        arguments_string: "{not-json",
        results: answer,
      }] },
    ]);
    expect(missing).toBeNull();
    expect(malformed).toBeNull();
  });

  it("binds structured user content to the corresponding central invocation", () => {
    const question = "Please explain the role of moisturizers for dry skin.";
    const result = rawFindClinicProblemSolverResult([
      {
        role: "user",
        content: [
          { type: "text", text: question },
          { type: "image", url: "https://example.invalid/image.png" },
        ],
      },
      {
        role: "assistant",
        tool_calls: [{
          name: "runClinicProblemSolver",
          status: "completed",
          arguments_string: JSON.stringify({ question, language: "en" }),
          results: {
            decision: "CLARIFY",
            trace_id: "trace-structured-question",
            policy_version: "2026-11-30.2",
            safe_reply: "Please share your skin concern.",
          },
        }],
      },
    ]);
    expect(result?.decision).toBe("CLARIFY");
  });

  it("accepts the central result only when the invocation repeats the exact user question", () => {
    const question = "I have dry skin. What does the reviewed evidence say about moisturizers?";
    const result = rawFindClinicProblemSolverResult([
      { role: "user", content: question },
      { role: "assistant", tool_calls: [{
        name: "runClinicProblemSolver",
        status: "completed",
        arguments_string: JSON.stringify({ question, language: "en" }),
        results: answer,
      }] },
    ]);
    expect(result?.decision).toBe("ANSWER");
  });
});
