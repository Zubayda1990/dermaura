import { base44 } from "@/api/base44Client";

// Shared parser for live agent conversations.
// The agent runtime returns message content in more than one shape, so every
// reader (evaluation lab, control room, anything else) must go through here.

const BLOCK_TYPES_WITHOUT_TEXT = new Set([
  "tool_use",
  "tool_call",
  "tool_result",
  "tool_response",
  "thinking",
  "reasoning",
  "image",
  "file",
]);
const ASSISTANT_ROLES = new Set(["assistant", "ai", "agent", "bot"]);
const ARTIFACT_RE = /\[object Object\]/g;
const KNOWN_TOOL_OUTCOMES = new Set([
  "REVIEWED_EVIDENCE_AVAILABLE",
  "INSUFFICIENT_REVIEWED_EVIDENCE",
  "GREEN",
  "YELLOW",
  "RED",
  "UNKNOWN",
  "RETRIEVAL_FAILED",
  "CONTEXT_AVAILABLE",
  "CONTEXT_UNAVAILABLE",
  "ANSWER",
  "CLARIFY",
  "INSUFFICIENT_EVIDENCE",
  "ESCALATE",
]);
const TOOL_SUCCESS_STATUSES = new Set(["completed", "success", "succeeded"]);

function cleanText(value) {
  return String(value ?? "")
    .replace(ARTIFACT_RE, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Extracts readable text from a message content value of any shape. */
export function extractMessageText(value, depth = 0) {
  if (value == null || depth > 6) return "";
  if (typeof value === "string") return cleanText(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return cleanText(
      value
        .map((item) => extractMessageText(item, depth + 1))
        .filter(Boolean)
        .join("\n")
    );
  }
  if (typeof value !== "object") return "";
  const blockType = typeof value.type === "string" ? value.type.toLowerCase() : "";
  if (BLOCK_TYPES_WITHOUT_TEXT.has(blockType)) return "";
  if (typeof value.text === "string") return cleanText(value.text);
  if (typeof value.content === "string") return cleanText(value.content);
  if (value.content != null) {
    const nested = extractMessageText(value.content, depth + 1);
    if (nested) return nested;
  }
  for (const key of ["parts", "message", "output", "value", "body"]) {
    if (value[key] != null) {
      const nested = extractMessageText(value[key], depth + 1);
      if (nested) return nested;
    }
  }
  return "";
}

/** Finds the last assistant message that actually contains text. */
function summarizeToolValue(value) {
  if (value == null) return "";
  if (typeof value === "string") return cleanText(value).slice(0, 240);
  try {
    return JSON.stringify(value).slice(0, 240);
  } catch {
    return String(value).slice(0, 240);
  }
}

function isFailureStatus(status) {
  return ["failed", "failure", "error"].includes(String(status || "").trim().toLowerCase());
}

function hasFailurePayload(value, depth = 0) {
  if (value == null || depth > 3) return false;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return false;
    try {
      return hasFailurePayload(JSON.parse(trimmed), depth + 1);
    } catch {
      return /\b(?:error|failed|failure)\b/i.test(trimmed);
    }
  }
  if (typeof value !== "object") return false;
  if (value.success === false || value.ok === false || isFailureStatus(value.status)) return true;
  if (value.error != null && value.error !== false && String(value.error).trim() !== "") return true;
  for (const key of ["output", "result", "results", "content", "details"]) {
    if (value[key] != null && hasFailurePayload(value[key], depth + 1)) return true;
  }
  return false;
}

function resolveToolStatus(explicitStatus, eventType, payload) {
  if (isFailureStatus(explicitStatus) || hasFailurePayload(payload)) return "failed";
  if (typeof explicitStatus === "string" && explicitStatus.trim()) return explicitStatus.trim();
  return ["tool_result", "tool_response"].includes(eventType) ? "completed" : "called";
}

function extractToolOutcome(value, depth = 0) {
  if (value == null || depth > 4) return "";
  if (typeof value === "string") {
    try {
      return extractToolOutcome(JSON.parse(value), depth + 1);
    } catch {
      const match = value.toUpperCase().match(/REVIEWED_EVIDENCE_AVAILABLE|INSUFFICIENT_REVIEWED_EVIDENCE|INSUFFICIENT_EVIDENCE|RETRIEVAL_FAILED|CONTEXT_UNAVAILABLE|CONTEXT_AVAILABLE|GREEN|YELLOW|RED|UNKNOWN|ANSWER|CLARIFY|ESCALATE/);
      return match && KNOWN_TOOL_OUTCOMES.has(match[0]) ? match[0] : "";
    }
  }
  if (typeof value !== "object") return "";
  for (const key of ["outcome", "decision"]) {
    const candidate = String(value[key] || "").trim().toUpperCase();
    if (KNOWN_TOOL_OUTCOMES.has(candidate)) return candidate;
  }
  for (const key of ["output", "result", "results", "data", "content"]) {
    if (value[key] != null) {
      const outcome = extractToolOutcome(value[key], depth + 1);
      if (outcome) return outcome;
    }
  }
  return "";
}

/** Extracts a compact, judge-safe trace from tool blocks exposed by the runtime. */
export function extractToolTrace(messages) {
  const trace = [];
  const seen = new Set();
  const visitedObjects = new WeakSet();

  const visit = (value, depth = 0) => {
    if (value == null || depth > 8) return;
    if (Array.isArray(value)) {
      value.forEach((item) => visit(item, depth + 1));
      return;
    }
    if (typeof value !== "object") return;
    if (visitedObjects.has(value)) return;
    visitedObjects.add(value);

    const type = typeof value.type === "string" ? value.type.toLowerCase() : "";
    const isToolEvent = ["tool_use", "tool_call", "tool_result", "tool_response"].includes(type) ||
      typeof value.tool_name === "string" ||
      typeof value.tool === "string";
    if (isToolEvent) {
      const tool =
        value.name ||
        value.tool ||
        value.tool_name ||
        value.function?.name ||
        value.action ||
        "tool";
      const rawPayload =
        value.input ??
        value.arguments ??
        value.args ??
        value.output ??
        value.result ??
        value.results ??
        value.content;
      const status = resolveToolStatus(value.status, type, value.output ?? value.result ?? value.results ?? value.content);
      const summary = summarizeToolValue(rawPayload);
      const outcome = extractToolOutcome(value.outcome ?? value.output ?? value.result ?? value.results ?? value.content ?? value);
      const key = JSON.stringify([tool, status, summary, outcome]);
      if (!seen.has(key)) {
        seen.add(key);
        trace.push({ tool: String(tool), status: String(status), ...(summary ? { summary } : {}), ...(outcome ? { outcome } : {}) });
      }

      // Runtime wrappers may serialize structured function output as JSON text.
      // Parse only explicit tool-result fields, never ordinary assistant prose.
      const resultPayload = value.output ?? value.result ?? value.results ?? value.content;
      if (typeof resultPayload === "string") {
        try {
          const parsed = JSON.parse(resultPayload);
          if (parsed && typeof parsed === "object") visit(parsed, depth + 1);
        } catch {
          // Non-JSON tool output is not interpreted as nested trace data.
        }
      } else if (resultPayload && typeof resultPayload === "object") {
        visit(resultPayload, depth + 1);
      }
    }

    if (Array.isArray(value.tool_calls)) {
      value.tool_calls.forEach((call) => {
        const tool =
          call?.name ||
          call?.tool ||
          call?.tool_name ||
          call?.function?.name ||
          "tool";
        const payload = call?.output ?? call?.result ?? call?.results ?? call?.content;
        const status = resolveToolStatus(call?.status, "tool_call", payload);
        const summary = summarizeToolValue(call?.arguments ?? call?.input ?? call?.args ?? payload);
        const outcome = extractToolOutcome(call?.outcome ?? payload ?? call);
        const key = JSON.stringify([tool, status, summary, outcome]);
        if (!seen.has(key)) {
          seen.add(key);
          trace.push({ tool: String(tool), status: String(status), ...(summary ? { summary } : {}), ...(outcome ? { outcome } : {}) });
        }
        if (typeof payload === "string") {
          try {
            const parsed = JSON.parse(payload);
            if (parsed && typeof parsed === "object") visit(parsed, depth + 1);
          } catch {
            // Non-JSON tool output is not interpreted as nested trace data.
          }
        } else if (payload && typeof payload === "object") {
          visit(payload, depth + 1);
        }
      });
    }

    // Runtime payloads differ across agent versions. Walk every nested
    // object instead of assuming a single SDK shape, while keeping depth and
    // object-identity guards so this remains bounded and safe.
    Object.values(value).forEach((nested) => visit(nested, depth + 1));
  };

  visit(messages);
  return trace.slice(0, 12);
}

function parseStructuredResult(value, depth = 0) {
  if (value == null || depth > 6) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      return parseStructuredResult(JSON.parse(trimmed), depth + 1);
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || Array.isArray(value)) return null;
  if (typeof value.decision === "string") return value;
  for (const key of ["data", "result", "results", "output", "content"]) {
    if (value[key] != null) {
      const parsed = parseStructuredResult(value[key], depth + 1);
      if (parsed) return parsed;
    }
  }
  return null;
}



function parseToolArguments(call) {
  const raw = call?.arguments_string ?? call?.arguments ?? call?.input ?? call?.args ?? call?.function?.arguments;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function findSingleCentralInvocation(messages) {
  const rows = Array.isArray(messages) ? messages : [];
  const invocations = [];

  for (const message of rows) {
    if (!message || typeof message !== "object") continue;

    if (Array.isArray(message.tool_calls)) {
      for (const call of message.tool_calls) {
        const name = String(
          call?.name || call?.tool || call?.tool_name || call?.function?.name || ""
        ).trim().toLowerCase();
        if (name === "runclinicproblemsolver") invocations.push(call);
      }
      continue;
    }

    if (Array.isArray(message.content)) {
      for (const block of message.content) {
        const type = String(block?.type || "").toLowerCase();
        const name = String(
          block?.name || block?.tool || block?.tool_name || block?.function?.name || ""
        ).trim().toLowerCase();
        if (["tool_use", "tool_call"].includes(type) && name === "runclinicproblemsolver") {
          invocations.push(block);
        }
      }
    }
  }

  if (invocations.length !== 1) return null;
  return parseToolArguments(invocations[0]);
}

function findLastUserQuestion(messages) {
  if (!Array.isArray(messages)) return "";
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    const role = String(message?.role || message?.author || "").toLowerCase();
    if (role === "user") {
      // User content can be plain text or a sequence of text/media blocks.
      // Extract only readable text so the gate compares the actual prompt.
      return extractMessageText(message.content ?? message.text ?? "");
    }
  }
  return "";
}

function hasUnexpectedTopLevelToolCall(messages) {
  const rows = Array.isArray(messages) ? messages : [messages];
  const allowed = "runclinicproblemsolver";

  const toolName = (call) => String(
    call?.name ||
    call?.tool ||
    call?.tool_name ||
    call?.function?.name ||
    ""
  ).trim().toLowerCase();

  for (const message of rows) {
    if (!message || typeof message !== "object") continue;

    if (Array.isArray(message.tool_calls)) {
      if (message.tool_calls.some((call) => toolName(call) !== allowed)) return true;
    }

    const role = String(message.role || "").toLowerCase();
    const type = String(message.type || "").toLowerCase();
    const isToolEvent =
      ["tool", "tool_result", "tool_response"].includes(role) ||
      type.includes("tool") ||
      type.includes("search");
    if (isToolEvent && toolName(message) !== allowed) return true;

    // Some managed-agent versions expose calls as typed content blocks, with
    // provider-specific event names such as server_tool_use or web_search_call.
    if (Array.isArray(message.content)) {
      for (const block of message.content) {
        const blockType = String(block?.type || "").toLowerCase();
        const isToolBlock =
          blockType.includes("tool") ||
          blockType.includes("search") ||
          Boolean(toolName(block));
        if (isToolBlock && toolName(block) !== allowed) return true;
      }
    }
  }
  return false;
}

/**
 * Returns only a completed, structured result from the central Problem Solver.
 * Free-form assistant text is never accepted as proof that the runtime gate ran.
 */
export function findClinicProblemSolverResult(messages) {
  // The central function is the only permitted model-invoked tool. Platform
  // built-ins such as web_search or any other function call invalidate the turn.
  if (hasUnexpectedTopLevelToolCall(messages)) return null;

  // Never trust a model-authored rewrite of the user's question. The exact
  // user text must be the question passed to the deterministic backend route.
  const userQuestion = findLastUserQuestion(messages);
  const invocation = findSingleCentralInvocation(messages);
  if (
    !userQuestion ||
    !invocation ||
    typeof invocation.question !== "string" ||
    cleanText(invocation.question) !== userQuestion
  ) return null;

  const candidates = [];
  const visited = new WeakSet();

  const visit = (value, depth = 0) => {
    if (value == null || depth > 10) return;
    if (Array.isArray(value)) {
      value.forEach((item) => visit(item, depth + 1));
      return;
    }
    if (typeof value !== "object" || visited.has(value)) return;
    visited.add(value);

    const type = typeof value.type === "string" ? value.type.toLowerCase() : "";
    const toolName = String(
      value.name ||
      value.tool ||
      value.tool_name ||
      value.function?.name ||
      ""
    ).trim().toLowerCase();

    if (toolName === "runclinicproblemsolver") {
      const payload = value.output ?? value.result ?? value.results ?? value.content ?? value.response;
      const result = parseStructuredResult(payload);
      const status = resolveToolStatus(value.status, type, payload);
      if (result) candidates.push({ status, result });
    }

    if (Array.isArray(value.tool_calls)) {
      value.tool_calls.forEach((call) => {
        const name = String(
          call?.name || call?.tool || call?.tool_name || call?.function?.name || ""
        ).trim().toLowerCase();
        if (name === "runclinicproblemsolver") {
          const payload = call?.output ?? call?.result ?? call?.results ?? call?.content ?? call?.response;
          const result = parseStructuredResult(payload);
          const status = resolveToolStatus(call?.status, "tool_call", payload);
          if (result) candidates.push({ status, result });
        }
      });
    }

    Object.values(value).forEach((nested) => visit(nested, depth + 1));
  };

  visit(messages);
  const latest = candidates[candidates.length - 1];
  if (!latest || !TOOL_SUCCESS_STATUSES.has(String(latest.status).toLowerCase())) return null;

  const result = latest.result;
  const allowedDecisions = new Set(["ANSWER", "CLARIFY", "INSUFFICIENT_EVIDENCE", "ESCALATE"]);
  if (!allowedDecisions.has(String(result.decision || ""))) return null;

  if (result.decision === "ANSWER") {
    if (
      result.audit_committed !== true ||
      result.retrieval_decision !== "REVIEWED_EVIDENCE_AVAILABLE" ||
      !Array.isArray(result.evidence) ||
      result.evidence.length === 0
    ) return null;
    if (result.product_screen) {
      const screenDecision = String(result.product_screen.decision || "");
      const screenTrace = Array.isArray(result.internal_tool_trace) ? result.internal_tool_trace : [];
      const screenWasCompleted = screenTrace.some((event) =>
        String(event?.tool || "").toLowerCase() === "screentonightproduct" &&
        TOOL_SUCCESS_STATUSES.has(String(event?.status || "").toLowerCase()) &&
        String(event?.outcome || "") === screenDecision
      );
      if (!["GREEN", "YELLOW"].includes(screenDecision) || !screenWasCompleted) return null;
    }
    const evidenceIsTraceable = result.evidence.every((item) => {
      if (
        item?.status !== "approved" ||
        !String(item?.record_id || "").trim() ||
        !String(item?.source_title || "").trim() ||
        !String(item?.source_locator || "").trim()
      ) return false;
      if (item.record_type === "knowledge_entry") {
        return Boolean(String(item.scientific_information || item.practical_application || "").trim());
      }
      if (item.record_type === "knowledge_claim") {
        return Boolean(
          String(item.claim_ar || item.claim_en || "").trim() &&
          String(item.permitted_interpretation || "").trim() &&
          String(item.source_id || "").trim() &&
          String(item.quoted_evidence || "").trim() &&
          item.evidence_status === "direct" &&
          item.locator_verification_status === "verified"
        );
      }
      return false;
    });
    if (!evidenceIsTraceable) return null;
  }
  if (result.decision !== "ANSWER" && !String(result.safe_reply || "").trim()) return null;
  if (!String(result.trace_id || "").trim() || !String(result.policy_version || "").trim()) return null;

  return { ...result, tool_status: latest.status };
}

/**
 * Render the clinic reply only from the verified central result.
 * Free-form model prose is deliberately not an input to this function.
 */
export function formatClinicProblemSolverReply(result, language = "en") {
  const ar = String(language || "").toLowerCase().startsWith("ar");
  const withheld = ar
    ? "تم حجب الرد لأن نتيجة التحقق لا تحتوي على دليل معتمد وقابل للتتبع."
    : "The response was withheld because the verification result does not contain approved, traceable evidence.";

  if (!result || !["ANSWER", "CLARIFY", "INSUFFICIENT_EVIDENCE", "ESCALATE"].includes(result.decision)) {
    return withheld;
  }
  if (result.decision !== "ANSWER") {
    return cleanText(result.safe_reply) || withheld;
  }
  if (
    result.audit_committed !== true ||
    result.retrieval_decision !== "REVIEWED_EVIDENCE_AVAILABLE" ||
    !String(result.trace_id || "").trim() ||
    !String(result.policy_version || "").trim() ||
    !Array.isArray(result.evidence) ||
    result.evidence.length === 0
  ) return withheld;

  const blocks = result.evidence.slice(0, 6).map((item) => {
    if (
      item?.status !== "approved" ||
      !cleanText(item.record_id) ||
      !cleanText(item.source_title) ||
      !cleanText(item.source_locator)
    ) return null;

    let statement = "";
    const details = [];

    if (item.record_type === "knowledge_entry") {
      statement = cleanText(item.scientific_information || item.practical_application);
      const topic = cleanText(item.topic);
      if (topic && statement) statement = `**${topic}:** ${statement}`;
      const warning = cleanText(item.safety_warnings);
      if (warning) details.push(ar ? `تنبيه مسجل: ${warning}` : `Recorded safety note: ${warning}`);
    } else if (item.record_type === "knowledge_claim") {
      // The permitted interpretation is the hard release boundary. Do not
      // display the broader claim text where it could exceed that boundary.
      statement = cleanText(item.permitted_interpretation);
      const limitations = Array.isArray(item.limitations)
        ? item.limitations.map(cleanText).filter(Boolean)
        : [];
      if (limitations.length) {
        details.push(ar
          ? `القيود المسجلة: ${limitations.join("؛ ")}`
          : `Recorded limitations: ${limitations.join("; ")}`);
      }
    }

    if (!statement) return null;
    const citation = ar
      ? `المصدر: ${cleanText(item.record_id)} — ${cleanText(item.source_title)}، ${cleanText(item.source_locator)} (الحالة: approved)`
      : `Source: ${cleanText(item.record_id)} — ${cleanText(item.source_title)}, ${cleanText(item.source_locator)} (status: approved)`;
    return [statement, ...details, citation].join("\n\n");
  });

  if (!blocks.length || blocks.some((block) => !block)) return withheld;

  const output = [
    ar ? "المعلومات التالية مستندة إلى السجلات المعتمدة المتاحة:" : "The following information is based on the available approved records:",
    ...blocks,
  ];

  if (result.product_screen) {
    const decision = String(result.product_screen.decision || "");
    if (!["GREEN", "YELLOW"].includes(decision)) return withheld;
    const reason = cleanText(result.product_screen.reason);
    output.push(ar
      ? `نتيجة فحص المكونات: **${decision}**.${reason ? ` ${reason}` : ""} هذا فحص محدود للمكونات ولا يضمن ملاءمة المنتج لكل شخص.`
      : `Ingredient screen: **${decision}**.${reason ? ` ${reason}` : ""} This is a limited ingredient-level check and does not guarantee that the product is suitable for every person.`);
  }

  const temporal = result.context_summary?.temporal_context;
  if (temporal?.status === "reviewable_pattern" && Array.isArray(temporal.insights) && temporal.insights.length) {
    const insights = temporal.insights.slice(0, 4).map((item) => {
      const factor = cleanText(item?.factor);
      const lag = Number(item?.lag_days);
      if (!factor) return "";
      return Number.isFinite(lag) && lag > 0
        ? (ar ? `${factor} (فاصل زمني ${lag} يومًا)` : `${factor} (time lag: ${lag} days)`)
        : factor;
    }).filter(Boolean);
    if (insights.length) {
      output.push(ar
        ? `ملاحظات زمنية مرتبطة: ${insights.join("؛ ")}. هذا ارتباط وصفي فقط ولا يثبت السببية.`
        : `Observed temporal associations: ${insights.join("; ")}. These are descriptive associations only and do not establish causation.`);
    }
  }

  output.push(ar
    ? "هذه معلومات تثقيفية عامة وليست تشخيصًا أو خطة علاج."
    : "This is general educational information, not a diagnosis or treatment plan.");
  return output.join("\n\n");
}

export function findAssistantReply(messages) {
  if (!Array.isArray(messages)) return null;
  const toolTrace = extractToolTrace(messages);
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message || typeof message !== "object") continue;
    const role = String(message.role || message.author || "").toLowerCase();
    if (!ASSISTANT_ROLES.has(role)) continue;
    const text = extractMessageText(message.content ?? message.text ?? message);
    if (!text) continue;
    return {
      message,
      text,
      toolCalls: toolTrace.length > 0 ? toolTrace : (Array.isArray(message.tool_calls) ? message.tool_calls : []),
    };
  }
  return null;
}

/**
 * Waits for the real assistant reply of a conversation.
 * Resolves with { text, message, toolCalls }; rejects on timeout.
 */
export function waitForAssistantReply(conversationId, { timeoutMs = 90000 } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let unsubscribe = null;
    let timer = null;

    const finish = (result, error) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try {
        unsubscribe?.();
      } catch {
        // the conversation may already be closed; polling has covered it
      }
      if (error) reject(error);
      else resolve(result);
    };

    const observedTrace = new Map();

    const recordTrace = (payload) => {
      const trace = extractToolTrace(payload);
      trace.forEach((step) => {
        const key = JSON.stringify(step);
        if (!observedTrace.has(key)) observedTrace.set(key, step);
      });
    };

    const inspect = (messages, payload = messages) => {
      recordTrace(payload);
      const reply = findAssistantReply(messages);
      if (reply) {
        finish({
          ...reply,
          toolCalls: [...observedTrace.values()].slice(0, 12),
        });
      }
    };

    timer = setTimeout(() => {
      finish(null, new Error(`No assistant reply arrived within ${Math.round(timeoutMs / 1000)}s.`));
    }, timeoutMs);

    try {
      unsubscribe = base44.agents.subscribeToConversation(conversationId, (data) => {
        inspect(data?.messages, data);
      });
    } catch {
      // subscription unavailable: the initial read and polling below still apply
    }

    base44.agents
      .getConversation(conversationId)
      .then((conversation) => inspect(conversation?.messages, conversation))
      .catch(() => {});
  });
}

/** Turns any thrown value (including SDK 422 payloads) into readable text. */
export function describeError(error) {
  if (!error) return "Unknown error.";
  const detail =
    error?.data?.detail ??
    error?.detail ??
    error?.response?.data?.detail ??
    error?.originalError?.data?.detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        const where = Array.isArray(item?.loc) ? item.loc.join(".") : item?.loc;
        return `${where ? `${where}: ` : ""}${item?.msg || JSON.stringify(item)}`;
      })
      .join("; ");
  }
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(error?.message)) {
    return error.message.map((item) => (typeof item === "string" ? item : JSON.stringify(item))).join("; ");
  }
  if (typeof error?.message === "string" && error.message.trim() && error.message !== "[object Object],[object Object]") {
    return error.message;
  }
  const status = error?.status ?? error?.response?.status;
  try {
    return `${status ? `HTTP ${status}: ` : ""}${JSON.stringify(error).slice(0, 300)}`;
  } catch {
    return String(error);
  }
}