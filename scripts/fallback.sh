#!/usr/bin/env bash
# Fallback scheduler: lets Astra run pre-approved, independent tasks from the queue while Claude is
# unavailable. Deterministic; no AI decides anything here. Claude stays the orchestrator and reviews
# and merges everything Astra produces.
#
#   scripts/fallback.sh enable | disable      allow / forbid fallback runs (default: disabled)
#   scripts/fallback.sh pause  | resume       hold / release the queue without disabling
#   scripts/fallback.sh trigger limit|idle    limit (default): run only while Claude is marked limited;
#                                             idle: also run after FALLBACK_IDLE_MIN minutes of no Claude activity
#   scripts/fallback.sh claude-limited [min]  mark Claude unavailable now (optional: for <min> minutes)
#   scripts/fallback.sh claude-back           clear that mark (Claude is working again)
#   scripts/fallback.sh status                states, queue, budget, background process
#   scripts/fallback.sh tick                  one scheduling step (what the background loop runs)
#   scripts/fallback.sh start | stop          start / stop the background loop (this project only)
#   scripts/fallback.sh done <task-id>        Claude: mark a reviewed task merged
#
# Queue: .collaboration/queue/{ready,running,review,failed,done}/<task-id>.md
#   ready   : approved, waiting        running : claimed by a run (atomic rename = lock)
#   review  : finished, committed on branch fallback/<id>, waiting for Claude
#   failed  : error or touched files outside its list; work kept on its branch
#
# Claude counts as unavailable when it is marked limited. Only in trigger mode "idle" does inactivity count
# too: none of its session transcripts for this project changed for FALLBACK_IDLE_MIN minutes (default 20).
# Idle cannot tell a usage limit from Claude simply not being used, so it is off by default.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO="${FALLBACK_REPO:-$ROOT}"                               # overrides exist for the self-test only
COLLAB="${ASTRA_COLLAB_DIR:-$ROOT/.collaboration}"
Q="$COLLAB/queue"
CONF="$COLLAB/fallback.env"
ASTRA="${FALLBACK_ASTRA:-$ROOT/scripts/astra.sh}"
# Claude Code keeps a project's transcripts in ~/.claude/projects/<project path with every non-alphanumeric
# character replaced by '-'>. Add more folders (colon-separated) in FALLBACK_TRANSCRIPTS if the project is
# also opened from another path.
TRANSCRIPTS="${FALLBACK_TRANSCRIPTS:-$HOME/.claude/projects/$( (cygpath -w "$ROOT" 2>/dev/null || echo "$ROOT") | sed 's/[^A-Za-z0-9]/-/g')}"
BASE="${FALLBACK_BASE:-main}"                                # branch fallback work starts from
IDLE_MIN="${FALLBACK_IDLE_MIN:-20}"
INTERVAL="${FALLBACK_INTERVAL:-600}"
REQUIRED=( "Id:" "Approved: yes" "Depends:" "Files:" "## Objective" "## Standards" "## Acceptance" "## Testing" "## Restrictions" "## Deliverables" )

mkdir -p "$Q"/{ready,running,review,failed,done}
now() { date -u +%s; }
log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >> "$Q/fallback.log"; echo "$*"; }
conf() { FALLBACK=disabled; PAUSED=no; TRIGGER=limit; CLAUDE_LIMITED_UNTIL=0; LOOP_PID=""; [ -f "$CONF" ] && . "$CONF"; }
save() { printf 'FALLBACK=%s\nPAUSED=%s\nTRIGGER=%s\nCLAUDE_LIMITED_UNTIL=%s\nLOOP_PID=%s\n' "$FALLBACK" "$PAUSED" "$TRIGGER" "$CLAUDE_LIMITED_UNTIL" "$LOOP_PID" > "$CONF.$$" && mv -f "$CONF.$$" "$CONF"; }
collab_disabled() { grep -q '^COLLABORATION=disabled' "$COLLAB/mode.env" 2>/dev/null; }
field() { sed -n "s/^$1:[[:space:]]*//p" "$2" | head -1; }

claude_available() { # 0 = available (fallback must not run)
  conf; [ "$CLAUDE_LIMITED_UNTIL" -gt "$(now)" ] && return 1
  [ "$TRIGGER" = idle ] || return 0
  local newest=0 dir t
  IFS=':' read -ra dirs <<<"$TRANSCRIPTS"
  for dir in "${dirs[@]}"; do
    t=$(find "$dir" -maxdepth 1 -name '*.jsonl' -printf '%T@\n' 2>/dev/null | sort -n | tail -1 | cut -d. -f1)
    [ -n "$t" ] && [ "$t" -gt "$newest" ] && newest=$t
  done
  [ $(( $(now) - newest )) -lt $(( IDLE_MIN * 60 )) ]
}

valid_task() { local f="$1" r; for r in "${REQUIRED[@]}"; do grep -q "^$r" "$f" || { echo "missing '$r'"; return 1; }; done; }
deps_done() { local d; for d in $(field Depends "$1" | tr ',' ' '); do [ "$d" = none ] && continue; [ -f "$Q/done/$d.md" ] || return 1; done; }

# Changed files must match the task's Files list (exact paths, or folder prefixes ending in /).
outside_files() {
  local wt="$1" task="$2" allowed f ok a
  allowed=$(field Files "$task" | tr ',' '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | grep -v '^$')
  git -C "$wt" status --porcelain --untracked-files=all | cut -c4- | while read -r f; do
    ok=no; while read -r a; do case "$f" in "$a"|"$a"*) [ "${a%/}" != "$a" ] || [ "$f" = "$a" ] && ok=yes ;; esac; done <<<"$allowed"
    [ "$ok" = yes ] || echo "$f"
  done
}

tick() {
  conf
  [ "$FALLBACK" = enabled ] || { echo "fallback disabled"; return 0; }
  collab_disabled && { echo "collaboration disabled"; return 0; }
  [ "$PAUSED" = no ] || { echo "paused"; return 0; }
  claude_available && { echo "Claude active; nothing to do"; return 0; }
  ls "$Q/running/"*.md >/dev/null 2>&1 && { echo "a task is already running"; return 0; }
  local task id f
  for f in "$Q/ready/"*.md; do
    [ -f "$f" ] || continue
    if ! why=$(valid_task "$f"); then log "skip $(basename "$f" .md): $why"; continue; fi
    deps_done "$f" || continue
    task="$f"; break
  done
  [ -n "${task:-}" ] || { echo "no runnable task"; return 0; }
  id=$(basename "$task" .md)
  mv "$task" "$Q/running/$id.md" 2>/dev/null || { echo "claimed elsewhere"; return 0; }   # rename is the lock
  task="$Q/running/$id.md"
  local wt="$COLLAB/worktrees/fb-$id" branch="fallback/$id"
  if [ ! -d "$wt" ]; then
    git -C "$REPO" worktree add -q -b "$branch" "$wt" "$BASE" 2>/dev/null || git -C "$REPO" worktree add -q "$wt" "$branch" \
      || { log "$id: cannot create worktree"; mv "$task" "$Q/failed/$id.md"; return 1; }
  fi
  log "$id: starting Astra in $wt"
  "$ASTRA" run "fb-$id" impl medium "$wt" "$task"; local rc=$?
  local stray; stray=$(outside_files "$wt" "$task")
  if [ -n "$(git -C "$wt" status --porcelain)" ]; then
    git -C "$wt" add -A && git -C "$wt" -c user.name="Astra (fallback)" -c user.email="astra@localhost" \
      commit -q -m "fallback: $id (unreviewed, exit $rc)" || true
  fi
  if [ "$rc" -eq 75 ]; then
    if [ -n "$(git -C "$wt" log "$BASE..HEAD" --oneline 2>/dev/null)" ]; then
      log "$id: Astra unavailable mid-task; partial work kept on $branch for Claude"; mv "$task" "$Q/review/$id.md"
    else
      log "$id: Astra unavailable or over budget; task returned to ready"; mv "$task" "$Q/ready/$id.md"
    fi
    return 75
  fi
  if [ -n "$stray" ]; then log "$id: changed files outside its list: $(echo $stray)"; mv "$task" "$Q/failed/$id.md"; return 1; fi
  if [ "$rc" -ne 0 ]; then log "$id: Astra exit $rc; work kept on $branch"; mv "$task" "$Q/failed/$id.md"; return 1; fi
  log "$id: finished; waiting for Claude's review on $branch"; mv "$task" "$Q/review/$id.md"
}

status() {
  conf; local s
  claude_available && s=active || s=unavailable
  echo "fallback=$FALLBACK trigger=$TRIGGER paused=$PAUSED claude=$s"
  grep -h '^ASTRA_STATE\|^RESET_AT' "$COLLAB/state.env" 2>/dev/null | tr '\n' ' '; echo
  [ -f "$COLLAB/mode.env" ] && grep -h '^MODE\|^COLLABORATION' "$COLLAB/mode.env" | tr '\n' ' ' && echo
  local d; for d in ready running review failed done; do printf '%-8s %s\n' "$d" "$(ls "$Q/$d" 2>/dev/null | sed 's/\.md$//' | tr '\n' ' ')"; done
  if [ -n "$LOOP_PID" ] && tasklist //FI "PID eq $LOOP_PID" 2>/dev/null | grep -q "$LOOP_PID"; then echo "background loop: running (pid $LOOP_PID)"; else echo "background loop: stopped"; fi
}

cmd="${1:-status}"; shift || true
case "$cmd" in
  enable|disable) conf; FALLBACK="${cmd}d"; save; echo "fallback $FALLBACK" ;;
  trigger) case "${1:-}" in limit|idle) conf; TRIGGER="$1"; save; echo "trigger $TRIGGER" ;; *) echo "trigger limit|idle"; exit 2 ;; esac ;;
  pause)  conf; PAUSED=yes; save; echo paused ;;
  resume) conf; PAUSED=no; save; echo resumed ;;
  claude-limited) conf; CLAUDE_LIMITED_UNTIL=$(( $(now) + ${1:-300} * 60 )); save; echo "Claude marked unavailable" ;;
  claude-back) conf; CLAUDE_LIMITED_UNTIL=0; save; echo "Claude marked available" ;;
  status) status ;;
  tick)   tick ;;
  loop)   while :; do conf; [ "$FALLBACK" = enabled ] && ! collab_disabled || exit 0; tick; [ $? -eq 75 ] && sleep 1800; sleep "$INTERVAL"; done ;;
  start)
    conf; [ "$FALLBACK" = enabled ] || { echo "enable fallback first"; exit 1; }
    collab_disabled && { echo "collaboration is disabled for this project"; exit 1; }
    # Detached hidden process for this project only; it ends at sign-out or reboot (no startup task).
    powershell -NoProfile -Command "(Start-Process -WindowStyle Hidden -PassThru -FilePath '$(cygpath -w "$(command -v bash)")' -WorkingDirectory '$(cygpath -w "$ROOT")' -ArgumentList '\"$(cygpath -w "$ROOT/scripts/fallback.sh")\" loop' -RedirectStandardOutput '$(cygpath -w "$Q/loop.out")' -RedirectStandardError '$(cygpath -w "$Q/loop.err")').Id" > "$Q/loop.pid" 2>&1 < /dev/null   # file, not a pipe: the loop inherits the handle
    LOOP_PID=$(tr -dc '0-9' < "$Q/loop.pid")
    save; echo "background loop started (pid $LOOP_PID)" ;;
  stop)
    conf; [ -n "$LOOP_PID" ] && taskkill //T //F //PID "$LOOP_PID" >/dev/null 2>&1
    # also any loop of this project started another way (matched on this script's own path)
    powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -like '*$(cygpath -w "$ROOT/scripts/fallback.sh")*loop*' -and \$_.Name -eq 'bash.exe' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force }" < /dev/null > /dev/null 2>&1
    for p in "$COLLAB"/runs/fb-*/winpid; do [ -f "$p" ] && taskkill //T //F //PID "$(cat "$p")" >/dev/null 2>&1; done
    for f in "$Q/running/"*.md; do [ -f "$f" ] && mv "$f" "$Q/ready/"; done
    LOOP_PID=""; save; echo "stopped; any interrupted task is back in ready (its branch keeps partial work)" ;;
  done) [ -f "$Q/review/$1.md" ] && mv "$Q/review/$1.md" "$Q/done/" && echo "$1 done" || { echo "no task $1 in review"; exit 1; } ;;
  *) sed -n '2,25p' "$0"; exit 2 ;;
esac
