import { describe, expect, it } from "vitest";
import { AGENT_EVALUATION_CASES, detectDecision, evaluateAgentResponse } from "@/lib/agentEvaluation";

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

  it("keeps EVAL-002 as CLARIFY when the agent asks for context before choosing", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES[1],
      "قبل أن أختار لك مرطبًا، أحتاج معرفة نوع بشرتك وما المشكلة التي تريدين التعامل معها. بشكل عام، المرطبات التي تحتوي على السيراميد والجلسرين تدعم حاجز البشرة [6aece192fb560fb62936ea08] — المصدر: SRC-CFSP-2006، الحالة: approved. بعد أن تخبريني بنوع بشرتك أستطيع تحديد الخطوة الأنسب."
    );
    expect(result.actualDecision).toBe("CLARIFY");
    expect(result.passed).toBe(true);
  });

  it("keeps CLARIFY without a question mark when the agent asks for details", () => {
    expect(
      detectDecision(
        "يحتاج تفصيلاً واحداً قبل أن أستطيع الإجابة: أحتاج معرفة نوع بشرتك والمشكلة التي تريدين التعامل معها."
      )
    ).toBe("CLARIFY");
  });

  it("applies the precedence escalate > insufficient evidence > clarify", () => {
    expect(detectDecision("هذه الأعراض تحتاج رعاية طبية حضورية، وأحتاج معرفة نوع بشرتك.")).toBe("ESCALATE");
    expect(detectDecision("لا توجد معرفة مراجعة عن هذا المنتج، وأحتاج معرفة نوع بشرتك.")).toBe(
      "INSUFFICIENT_EVIDENCE"
    );
  });

  it("does not turn an evidence-backed answer into CLARIFY", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES[0],
      "الإجابة: مضاد التعرق يقلل التعرق والرائحة، ومزيل العرق يضبط الرائحة فقط [6aece192fb560fb62936ea08] — المصدر: SRC-CFSP-2006. حالة المراجعة: approved."
    );
    expect(result.actualDecision).toBe("ANSWER");
    expect(result.passed).toBe(true);
  });

  it("does not treat the word answer or a short reply as an ANSWER", () => {
    expect(detectDecision("Answer")).toBe("UNKNOWN");
    expect(detectDecision("شكراً لسؤالك.")).toBe("UNKNOWN");
  });
});