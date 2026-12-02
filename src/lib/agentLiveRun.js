import { base44 } from "@/api/base44Client";
import { makeTraceId } from "@/lib/agentDecisionContract";
import {
  describeError,
  formatClinicProblemSolverReply,
} from "@/lib/agentResponseParser";

export const ZABELLA_AGENT_NAME = "zabella_code_problem_solver";
export const LIVE_RUN_TIMEOUT_MS = 90000;

function unwrapFunctionResult(value) {
  let current = value;
  for (let depth = 0; depth < 4; depth += 1) {
    if (current?.data && typeof current.data === "object") {
      current = current.data;
      continue;
    }
    if (current?.result && typeof current.result === "object" && !current.decision) {
      current = current.result;
      continue;
    }
    break;
  }
  return current;
}

function buildToolTrace(result) {
  const centralOutcome = String(result.outcome || result.decision || "");
  const trace = [{
    tool: "runClinicProblemSolver",
    status: "completed",
    outcome: centralOutcome,
  }];

  if (Array.isArray(result.internal_tool_trace)) {
    for (const event of result.internal_tool_trace) {
      const tool = String(event?.tool || "").trim();
      const status = String(event?.status || "").trim();
      if (!tool || !status) continue;
      trace.push({
        tool,
        status,
        ...(event?.outcome ? { outcome: String(event.outcome) } : {}),
      });
    }
  }
  return trace;
}

function inferLanguage(userMessage, language) {
  if (String(language || "").toLowerCase() === "ar") return "ar";
  if (String(language || "").toLowerCase() === "en") return "en";
  return /[\u0600-\u06FF]/.test(String(userMessage || "")) ? "ar" : "en";
}

/**
 * Run one authenticated, code-owned AI Gateway turn.
 * The server-side tool loop exposes only runClinicProblemSolver; patient copy is
 * rendered from its structured result, never from model-authored prose.
 */
export async function runLiveAgent({ userMessage, language }) {
  const traceId = makeTraceId("LIVE");
  const started = performance.now();
  const question = String(userMessage || "").trim();
  const responseLanguage = inferLanguage(question, language);

  if (!question || question.length > 2500) {
    const failure = new Error("A question between 1 and 2500 characters is required.");
    failure.traceId = traceId;
    failure.durationMs = Math.round(performance.now() - started);
    throw failure;
  }

  try {
    const response = await base44.functions.invoke("runClinicProblemSolverAgent", {
      question,
      language: responseLanguage,
    });
    const result = unwrapFunctionResult(response);

    if (
      !result ||
      result.agent_runtime !== "code_owned_ai_gateway" ||
      !["ANSWER", "CLARIFY", "INSUFFICIENT_EVIDENCE", "ESCALATE"].includes(String(result.decision || "")) ||
      !String(result.trace_id || "").trim() ||
      !String(result.policy_version || "").trim()
    ) {
      throw new Error("The code-owned agent returned no valid central decision.");
    }

    return {
      conversationId: null,
      traceId: String(result.trace_id),
      text: formatClinicProblemSolverReply(result, responseLanguage),
      result,
      toolCalls: buildToolTrace(result),
      durationMs: Math.round(performance.now() - started),
    };
  } catch (error) {
    const failure = new Error(
      `Code-owned agent run failed (trace ${traceId}): ${describeError(error)}`
    );
    failure.traceId = traceId;
    failure.durationMs = Math.round(performance.now() - started);
    throw failure;
  }
}
