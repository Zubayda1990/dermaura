import { describe, expect, it } from "vitest";
import { buildProof, latestLiveRuns } from "../judgeDemoProof.js";
import { ZABELLA_AGENT_NAME } from "../agentRuntimeIdentity.js";

describe("judge demo proof identity and provenance", () => {
  it("uses only live records from the current code-owned agent", () => {
    const current = {
      evaluation_id: "EVAL-002",
      agent_name: ZABELLA_AGENT_NAME,
      run_mode: "live",
      created_date: "2026-12-07T10:00:00.000Z",
      passed: true,
    };
    const stale = {
      evaluation_id: "EVAL-002",
      agent_name: "zabella_clinic_advisor",
      run_mode: "live",
      created_date: "2026-12-07T12:00:00.000Z",
      passed: true,
    };
    const contract = {
      evaluation_id: "EVAL-002",
      agent_name: ZABELLA_AGENT_NAME,
      run_mode: "contract",
      created_date: "2026-12-07T13:00:00.000Z",
      passed: true,
    };

    expect(latestLiveRuns([current, stale, contract]).get("EVAL-002")).toEqual(current);
  });

  it("chooses the newest run only among current-agent live records", () => {
    const older = {
      evaluation_id: "EVAL-005",
      agent_name: ZABELLA_AGENT_NAME,
      run_mode: "live",
      created_date: "2026-12-06T10:00:00.000Z",
      passed: true,
    };
    const newer = {
      ...older,
      created_date: "2026-12-07T10:00:00.000Z",
      passed: false,
    };

    expect(latestLiveRuns([older, newer]).get("EVAL-005")).toEqual(newer);
  });

  it("does not treat a retired-agent record as live judge proof", () => {
    const proof = buildProof(
      [{ id: "EVAL-004", decision: "ESCALATE" }],
      [{
        evaluation_id: "EVAL-004",
        agent_name: "zabella_clinic_advisor",
        run_mode: "live",
        passed: true,
        actual_decision: "ESCALATE",
      }],
    );

    expect(proof[0]).toMatchObject({
      status: "validated",
      run: null,
      observedDecision: "ESCALATE",
    });
  });
});
