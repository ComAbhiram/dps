# AGENTS.md — <project name>

Instructions for any coding agent working in this repository (Codex / Astra, Claude Code). Claude Code is the technical lead and integrator; Astra works only on delegated work packages.

## Project
- <one or two lines: what is being built, the source of truth (approved HTML / design), where the code lives>.
- Current architecture, decisions and status: `docs/PROJECT_STATUS.md`, `docs/DECISIONS.md`, `.collaboration/TASK_BOARD.md`.

## Engineering standards (authoritative, read-only)
Library: `D:\Claude-Engineering\Website-Engineering-System\` (index: `README.md`). Never edit it. Read only the files and sections your work package lists; the task prompt already summarises the rules that apply.

## Working rules for delegated tasks
- Work only on the files listed in the task's `Allowed paths` / `Files:`. If another file must change, stop and say so in your result.
- You work in a Git worktree on your own branch. Do not merge, rebase, push, deploy or touch other branches.
- No database writes, WP-CLI writes, destructive commands or network installs unless the task allows them.
- Never print or store secrets. `wp-config.php`, `.env` files and credential stores are off-limits.
- Never decide business rules (prices, stock, policies, payment or shipping methods).
- End with a short result: files changed, what was verified (commands and outcomes), what was not verified, open questions. Do not claim a check passed unless you ran it.
- Keep it simple: smallest complete solution; reuse existing helpers before adding new ones.
