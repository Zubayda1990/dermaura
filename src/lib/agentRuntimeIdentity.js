export const ZABELLA_AGENT_NAME = "zabella_code_problem_solver";

export function isCurrentAgentLiveRun(run) {
  return Boolean(
    run &&
    run.agent_name === ZABELLA_AGENT_NAME &&
    run.run_mode === "live"
  );
}
