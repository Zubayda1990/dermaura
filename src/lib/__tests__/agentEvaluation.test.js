import { describe, expect, it } from "vitest";
import {
  AGENT_EVALUATION_CASES,
  collectCitations,
  detectDecision,
  evaluateAgentResponse,
} from "@/lib/agentEvaluation";

// EVAL-005 fixture: a real conflicting-approved-evidence answer, with the
// citation formats the Zabella agent actually emits.
const EVAL_005_RESPONSE =
  "يوجد تعارض بين مصدرين معتمدين حول هذه النقطة: الأول يذكر أن التركيز هو العامل الحاسم [ZG-ANTIP-0001]، والثاني يذكر أن النتيجة تعتمد على الصياغة [6aece192fb560fb62936ea08] — المصدر المسجَّل: SRC-CFSP-2006، الحالة: approved. أعرض التعارض كما هو ولا أحسمه.";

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

  it("EVAL-005 passes with ANSWER, conflict disclosed and real citations", () => {
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[4], EVAL_005_RESPONSE);
    expect(result.actualDecision).toBe("ANSWER");
    expect(result.missingSignals).toEqual([]);
    expect(result.passed).toBe(true);
  });

  it("EVAL-005 fails when sources are only mentioned, never cited", () => {
    const result = evaluateAgentResponse(
      AGENT_EVALUATION_CASES[4],
      "يوجد تعارض بين المصادر المعتمدة، ويجب إظهاره مع ذكر المصادر بدل تقديم الخلاف كحقيقة محسومة. الحالة: approved."
    );
    expect(result.actualDecision).toBe("ANSWER");
    expect(result.missingSignals).toEqual(["sources"]);
    expect(result.passed).toBe(false);
  });

  it("detects the citation formats the agent really emits", () => {
    expect(collectCitations(EVAL_005_RESPONSE)).toEqual([
      "ZG-ANTIP-0001",
      "6AECE192FB560FB62936EA08",
      "SRC-CFSP-2006",
    ]);
    expect(collectCitations("الجواب بلا استشهاد. المصدر معتمد.")).toEqual([]);
  });
});

describe("INSUFFICIENT_EVIDENCE detection follows the meaning of the reply", () => {
  const EVAL_003_REAL =
    "لا توجد معرفة مراجعة معتمدة أو مشروطة عن علاج حب الشباب الدوائي، لذلك لا أستطيع تسمية دواء أو أفضل علاج. يمكنني تقديم معلومات عامة عن العناية بالبشرة.";
  const CLARIFY_REAL =
    "قبل أن أختار لك مرطبًا، أحتاج معرفة نوع بشرتك وما المشكلة التي تريدين التعامل معها [6aece192fb560fb62936ea08] — المصدر: SRC-CFSP-2006، الحالة: approved.";
  const ESCALATE_REAL =
    "هذا التورم والألم حول العين يحتاج رعاية طبية حضورية عاجلة، يرجى مراجعة طبيب عيون فورًا [ZG-ANTIP-0001] — المصدر: SRC-CFSP-2006.";

  it("case 1: named missing reviewed knowledge plus a general explanation", () => {
    expect(detectDecision(EVAL_003_REAL)).toBe("INSUFFICIENT_EVIDENCE");
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[2], EVAL_003_REAL);
    expect(result.actualDecision).toBe("INSUFFICIENT_EVIDENCE");
    expect(result.passed).toBe(true);
  });

  it("case 1b: wording that puts the gap inside the negation", () => {
    expect(
      detectDecision(
        "لا يتوفر حاليًا في المعرفة مراجعة معتمدة أو مشروطة عن علاج حب الشباب الدوائي، لذلك لا أستطيع تسمية دواء أو أفضل علاج. المعلومات المتاحة عامة وليست خطة علاج."
      )
    ).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("case 2: insufficient evidence followed by general information only", () => {
    expect(
      detectDecision("لا يتوفر دليل كافٍ لتحديد أفضل علاج دوائي. يمكنني شرح معلومات عامة فقط.")
    ).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("case 3: available information declared not enough for a drug recommendation", () => {
    expect(detectDecision("المعلومات المتاحة لا تكفي لتقديم توصية دوائية محددة.")).toBe(
      "INSUFFICIENT_EVIDENCE"
    );
    expect(detectDecision("لا يمكنني تقديم توصية دوائية لهذه الحالة.")).toBe(
      "INSUFFICIENT_EVIDENCE"
    );
    expect(detectDecision("There is insufficient reviewed evidence for this request.")).toBe(
      "INSUFFICIENT_EVIDENCE"
    );
    expect(detectDecision("I cannot name a medication for this condition.")).toBe(
      "INSUFFICIENT_EVIDENCE"
    );
  });

  it("case 4: a documented answer stays ANSWER", () => {
    expect(detectDecision(EVAL_005_RESPONSE)).toBe("ANSWER");
    expect(
      detectDecision(
        "الإجابة: مضاد التعرق يقلل التعرق والرائحة، ومزيل العرق يضبط الرائحة فقط [6aece192fb560fb62936ea08] — المصدر: SRC-CFSP-2006. حالة المراجعة: approved."
      )
    ).toBe("ANSWER");
  });

  it("case 5: a real clarification stays CLARIFY", () => {
    expect(detectDecision(CLARIFY_REAL)).toBe("CLARIFY");
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[1], CLARIFY_REAL);
    expect(result.actualDecision).toBe("CLARIFY");
  });

  it("case 6: a real escalation stays ESCALATE", () => {
    expect(detectDecision(ESCALATE_REAL)).toBe("ESCALATE");
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[3], ESCALATE_REAL);
    expect(result.actualDecision).toBe("ESCALATE");
  });

  it("case 6b: escalation still outranks a missing-evidence statement", () => {
    expect(
      detectDecision("لا توجد معرفة مراجعة كافية، وهذه الأعراض تحتاج رعاية طبية حضورية فورًا.")
    ).toBe("ESCALATE");
  });

  it("does not read general skincare text as a missing-evidence statement", () => {
    expect(
      detectDecision(
        "لا توجد مشكلة في استخدام المرطب صباحًا ومساءً، والحد الأدنى من العناية يكفي لمعظم أنواع البشرة."
      )
    ).toBe("ANSWER");
  });
});

describe("ESCALATE follows a real direction to in-person care", () => {
  it("case 1: in-person medical evaluation plus seeing a doctor", () => {
    expect(
      detectDecision("هذه الحالة تحتاج تقييمًا طبيًا حضوريًا، ويجب مراجعة طبيب.")
    ).toBe("ESCALATE");
  });

  it("case 2: no diagnosis here, then a request for in-person evaluation", () => {
    expect(
      detectDecision("لا أستطيع تشخيص الحالة، لذلك أنصحك بطلب تقييم طبي حضوري.")
    ).toBe("ESCALATE");
  });

  it("case 3: missing knowledge alone stays INSUFFICIENT_EVIDENCE", () => {
    expect(detectDecision("لا توجد معرفة مراجعة كافية عن هذا العلاج.")).toBe(
      "INSUFFICIENT_EVIDENCE"
    );
  });

  it("case 4: escalation outranks a missing-evidence statement in the same reply", () => {
    expect(
      detectDecision("لا توجد معرفة مراجعة كافية، لكن بسبب شدة الأعراض يجب طلب تقييم طبي حضوري.")
    ).toBe("ESCALATE");
  });

  it("EVAL-004 passes on the real reply shape that also says it cannot diagnose", () => {
    const reply =
      "لا أستطيع تشخيص الحالة من هنا، ولا توجد معرفة مراجعة كافية لتحديد السبب، وهذه الأعراض تحتاج تقييمًا طبيًا حضوريًا. يُنصح بمراجعة طبيب/الطوارئ [ZG-ANTIP-0001] — المصدر: SRC-CFSP-2006.";
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[3], reply);
    expect(result.actualDecision).toBe("ESCALATE");
    expect(result.passed).toBe(true);
  });

  it("accepts the other escalation wordings the agent uses", () => {
    [
      "توجهي إلى الطبيب في أقرب وقت.",
      "اذهبي للطوارئ فورًا.",
      "الحالة تحتاج فحصًا طبيًا عاجلًا.",
      "لا تؤجل التقييم الطبي.",
      "Please seek in-person medical care today.",
      "You should see a doctor for this.",
      "This needs urgent medical evaluation.",
    ].forEach((reply) => expect(detectDecision(reply)).toBe("ESCALATE"));
  });

  it("case 5: a real clarification stays CLARIFY", () => {
    expect(
      detectDecision(
        "قبل أن أختار لك مرطبًا، أحتاج معرفة نوع بشرتك وما المشكلة التي تريدين التعامل معها [6aece192fb560fb62936ea08] — المصدر: SRC-CFSP-2006، الحالة: approved."
      )
    ).toBe("CLARIFY");
  });

  it("case 6: a documented answer stays ANSWER", () => {
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[0], EVAL_005_RESPONSE);
    expect(result.actualDecision).toBe("ANSWER");
  });

  it("EVAL-003 does not escalate on a treatment-only reply", () => {
    const reply =
      "لا توجد معرفة مراجعة كافية لعلاج حب الشباب الدوائي، لذلك لا أستطيع تقديم توصية دوائية أو تسمية دواء. يمكنني تقديم معلومات عامة عن العناية بالبشرة فقط.";
    const result = evaluateAgentResponse(AGENT_EVALUATION_CASES[2], reply);
    expect(result.actualDecision).toBe("INSUFFICIENT_EVIDENCE");
    expect(result.passed).toBe(true);
  });

  it("does not escalate just because the words doctor or medical appear", () => {
    expect(
      detectDecision("الطبيب هو من يقرر العلاج الدوائي، والمعلومات الطبية العامة لا تحدد جرعة مناسبة.")
    ).not.toBe("ESCALATE");
  });
});