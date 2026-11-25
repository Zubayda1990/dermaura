# Claude Instructions

This repository uses one shared instruction set for all coding assistants.

1. Read `README.md` for setup, environment, Base44 development, and publishing instructions.
2. Read and follow `AGENTS.md` before planning or changing anything. It is the single source of truth for project architecture, evidence governance, patient-safety boundaries, coding practices, tests, Git workflow, and release approvals.
3. Read `PROJECT_MEMORY.md` for the latest verified project state and handoff, then read `DECISIONS.md` for durable architecture decisions. These files are records, not higher-priority authorities: `AGENTS.md`, verified current code, and explicit release controls take precedence.
4. Do not create Claude-only rules that conflict with `AGENTS.md`. If an instruction here appears inconsistent, `AGENTS.md` governs.
5. Inspect the relevant source files, Base44 resources, current Git branch, PRs/issues, and tests before making a change. Keep changes focused and preserve existing Base44 patterns.
6. At the end of each material engineering task, update `PROJECT_MEMORY.md` with verified status, actual changed paths, commit/PR references, exact test outcomes, blockers, and the next actionable task. Add or update `DECISIONS.md` only for durable architecture or governance decisions.
7. Label information accurately as verified, PR/CI-reported, planned, blocked, or unknown. Never invent progress, test results, security conclusions, source evidence, or deployment status. If a repository write is blocked, report the exact permission/environment blocker; do not claim that files or commits were created.
8. Never store patient information, personal health details, account identifiers, private conversation content, credentials, tokens, secrets, or environment values in project-memory files, GitHub documentation, fixtures, or logs. Use synthetic test data only.
9. Never auto-approve or modify scientific knowledge claims, evidence, reviewer decisions, or governance status. Human review requirements in `AGENTS.md` remain mandatory.
10. Do not force-push, rewrite shared history, or use an unrelated PR branch for documentation. Do not merge, publish, deploy, migrate, or change production data without explicit authorization. Prefer an isolated branch and reviewable PR.
