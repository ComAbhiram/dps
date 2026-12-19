#!/usr/bin/env bash
# astra.sh — project-local runner for delegating work to GPT-6 Astra via Codex CLI.
#
# Usage:
#   scripts/astra.sh run    <task-id> <review|impl> <low|medium|high> <workdir> <prompt-file>
#   scripts/astra.sh resume <task-id> <low|medium|high> <prompt-file>   # follow-up in the same Astra session
#   scripts/astra.sh cancel <task-id>
#   scripts/astra.sh status                                            # availability state + last runs
#   scripts/astra.sh usage                                             # token totals from the usage log
#
# Exit codes: 0 ok | 1 failed | 2 bad usage | 75 Astra unavailable (quota/rate limit) | 130 cancelled
#
# Every run writes .collaboration/runs/<task-id>/ (prompt, events.jsonl, result.md, stderr.log, meta)
# and appends one row to .collaboration/usage.tsv. Quota errors set state in .collaboration/state.env;
# while the recorded reset time is in the future the runner refuses to call Astra (exit 75).
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COLLAB="${ASTRA_COLLAB_DIR:-$ROOT/.collaboration}"   # override only for the self-test
RUNS="$COLLAB/runs"
STATE="$COLLAB/state.env"
USAGE="$COLLAB/usage.tsv"
MODEL="${ASTRA_MODEL:-gpt-6-astra}"
mkdir -p "$RUNS"
[ -f "$USAGE" ] || printf 'utc\ttask\tkind\teffort\texit\tinput\tcached\tuncached\toutput\treasoning\tseconds\n' > "$USAGE"

die() { echo "astra.sh: $*" >&2; exit 2; }
now() { date -u +%s; }
iso() { date -u -d "@$1" +%Y-%m-%dT%H:%MZ 2>/dev/null || echo "$1"; }

# Lean invocation: ignore the user's global config (plugins, MCP servers) and drop skill instructions
# and unneeded features for this call only. The Windows sandbox mode from the global config is
# restated because --ignore-user-config drops it (without it every shell command is rejected).
# Measured 2026-12-17: ~11.4k input tokens vs ~21.4k default.
LEAN=( --skip-git-repo-check --ignore-user-config -m "$MODEL"
       -c skills.include_instructions=false -c windows.sandbox="unelevated"
       --disable plugins --disable apps --disable browser_use --disable browser_use_external
       --disable computer_use --disable image_generation --disable fast_mode --disable multi_agent
       --disable goals --disable in_app_browser --disable remote_plugin --disable tool_suggest
       --disable personality --json )

load_state() { ASTRA_STATE=AVAILABLE; RESET_AT=0; REASON=""; [ -f "$STATE" ] && . "$STATE"; }
# ponytail: no cross-process lock on state; Claude starts runs one at a time. Blocks only ever extend.
block() { # $1 state, $2 reset epoch, $3 reason — never shortens an unexpired block
  load_state; local r="$2"; [ "$RESET_AT" -gt "$r" ] && [ "$ASTRA_STATE" != AVAILABLE ] && [ "$ASTRA_STATE" != RECOVERY ] && r="$RESET_AT"
  save_state "$1" "$r" "$3"; }
save_state() { # atomic replace, so a reader never sees a half-written file
  printf 'ASTRA_STATE=%s\nRESET_AT=%s\nREASON=%q\nUPDATED=%s\n' "$1" "$2" "$3" "$(now)" > "$STATE.$$" && mv -f "$STATE.$$" "$STATE"; }

gate() {
  load_state
  case "$ASTRA_STATE" in
    QUOTA_EXHAUSTED|RATE_LIMITED)
      if [ "$RESET_AT" -gt "$(now)" ]; then
        echo "astra.sh: Astra $ASTRA_STATE until $(iso "$RESET_AT") — not called. Claude-only fallback." >&2; exit 75
      fi
      save_state RECOVERY 0 "reset time passed; next call is the availability check" ;;
    TEMPORARILY_UNAVAILABLE)
      if [ "$RESET_AT" -gt "$(now)" ]; then
        echo "astra.sh: Astra unavailable until $(iso "$RESET_AT") — not called." >&2; exit 75
      fi ;;
  esac
}

# Mode budgets (.collaboration/mode.env). Exact subscription usage is not available through a supported
# non-interactive interface, so the budget is an invocation count over a rolling 5-hour window taken from
# usage.tsv. ASTRA_OVERRIDE=1 bypasses it; Claude sets that only when the owner approves.
budget() { # $1 effort -> prints the effort to use, or exits 75 when over budget
  local mode=economy runs=2 par=1 cap=medium MODE=economy COLLABORATION=enabled
  [ -f "$COLLAB/mode.env" ] && . "$COLLAB/mode.env" && mode="${MODE:-economy}"
  # Disabled collaboration is absolute: no override, no call (collab.sh disable sets this).
  [ "$COLLABORATION" = disabled ] && { echo "astra.sh: collaboration disabled for this project — not called. Claude continues." >&2; exit 75; }
  case "$mode" in balanced) runs=4 par=2 cap=high ;; performance) runs=8 par=2 cap=high ;; esac
  local since used active; since=$(date -u -d "@$(( $(now) - 18000 ))" +%FT%TZ)
  used=$(awk -F'\t' -v s="$since" 'NR>1 && $1>=s && $2 !~ /^selftest/' "$USAGE" | wc -l)
  active=$(find "$RUNS" -maxdepth 1 -name '.*.lock' 2>/dev/null | wc -l)
  if [ "${ASTRA_OVERRIDE:-0}" != 1 ]; then
    [ "$used" -ge "$runs" ] && { echo "astra.sh: $mode budget reached ($used/$runs runs in 5 h) — not called. Claude continues." >&2; exit 75; }
    [ "$active" -ge "$par" ] && { echo "astra.sh: $mode allows $par parallel run(s) — not called." >&2; exit 75; }
  fi
  if [ "$cap" = medium ] && [ "$1" = high ]; then echo "astra.sh: $mode caps effort at medium." >&2; echo medium; else echo "$1"; fi
}
# Short context rules prepended to every prompt (measured 2026-12-17: whole-file reads of HTML pages and
# standards documents made up most of the ~390k characters of tool output in each failed package run).
with_rules() { cat "$COLLAB/prompts/_rules.md" "$1" 2>/dev/null || cat "$1"; }

# Extract usage numbers from the JSONL event stream (sums every turn.completed).
usage_of() {
  awk -F'"usage":' '/"turn.completed"/{print $2}' "$1" | awk '
    { for (k in v) v[k]=0
      n=split($0,a,/[{},]/); for(i=1;i<=n;i++){ split(a[i],kv,":"); gsub(/"/,"",kv[1]); v[kv[1]]=kv[2]+0 }
      I+=v["input_tokens"]; C+=v["cached_input_tokens"]; O+=v["output_tokens"]; R+=v["reasoning_output_tokens"] }
    END { printf "%d\t%d\t%d\t%d\t%d", I, C, I-C, O, R }'
}

classify_failure() { # $1 run dir; sets state when the failure is availability-related
  local d="$1" text reset
  # Only Codex's own error events and its non-tool log lines are inspected. Tool output and agent text
  # (which may quote "quota" or "429" from project files) must never block Astra.
  text="$(grep -E '"type":"(error|turn\.failed)"' "$d/events.jsonl" 2>/dev/null; grep -v 'tools::' "$d/stderr.log" 2>/dev/null)"
  if grep -qiE 'usage_limit_reached|hit your usage limit' <<<"$text"; then
    reset="$(grep -oE 'resets_at\\?"?:[0-9]+' <<<"$text" | head -1 | grep -oE '[0-9]+$')"
    if [ -z "$reset" ]; then
      local when; when="$(grep -oE 'try again at [^.]+' <<<"$text" | head -1 | sed 's/try again at //')"
      [ -n "$when" ] && reset="$(date -u -d "$(sed -E 's/(st|nd|rd|th),/,/' <<<"$when")" +%s 2>/dev/null || true)"
    fi
    [ -n "$reset" ] || reset=$(( $(now) + 3600 ))   # unknown reset: back off 1h, then one check at a checkpoint
    block QUOTA_EXHAUSTED "$reset" "usage limit reached"; echo "QUOTA_EXHAUSTED until $(iso "$reset")" > "$d/availability"; return 75
  fi
  if grep -qiE 'rate_limit_exceeded|rate limit reached|429 Too Many Requests' <<<"$text"; then
    block RATE_LIMITED $(( $(now) + 900 )) "rate limited"; echo "RATE_LIMITED" > "$d/availability"; return 75
  fi
  if grep -qiE 'stream disconnected|error sending request|connection (refused|reset)|503 Service Unavailable|502 Bad Gateway' <<<"$text"; then
    block TEMPORARILY_UNAVAILABLE $(( $(now) + 600 )) "network/service error"; echo "TEMPORARILY_UNAVAILABLE" > "$d/availability"; return 75
  fi
  return 1
}

execute() { # $1 dir, $2 kind, $3 effort, rest = codex args (prompt arrives on stdin)
  local d="$1" kind="$2" effort="$3"; shift 3
  local t0 rc; t0=$(now)
  ( codex "$@" < "$d/prompt.md" > "$d/events.jsonl" 2> "$d/stderr.log" ) &
  local pid=$!
  echo "$pid" > "$d/pid"; cat "/proc/$pid/winpid" > "$d/winpid" 2>/dev/null || true
  wait "$pid"; rc=$?
  rm -f "$d/pid" "$d/winpid"
  [ -f "$d/cancelled" ] && rc=130
  local tid; tid="$(grep -o '"thread_id":"[^"]*"' "$d/events.jsonl" | head -1 | cut -d'"' -f4)"
  [ -n "$tid" ] && echo "$tid" > "$d/thread_id"
  if [ "$rc" -eq 0 ] && grep -q '"type":"turn.failed"\|"type":"error"' "$d/events.jsonl" && ! grep -q '"turn.completed"' "$d/events.jsonl"; then rc=1; fi
  if [ "$rc" -ne 0 ] && [ "$rc" -ne 130 ]; then classify_failure "$d"; rc=$?; fi
  # a success clears the state, but never an unexpired block recorded by another run meanwhile
  if [ "$rc" -eq 0 ]; then load_state
    if [ "$ASTRA_STATE" != AVAILABLE ] && [ "$RESET_AT" -le "$(now)" ]; then save_state AVAILABLE 0 "last call succeeded"; fi; fi
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$(date -u +%FT%TZ)" "$(basename "$d")" "$kind" "$effort" "$rc" \
    "$(usage_of "$d/events.jsonl")" "$(( $(now) - t0 ))" >> "$USAGE"
  echo "exit=$rc" > "$d/meta"
  echo "astra.sh: task $(basename "$d") finished, exit $rc, result: $d/result.md"
  return "$rc"
}

lock() { mkdir "$RUNS/.$1.lock" 2>/dev/null || die "task $1 is already running"; trap 'rmdir "$RUNS/.'"$1"'.lock" 2>/dev/null' EXIT; }

cmd="${1:-}"; shift || true
case "$cmd" in
  run)
    [ $# -eq 5 ] || die "run <task-id> <review|impl> <low|medium|high> <workdir> <prompt-file>"
    task="$1" kind="$2" effort="$3" work="$4" prompt="$5"
    [[ "$task" =~ ^[A-Za-z0-9._-]+$ ]] || die "task-id must be [A-Za-z0-9._-]"
    case "$kind" in review) sb=read-only ;; impl) sb=workspace-write ;; *) die "kind must be review|impl" ;; esac
    case "$effort" in low|medium|high) ;; *) die "effort must be low|medium|high" ;; esac
    [ -d "$work" ] || die "workdir not found: $work"; [ -f "$prompt" ] || die "prompt file not found: $prompt"
    gate; effort=$(budget "$effort") || exit 75
    d="$RUNS/$task"; lock "$task"
    mkdir -p "$d"; rm -f "$d/cancelled" "$d/result.md" "$d/availability"; with_rules "$prompt" > "$d/prompt.md" || die "cannot copy prompt"
    execute "$d" "$kind" "$effort" exec "${LEAN[@]}" -c model_reasoning_effort="$effort" -s "$sb" -C "$work" -o "$d/result.md" - ;;
  resume)
    [ $# -eq 3 ] || die "resume <task-id> <low|medium|high> <prompt-file>"
    task="$1" effort="$2" prompt="$3"; d="$RUNS/$task"
    [ -f "$d/thread_id" ] || die "no recorded Astra session for task $task"
    [ -f "$prompt" ] || die "prompt file not found: $prompt"
    gate; effort=$(budget "$effort") || exit 75; lock "$task"   # budget before lock, or the run counts itself as parallel
    rm -f "$d/cancelled" "$d/result.md" "$d/availability"; cp "$prompt" "$d/prompt.md" || die "cannot copy prompt"
    # sandbox and workdir are inherited from the original session
    execute "$d" resume "$effort" exec resume "${LEAN[@]}" -c model_reasoning_effort="$effort" -o "$d/result.md" "$(cat "$d/thread_id")" - ;;
  cancel)
    [ $# -eq 1 ] || die "cancel <task-id>"; d="$RUNS/$1"
    [ -f "$d/pid" ] || { echo "astra.sh: task $1 is not running"; exit 1; }
    pid="$(cat "$d/pid" 2>/dev/null)"; winpid="$(cat "$d/winpid" 2>/dev/null)"
    touch "$d/cancelled"
    # taskkill /T ends the whole Windows process tree (node wrapper + native codex.exe)
    if [ -n "$winpid" ]; then
      taskkill //PID "$winpid" //T //F >/dev/null 2>&1 || { tasklist //FI "PID eq $winpid" 2>/dev/null | grep -q "$winpid" && { echo "astra.sh: taskkill failed for task $1" >&2; exit 1; }; }
    fi
    [ -n "$pid" ] && kill "$pid" 2>/dev/null
    for i in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
    if kill -0 "$pid" 2>/dev/null; then echo "astra.sh: task $1 still running after cancel" >&2; exit 1; fi
    echo "astra.sh: task $1 cancelled" ;;
  status)
    load_state; echo "state=$ASTRA_STATE reset=$( [ "$RESET_AT" -gt 0 ] && iso "$RESET_AT" || echo none) reason=${REASON:-}"
    for d in "$RUNS"/*/; do [ -d "$d" ] || continue; t=$(basename "$d")
      if [ -f "$d/pid" ]; then echo "  $t RUNNING"; else echo "  $t $(cat "$d/meta" 2>/dev/null || echo unknown)"; fi; done ;;
  usage)
    column -t -s $'\t' "$USAGE" 2>/dev/null || cat "$USAGE"
    awk -F'\t' 'NR>1{i+=$6;c+=$7;u+=$8;o+=$9;r+=$10;n++} END{printf "TOTAL calls=%d input=%d cached=%d uncached=%d output=%d reasoning=%d\n",n,i,c,u,o,r}' "$USAGE" ;;
  *) sed -n '2,15p' "$0"; exit 2 ;;
esac
