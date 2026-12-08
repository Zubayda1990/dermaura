import { CLINIC_PROBLEM_SOLVER_AGENT_NAME } from "../../base44/shared/clinicProblemSolverAgentIdentity.js";

export const ZABELLA_AGENT_NAME = CLINIC_PROBLEM_SOLVER_AGENT_NAME;

export function isCurrentAgentLiveRun(run) {
  return Boolean(run && run.agent_name === ZABELLA_AGENT_NAME && run.run_mode === "live");
}
