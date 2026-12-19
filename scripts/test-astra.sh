#!/usr/bin/env bash
# Offline self-check for scripts/astra.sh: a fake `codex` on PATH simulates success, a usage-limit
# error and a long run, so failover, gating, usage parsing and cancel are tested without spending tokens.
# Run: bash scripts/test-astra.sh   (uses a temporary collaboration directory; real state is untouched)
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
R="$ROOT/scripts/astra.sh"
T="$(mktemp -d)"; fail=0; trap 'rm -rf "$T"' EXIT
export ASTRA_COLLAB_DIR="$T/collab"; C="$ASTRA_COLLAB_DIR"

mkdir -p "$T/bin"
cat > "$T/bin/codex" <<'EOF'
#!/usr/bin/env bash
cat > /dev/null
case "${FAKE_MODE:-ok}" in
  ok)    echo '{"type":"thread.started","thread_id":"11111111-2222-3333-4444-555555555555"}'
         echo '{"type":"item.completed","item":{"type":"agent_message","text":"DONE"}}'
         echo '{"type":"turn.completed","usage":{"input_tokens":1000,"cached_input_tokens":800,"output_tokens":20,"reasoning_output_tokens":5}}'
         for a in "$@"; do [ "$prev" = "-o" ] && echo DONE > "$a"; prev="$a"; done; exit 0 ;;
  quota) echo '{"type":"error","message":"{\"type\":\"usage_limit_reached\",\"resets_at\":4102444800}"}'; exit 1 ;;
  toolquota) echo '{"type":"item.completed","item":{"type":"command_execution","aggregated_output":"quota 429 usage_limit_reached"}}'
         echo '{"type":"turn.failed","error":{"message":"model crashed"}}'; exit 1 ;;
  slow)  sleep 60; exit 0 ;;
esac
EOF
chmod +x "$T/bin/codex"; export PATH="$T/bin:$PATH"
echo hi > "$T/p.md"
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1 (got $2, want $3)"; fail=1; fi; }

FAKE_MODE=ok bash "$R" run selftest-ok review low "$T" "$T/p.md" >/dev/null; check "success exit" $? 0
check "result collected" "$(cat "$C/runs/selftest-ok/result.md" 2>/dev/null)" DONE
check "thread id recorded" "$(cat "$C/runs/selftest-ok/thread_id" 2>/dev/null)" 11111111-2222-3333-4444-555555555555
check "usage parsed (uncached)" "$(tail -1 "$C/usage.tsv" | cut -f6-10 | tr '\t' ' ')" "1000 800 200 20 5"

FAKE_MODE=ok bash "$R" resume selftest-ok low "$T/p.md" >/dev/null; check "resume exit" $? 0

FAKE_MODE=quota bash "$R" run selftest-quota review low "$T" "$T/p.md" >/dev/null 2>&1; check "quota exit" $? 75
. "$C/state.env"; check "state recorded" "$ASTRA_STATE" QUOTA_EXHAUSTED; check "reset recorded" "$RESET_AT" 4102444800

FAKE_MODE=ok bash "$R" run selftest-gated review low "$T" "$T/p.md" >/dev/null 2>&1; check "gate blocks call" $? 75
check "gated call made no run" "$([ -d "$C/runs/selftest-gated" ] && echo yes || echo no)" no

rm -f "$C/state.env"
FAKE_MODE=toolquota bash "$R" run selftest-toolquota review low "$T" "$T/p.md" >/dev/null 2>&1; check "tool output never blocks (exit)" $? 1
check "tool output never blocks (state)" "$([ -f "$C/state.env" ] && echo blocked || echo clear)" clear
check "resume with missing prompt refused" "$(FAKE_MODE=ok bash "$R" resume selftest-ok low "$T/nope.md" >/dev/null 2>&1; echo $?)" 2

FAKE_MODE=slow bash "$R" run selftest-slow review low "$T" "$T/p.md" >/dev/null 2>&1 & bg=$!
for i in 1 2 3 4 5 6 7 8 9 10; do [ -f "$C/runs/selftest-slow/pid" ] && break; sleep 0.5; done
bash "$R" cancel selftest-slow >/dev/null; wait "$bg"; check "cancel exit" $? 130

exit $fail
