# Claude–Astra collaboration (this project)

Installed from the Website Engineering System skill `skills/claude-astra-collaboration/` (see its `SKILL.md` for policies, recovery and limits). Claude Code orchestrates; Astra (Codex CLI) takes grouped work packages and targeted reviews. Shared agent rules: `/AGENTS.md`.

## Files
| File | Purpose | In Git |
|---|---|---|
| `mode.env` | `COLLABORATION` (enabled/disabled) and `MODE` (economy/balanced/performance) | yes |
| `TASK_BOARD.md` | Work packages, owner, allowed paths, status | yes |
| `COLLABORATION_STATUS.md` | Availability history, interruptions, reviews, usage totals | yes |
| `ASTRA_HANDOFF.md` | Work-package prompt template | yes |
| `prompts/_rules.md` | Context rules prepended to every Astra prompt | yes |
| `queue/TEMPLATE.md` | Required sections of a fallback task | yes |
| `runs/`, `state.env`, `usage.tsv`, `worktrees/`, `fallback.env`, queue runtime files | Runtime state | no |

## Commands (Git Bash, from the project root; in Claude Code prefix with `! `)
```
bash scripts/astra.sh run    <task-id> review|impl low|medium|high <workdir> <prompt-file>
bash scripts/astra.sh resume <task-id> low|medium|high <prompt-file>
bash scripts/astra.sh cancel <task-id> | status | usage
bash scripts/fallback.sh status | enable | disable | start | stop | pause | resume
bash scripts/fallback.sh trigger limit|idle | claude-limited [minutes] | claude-back | done <task-id>
bash scripts/test-astra.sh ; bash scripts/test-fallback.sh      # offline self-tests, no model calls
```
Exit 75 from `astra.sh` means Astra is unavailable, over budget or disabled: Claude continues alone.
