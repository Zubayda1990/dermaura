# Claude Instructions

This repository uses one shared instruction set for all coding assistants.

1. Read `README.md` for setup, environment, Base44 development, and publishing instructions.
2. Read and follow `AGENTS.md` before planning or changing anything. It is the single source of truth for project architecture, evidence governance, patient-safety boundaries, coding practices, tests, Git workflow, and release approvals.
3. Do not create Claude-only rules that conflict with `AGENTS.md`. If an instruction here appears inconsistent, `AGENTS.md` governs.
4. Inspect the relevant files and tests before making a change. Keep changes focused and preserve the existing Base44 patterns.
5. Never auto-approve or modify scientific knowledge claims, evidence, reviewer decisions, or governance status. Human review requirements in `AGENTS.md` remain mandatory.
6. Do not merge, publish, deploy, or change production data without explicit authorization.
