# Claude Code Agent for GitHub

This repository contains a draft GitHub Actions integration for Claude Code.

## What it does

- Runs only after the repository owner comments `@claude` on a pull request conversation or inline review comment.
- Gives Claude permission to propose and commit changes to the pull request branch and read GitHub Actions results.
- Caps each run at 8 Claude turns.
- Requires Claude to follow `CLAUDE.md` and `AGENTS.md`.
- Does not merge pull requests, publish Base44, deploy, migrate production data, or alter clinical evidence and human-review decisions.

## Activation steps (repository owner)

1. Install the official Claude GitHub App on the private repository: https://github.com/apps/claude
2. Choose an authentication method:
   - For eligible Claude Pro or Max users, generate a Claude Code OAuth token with `claude setup-token` in a trusted local terminal.
   - Otherwise, use an Anthropic Console API key. API usage is billed separately from the ordinary Claude chat plan.
3. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
4. Set the secret name to `CLAUDE_CODE_OAUTH_TOKEN` and paste the OAuth token value. Never put the token in a file, issue, pull request, or chat.
5. If using an Anthropic API key instead, edit the workflow to use the `anthropic_api_key` input and the `ANTHROPIC_API_KEY` secret, and remove the OAuth-token input. Do not configure both methods at once.
6. Review and merge this setup PR. The workflow becomes active from the default branch only after it is merged.
7. On an existing pull request, add a comment such as `@claude review this change for correctness, security, and tests`.

## Cost and access

The workflow is inactive until the GitHub App is installed, the required secret is configured, and this PR is merged. Claude Code usage is subject to the selected Claude plan or API billing. Do not enable API auto-reload unless you deliberately want automatic purchases.

## Human review remains mandatory

Claude is a coding assistant, not a scientific reviewer. Its output must be reviewed by a human. All existing evidence-governance, patient-safety, reviewer-qualification, and release controls remain in force.
