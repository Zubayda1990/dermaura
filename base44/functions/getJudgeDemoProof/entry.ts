import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { CLINIC_PROBLEM_SOLVER_AGENT_NAME } from "../../shared/clinicProblemSolverAgent.ts";

const CASE_IDS = ["EVAL-005", "EVAL-002", "EVAL-006", "EVAL-004"];

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function safeTrace(value: unknown) {
  if (!value) return [];
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    const rows = Array.isArray(parsed) ? parsed : [parsed];
    return rows.slice(0, 12).map((row: any) => ({
      tool: text(row?.tool || row?.name || row?.function || row?.tool_name),
      status: text(row?.status || row?.result_status),
      summary: text(row?.summary || row?.description || row?.result)?.slice(0, 240),
    })).filter((row: any) => row.tool || row.status || row.summary);
  } catch {
    return [];
  }
}

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    // Public demo projection: service-role access is used server-side, but only
    // the four fixed competition cases and sanitized run fields are returned.
    const result = await base44.asServiceRole.entities.AgentEvaluationRun.list(
      "-created_date",
      100
    );
    const runs = Array.isArray(result) ? result : (result?.items || []);

    const latest = new Map<string, any>();
    for (const run of runs) {
      const id = text(run?.evaluation_id);
      if (!CASE_IDS.includes(id) || run?.agent_name !== CLINIC_PROBLEM_SOLVER_AGENT_NAME || run?.run_mode !== "live" || latest.has(id)) continue;
      latest.set(id, {
        evaluation_id: id,
        agent_name: CLINIC_PROBLEM_SOLVER_AGENT_NAME,
        actual_decision: text(run?.actual_decision),
        passed: run?.passed === true,
        trace_id: text(run?.trace_id),
        created_date: text(run?.created_date),
        response_text: text(run?.response_text).slice(0, 700),
        failure_reason: text(run?.failure_reason).slice(0, 300),
        trace_steps: safeTrace(run?.source_trace),
      });
    }

    return Response.json({
      cases: CASE_IDS.map((id) => latest.get(id) || null),
      source: "AgentEvaluationRun",
      projection: "public_judge_demo",
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || "Judge demo proof retrieval failed" },
      { status: 500 }
    );
  }
}
