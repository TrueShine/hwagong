#!/bin/sh
# setup.sh checks. Run from the repo root: sh tests/setup.test.sh
set -u
ROOT=$(pwd); S="$ROOT/plugin/skills/hwagong/scripts/setup.sh"; fail=0
ok() { echo "ok - $1"; }; no() { echo "not ok - $1"; fail=1; }

# 1. HWAGONG_HOME pointing at this repo is used as it is
last=$(HWAGONG_HOME="$ROOT" sh "$S" 2>/dev/null | tail -1)
[ "$last" = "LIB=$ROOT" ] && ok "HWAGONG_HOME is used" || no "HWAGONG_HOME is used (got: $last)"

# 2. deps is idempotent: the second run installs nothing and is fast
HWAGONG_HOME="$ROOT" sh "$S" deps >/dev/null 2>&1 && ok "deps runs" || no "deps runs"
t0=$(date +%s); out=$(HWAGONG_HOME="$ROOT" sh "$S" deps 2>&1); c2=$?; t1=$(date +%s)
[ $c2 -eq 0 ] && ok "second deps run exits 0" || no "second deps run exits 0"
echo "$out" | grep -qiE "added [0-9]+ packages|Installed [0-9]+ package" && no "second deps run reinstalled" || ok "second deps run reinstalls nothing"
[ $((t1 - t0)) -le 10 ] && ok "second deps run took $((t1 - t0))s" || no "second deps run took $((t1 - t0))s (> 10s)"

# 3. a non-empty folder that is not hwagong is refused
other=$(mktemp -d); echo x > "$other/x.txt"
out=$(HWAGONG_HOME="$other" sh "$S" 2>&1); code=$?
[ $code -eq 1 ] && echo "$out" | grep -q "hwagong 저장소가 아닙니다" && ok "foreign folder refused" || no "foreign folder refused (code $code: $out)"
rm -rf "$other"

# 4. plugin wiring
grep -q '"source": "./plugin"' .claude-plugin/marketplace.json && ok "marketplace points at ./plugin" || no "marketplace points at ./plugin"
grep -q '^name: hwagong$' plugin/skills/hwagong/SKILL.md && ok "SKILL.md name" || no "SKILL.md name"
exit $fail
