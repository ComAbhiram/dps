#!/usr/bin/env bash
# Self-test for scripts/fallback.sh with a simulated Astra (fake `codex`) and simulated Claude activity.
# Uses a temporary git repo and collaboration folder; calls no model. Run: bash scripts/test-fallback.sh
set -uo pipefail
[ -n "${TEST_TRACE:-}" ] && set -x
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
T=$(mktemp -d); trap 'git -C "$T/repo" worktree prune 2>/dev/null; rm -rf "$T"' EXIT
pass=0; fail=0
ok()  { if eval "$2"; then pass=$((pass+1)); echo "ok   $1"; else fail=$((fail+1)); echo "FAIL $1"; fi; }

mkdir -p "$T/repo" "$T/c/prompts" "$T/bin" "$T/claude"
git -C "$T/repo" init -q -b main && git -C "$T/repo" -c user.name=t -c user.email=t@t commit -q --allow-empty -m init
echo "MODE=economy" > "$T/c/mode.env"
# Fake codex: FAKE=ok writes the allowed file; FAKE=stray also writes outside the list; FAKE=limit fails on quota.
cat > "$T/bin/codex" <<'EOF'
#!/usr/bin/env bash
cat > /dev/null; wd=.; prev=""; for a; do [ "$prev" = "-C" ] && wd="$a"; prev="$a"; done
case "${FAKE:-ok}" in
  limit) echo '{"type":"turn.failed","error":{"message":"You have hit your usage limit. resets_at\":'$(( $(date +%s) + 3600 ))'"}}'; exit 1 ;;
  stray) echo x > "$wd/a.txt"; echo x > "$wd/outside.txt" ;;
  *)     echo x > "$wd/a.txt" ;;
esac
echo '{"type":"thread.started","thread_id":"t"}'; echo '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":0,"output_tokens":1}}'
EOF
chmod +x "$T/bin/codex"
export PATH="$T/bin:$PATH" ASTRA_COLLAB_DIR="$T/c" FALLBACK_REPO="$T/repo" FALLBACK_TRANSCRIPTS="$T/claude" FALLBACK_IDLE_MIN=20
fb() { bash "$HERE/fallback.sh" "$@"; }
task() { cat > "$T/c/queue/ready/$1.md" <<EOF
Id: $1
Approved: ${3:-yes}
Depends: ${2:-none}
Files: a.txt
## Objective
x
## Standards
x
## Acceptance
x
## Testing
x
## Restrictions
x
## Deliverables
x
EOF
}
fb status >/dev/null
task t1; task t2 t1; task t3 none no

ok "disabled by default: nothing runs" '[[ "$(fb tick 2>&1)" == *disabled* ]]'
fb enable >/dev/null
touch "$T/claude/s.jsonl"
ok "Claude active: nothing runs" '[[ "$(fb tick 2>&1)" == *"Claude active"* ]]'
touch -d "-30 minutes" "$T/claude/s.jsonl"
ok "limit-only (default): idle Claude does not trigger a run" '[[ "$(fb tick 2>&1)" == *"Claude active"* ]] && [ -f "$T/c/queue/ready/t1.md" ]'
ok "limit-only: explicit limit mark triggers" '[[ "$(fb claude-limited 1; fb status)" == *"claude=unavailable"* ]]'
fb claude-back >/dev/null
fb trigger idle >/dev/null
fb pause >/dev/null
ok "paused: nothing runs" '[[ "$(fb tick 2>&1)" == *paused* ]]'
fb resume >/dev/null
fb tick >/dev/null
ok "Claude idle: t1 runs and waits for review" '[ -f "$T/c/queue/review/t1.md" ]'
ok "work committed on branch fallback/t1, not main" 'git -C "$T/repo" log --oneline fallback/t1 | grep -q "fallback: t1" && [ -z "$(git -C "$T/repo" ls-tree main --name-only)" ]'
ok "t2 blocked until t1 is done" '[[ "$(fb tick 2>&1)" == *"no runnable task"* ]]'
ok "unapproved t3 is never run" '[ -f "$T/c/queue/ready/t3.md" ] && grep -q "skip t3" "$T/c/queue/fallback.log"'
fb done t1 >/dev/null
ok "budget: 2nd run allowed (t2)" 'fb tick >/dev/null; [ -f "$T/c/queue/review/t2.md" ]'
task t4
ok "budget: 3rd run in 5 h refused, task back in ready" 'fb tick >/dev/null; [ $? -eq 0 ] ; [ -f "$T/c/queue/ready/t4.md" ] && grep -q "over budget" "$T/c/queue/fallback.log"'
printf "utc\ttask\n" > "$T/c/usage.tsv"                                         # new 5-hour window
ok "duplicate prevention: a running task blocks the queue" 'cp "$T/c/queue/ready/t4.md" "$T/c/queue/running/t4.md"; [[ "$(fb tick 2>&1)" == *"already running"* ]]'
rm "$T/c/queue/running/t4.md"
FAKE=stray fb tick >/dev/null
ok "isolation: files outside the list send the task to failed" '[ -f "$T/c/queue/failed/t4.md" ] && grep -q "outside its list: a.txt outside.txt\|outside.txt" "$T/c/queue/fallback.log"'
printf "utc\ttask\n" > "$T/c/usage.tsv"; task t5
FAKE=limit fb tick >/dev/null
ok "Astra usage limit: task returned to ready, state blocked" '[ -f "$T/c/queue/ready/t5.md" ] && grep -q QUOTA_EXHAUSTED "$T/c/state.env"'
ok "both unavailable: no call while blocked" 'FAKE=ok fb tick >/dev/null; [ -f "$T/c/queue/ready/t5.md" ] && [ "$(grep -c . "$T/c/usage.tsv")" -le 2 ]'
sed -i "s/^RESET_AT=.*/RESET_AT=$(( $(date -u +%s) - 1 ))/" "$T/c/state.env"; printf "utc\ttask\n" > "$T/c/usage.tsv"
ok "Astra allowance recovery: next tick runs t5" 'fb tick >/dev/null; [ -f "$T/c/queue/review/t5.md" ]'
task t6; printf "utc\ttask\n" > "$T/c/usage.tsv"; mv "$T/c/queue/ready/t6.md" "$T/c/queue/running/t6.md"
ok "manual stop: interrupted task returns to ready" 'fb stop >/dev/null; [ -f "$T/c/queue/ready/t6.md" ]'
fb claude-limited 60 >/dev/null; touch "$T/claude/s.jsonl"
ok "manual mark: Claude unavailable even while its transcript is fresh" '[[ "$(fb status 2>&1)" == *"claude=unavailable"* ]]'
fb claude-back >/dev/null
ok "Claude back: fallback stands down" '[[ "$(fb tick 2>&1)" == *"Claude active"* ]]'
fb disable >/dev/null
ok "disable: nothing runs" '[[ "$(fb tick 2>&1)" == *disabled* ]]'
echo "$pass passed, $fail failed"; [ "$fail" -eq 0 ]
