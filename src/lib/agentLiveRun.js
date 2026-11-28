import { base44 } from "@/api/base44Client";
import { makeTraceId } from "@/lib/agentDecisionContract";
import { describeError, waitForAssistantReply } from "@/lib/agentResponseParser";

export const ZABELLA_AGENT_NAME = "zabella_clinic_advisor";
export const LIVE_RUN_TIMEOUT_MS = 90000;

/**
 * Runs one real agent turn and returns the assistant text.
 * Never fakes a response: if the agent does not answer, this throws.
 */
export async function runLiveAgent({ userMessage, metadata = {}, timeoutMs = LIVE_RUN_TIMEOUT_MS }) {
  const traceId = makeTraceId("LIVE");
  const started = performance.now();
  let phase = "create the conversation";

  try {
    const conversation = await base44.agents.createConversation({
      agent_name: ZABELLA_AGENT_NAME,
      metadata: {
        ...metadata,
        trace_id: traceId,
        run_mode: "live",
      },
    });

    phase = "send the user message";
    await base44.agents.addMessage(conversation, { role: "user", content: userMessage });

    phase = "wait for the assistant reply";
    const reply = await waitForAssistantReply(conversation.id, { timeoutMs });

    return {
      conversationId: conversation.id,
      traceId,
      text: reply.text || "",
      toolCalls: reply.toolCalls || [],
      durationMs: Math.round(performance.now() - started),
    };
  } catch (error) {
    const failure = /** @type {Error & {traceId: string, durationMs: number}} */ (
      new Error(
        `Live run failed while trying to ${phase} (trace ${traceId}): ${describeError(error)}`
      )
    );
    failure.traceId = traceId;
    failure.durationMs = Math.round(performance.now() - started);
    throw failure;
  }
}