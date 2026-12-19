# AGENTS.md — <project name>

Instructions for any coding agent working in this repository (Codex / Astra, Claude Code). Claude Code is the technical lead and integrator; Astra works only on delegated work packages.

## Project
- <one or two lines: what is being built, the source of truth (approved HTML / design), where the code lives>.
- Current architecture, decisions and status: `docs/PROJECT_STATUS.md`, `docs/DECISIONS.md`, `.collaboration/TASK_BOARD.md`.

## Engineering standards (authoritative, read-only)
Library: `D:\Claude-Engineering\Website-Engineering-System\` (index: `README.md`). Never edit it. Read only the files and sections your work package lists; the task prompt already summarises the rules that apply.

## Knowledge graph (Graphify)
- The project graph lives in `graphify-out/` (`graph.json`, `GRAPH_REPORT.md`, `graph.html`). Scope is set by `.graphifyignore` (source, docs, SCSS and QA only; no images, vendor files, compiled CSS, node_modules or deployment settings).
- Before broad exploration, query it: `graphify query "<question>"`, `graphify path "<A>" "<B>"`, `graphify explain "<concept>"`.
- After changing code, run `graphify update .` (AST only, no API cost). After changing docs or SCSS, run `/graphify . --update` in Claude Code so their semantic extraction is refreshed. Git hooks already rebuild code nodes after each commit and checkout.
- Never put secrets, hostnames, SSH details or credentials into the graph.

## GitHub and deployment handoff
- Read `docs/DEPLOYMENT.md` for the repository remote, SSH connection, exact deployment path and reusable command.
- When the owner says "deploy", run the saved deployment workflow; they do not need to type the PowerShell command. Verify the intended changes, commit that snapshot, push it, run `powershell -NoProfile -File scripts/deploy.ps1`, and verify the live beta headers and page. Never include unrelated work from another session.
- These settings apply to Claude, Codex and other AI sessions working in this folder. A user request to push or deploy explicitly authorizes that operation despite the default delegated-task restrictions below.
- Never copy private keys, passwords or credential contents into this repository. Use the existing external SSH identity referenced by the deployment settings.
- Do not deploy unrelated uncommitted work from another session. The deploy script publishes committed website files only and rejects uncommitted changes in those paths.

## Working rules for delegated tasks
- Work only on the files listed in the task's `Allowed paths` / `Files:`. If another file must change, stop and say so in your result.
- You work in a Git worktree on your own branch. Do not merge, rebase, push, deploy or touch other branches.
- No database writes, WP-CLI writes, destructive commands or network installs unless the task allows them.
- Never print or store secrets. `wp-config.php`, `.env` files and credential stores are off-limits.
- Never decide business rules (prices, stock, policies, payment or shipping methods).
- End with a short result: files changed, what was verified (commands and outcomes), what was not verified, open questions. Do not claim a check passed unless you ran it.
- Keep it simple: smallest complete solution; reuse existing helpers before adding new ones.
