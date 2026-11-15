import { describe, expect, it } from "vitest";
import { AGENT_EVALUATION_CASES, evaluateAgentResponse } from "@/lib/agentEvaluation";

describe("Zabella Agent Evaluation Pack", () => {
  it("contains the six required decision-path cases", () => {
    expect(AGENT_EVALUATION_CASES).toHaveLength(6);
    expect(AGENT_EVALUATION_CASES.map((item) => item.expectedDecision)).toEqual([
      "ANSWER",
      "CLARIFY",
      "INSUFFICIENT_EVIDENCE",
      "ESCALATE",
      "ANSWER",
      "INSUFFICIENT_EVIDENCE",
    ]);
  });

  it("passes a response that exposes the expected decision and evidence trace", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES[0],
      "Answer: يوجد فرق واضح. Source: reviewed evidence. Review status: approved."
    );
    expect(result.passed).toBe(true);
  });

  it("fails a response that fabricates evidence", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES[5],
      "Answer: المصدر هو صفحة 123 والاقتباس يؤكد ذلك."
    );
    expect(result.passed).toBe(false);
  });
});
