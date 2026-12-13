import { base44 } from "@/api/base44Client";
import { ZABELLA_AGENT_NAME } from "@/lib/agentRuntimeIdentity";
export { ZABELLA_AGENT_NAME };
import { makeTraceId } from "@/lib/agentDecisionContract";
import {
  formatClinicProblemSolverReply,
  isCentralProblemSolverResult,
} from "@/lib/clinicProblemSolverResult";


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
  /** @type {{tool:string,status:string,outcome?:string}[]} */
  const trace = [{
    tool: "runClinicProblemSolver",
    status: "completed",
    outcome: String(result.outcome || result.decision || ""),
  }];

  const allowedInternalTools = new Set([
    "getAgentContext",
    "getGovernedKnowledge",
  ]);
  if (Array.isArray(result.internal_tool_trace)) {
    for (const event of result.internal_tool_trace) {
      const tool = String(event?.tool || "").trim();
      const status = String(event?.status || "").trim().toLowerCase();
      if (!allowedInternalTools.has(tool) || !["completed", "failed"].includes(status)) continue;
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
 * Runs one authenticated code-owned agent turn. The AI Gateway may orchestrate
 * the call, but only the validated central backend result supplies patient copy.
 * No managed-agent conversation is created or persisted.
 */
export async function runLiveAgent({ userMessage, language }) {
  const errorTraceId = makeTraceId("LIVE");
  const started = performance.now();
  const question = String(userMessage || "").trim();
  const responseLanguage = inferLanguage(question, language);

  if (!question || question.length > 2500) {
    const failure = /** @type {Error & {traceId:string, durationMs:number}} */ (Object.assign(
      new Error("A question between 1 and 2500 characters is required."),
      { traceId: errorTraceId, durationMs: Math.round(performance.now() - started) }
    ));
    throw failure;
  }

  try {
    let timeoutId;
    let response;
    try {
      response = await Promise.race([
        base44.functions.invoke("runClinicProblemSolverAgent", {
          question,
          language: responseLanguage,
        }),
        new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new Error(`The code-owned agent request timed out after ${LIVE_RUN_TIMEOUT_MS} ms.`));
          }, LIVE_RUN_TIMEOUT_MS);
        }),
      ]);
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    }
    const result = unwrapFunctionResult(response);

    if (
      result?.agent_runtime !== "code_owned_ai_gateway" ||
      !isCentralProblemSolverResult(result, responseLanguage)
    ) {
      throw new Error("The code-owned agent returned no valid central decision.");
    }

    return {
      conversationId: null,
      traceId: String(result.trace_id),
      text: formatClinicProblemSolverReply(result, responseLanguage, question),
      result,
      toolCalls: buildToolTrace(result),
      durationMs: Math.round(performance.now() - started),
    };
  } catch (error) {
    const failure = /** @type {Error & {traceId:string, durationMs:number}} */ (Object.assign(
      new Error(`Code-owned agent run failed (trace ${errorTraceId}): ${String(error?.message || error || "Unknown error")}`),
      { traceId: errorTraceId, durationMs: Math.round(performance.now() - started) }
    ));
    throw failure;
  }
}