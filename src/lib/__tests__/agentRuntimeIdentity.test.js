import { describe, expect, it } from "vitest";
import { isCurrentAgentLiveRun, ZABELLA_AGENT_NAME } from "../agentRuntimeIdentity.js";

describe("current agent live evaluation identity", () => {
  it("accepts only live runs for the code-owned problem solver", () => {
    expect(isCurrentAgentLiveRun({
      agent_name: ZABELLA_AGENT_NAME,
      run_mode: "live",
    })).toBe(true);
  });

  it("rejects historical managed-agent runs even when their evaluation passed", () => {
    expect(isCurrentAgentLiveRun({
      agent_name: "zabella_clinic_advisor",
      run_mode: "live",
      passed: true,
    })).toBe(false);
  });

  it("rejects contract/demo records and missing agent identity", () => {
    expect(isCurrentAgentLiveRun({
      agent_name: ZABELLA_AGENT_NAME,
      run_mode: "contract",
    })).toBe(false);
    expect(isCurrentAgentLiveRun({ run_mode: "live" })).toBe(false);
    expect(isCurrentAgentLiveRun(null)).toBe(false);
  });
});
