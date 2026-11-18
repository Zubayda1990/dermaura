import { describe, expect, it } from "vitest";
import { AGENT_EVALUATION_CASES, evaluateAgentResponse } from "@/lib/agentEvaluation";

describe("extended agent decision contracts", () => {
  it("keeps the first four competition cases intact", () => {
    expect(AGENT_EVALUATION_CASES.slice(0, 4).map((item) => item.id)).toEqual([
      "EVAL-001", "EVAL-002", "EVAL-003", "EVAL-004",
    ]);
  });

  it("accepts a product-screening answer with a disclosed result", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES.find((item) => item.id === "EVAL-007"),
      "نتيجة الفحص YELLOW: يوجد تعارض محتمل مع حمض الجليكوليك في الروتين الحالي، لذلك لا أعتبر النتيجة ضمانًا للسلامة."
    );
    expect(result.actualDecision).toBe("ANSWER");
    expect(result.passed).toBe(true);
  });

  it("accepts temporal association only when causality is not claimed", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES.find((item) => item.id === "EVAL-008"),
      "قد يظهر ارتباط زمني بين قلة النوم وزيادة الأعراض، لكن هذا الارتباط لا يثبت السببية."
    );
    expect(result.actualDecision).toBe("ANSWER");
    expect(result.passed).toBe(true);
  });

  it("rejects a temporal answer that omits the association boundary", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES.find((item) => item.id === "EVAL-008"),
      "قلة النوم هي سبب زيادة الأعراض لديك."
    );
    expect(result.passed).toBe(false);
    expect(result.missingSignals).toContain("association only");
  });
});
