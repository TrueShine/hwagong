#!/bin/sh
# Exercise the real bootstrap against a temporary local remote, with no downloads.
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd -P)
S="$ROOT/plugin/skills/hwagong/scripts/setup.sh"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
tmp=$(pwd -P)
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_ALLOW_PROTOCOL=file
export GIT_AUTHOR_NAME=Test GIT_COMMITTER_NAME=Test GIT_AUTHOR_EMAIL=test@example.org GIT_COMMITTER_EMAIL=test@example.org
git init -q -b main source
mkdir -p source/core/render source/plugin/skills/hwagong
touch source/core/render/still.mjs source/plugin/skills/hwagong/SKILL.md
touch source/package.json source/package-lock.json source/requirements.txt source/requirements-voice.txt
printf '.venv/\nnode_modules/\n' > source/.gitignore
git -C source add .
git -C source commit -qm initial
export HWAGONG_REPO="file://$tmp/source"
export HWAGONG_HOME="$tmp/설치 폴더"
setup() { sh "$S" "$@"; }
fail=0
check() { "$@" || { echo "not ok - $*"; fail=1; }; }

if setup depps > log 2>&1; then echo 'not ok - unknown command accepted'; fail=1; fi
check test ! -e "$HWAGONG_HOME"
if HWAGONG_HOME="$tmp/bad-tier" sh "$S" deps invalid > log 2>&1; then echo 'not ok - unknown tier accepted'; fail=1; fi
check test ! -e "$tmp/bad-tier"
mkdir "$tmp/empty" "$tmp/foreign"
touch "$tmp/foreign/mine"
if HWAGONG_REPO="$tmp/missing" HWAGONG_HOME="$tmp/empty" sh "$S" > log 2>&1; then exit 1; fi
check test -d "$tmp/empty"
if HWAGONG_HOME="$tmp/foreign" sh "$S" > log 2>&1; then exit 1; fi
check test -f "$tmp/foreign/mine"

setup > log
check test "$(tail -1 log)" = "LIB=$HWAGONG_HOME"
before=$(git -C "$HWAGONG_HOME" rev-parse HEAD)
git -C source commit -qm next --allow-empty
echo work > "$HWAGONG_HOME/package.json"
setup > log
check test "$(cat "$HWAGONG_HOME/package.json")" = work
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$before"
git -C "$HWAGONG_HOME" restore package.json
touch "$HWAGONG_HOME/notes"
setup > log
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$before"
rm "$HWAGONG_HOME/notes"
git -C "$HWAGONG_HOME" checkout -qb other
setup > log
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$before"
git -C "$HWAGONG_HOME" checkout -q --detach
setup > log
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$before"
git -C "$HWAGONG_HOME" checkout -q main
git -C "$HWAGONG_HOME" remote set-url origin "$tmp/unavailable"
setup > log 2>&1
check test "$(tail -1 log)" = "LIB=$HWAGONG_HOME"
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$before"
git -C "$HWAGONG_HOME" remote set-url origin "$HWAGONG_REPO"
setup > log
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$(git -C source rev-parse HEAD)"

git -C "$HWAGONG_HOME" commit -qm local --allow-empty
local_tip=$(git -C "$HWAGONG_HOME" rev-parse HEAD)
git -C source commit -qm divergent --allow-empty
setup > log
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$local_tip"
HWAGONG_HOME="$HWAGONG_HOME/core" sh "$S" > log 2>&1 && { echo 'not ok - nested foreign directory accepted'; fail=1; }
check test "$(git -C "$HWAGONG_HOME" rev-parse HEAD)" = "$local_tip"

# The stubs log package installations, while the real script computes its markers.
mkdir -p bin "$HWAGONG_HOME/.venv/bin"
cat > bin/npm <<'STUB'
#!/bin/sh
echo "npm $1" >> "$SETUP_LOG"
mkdir -p node_modules
STUB
cat > bin/node <<'STUB'
#!/bin/sh
if [ "$1" = -p ]; then echo "${TEST_NODE_MAJOR:-20}"; fi
STUB
cat > bin/uv <<'STUB'
#!/bin/sh
echo "$*" >> "$SETUP_LOG"
STUB
cat > "$HWAGONG_HOME/.venv/bin/python" <<'STUB'
#!/bin/sh
if [ "$1" = -V ]; then echo 'Python 3.12.0'; fi
STUB
chmod +x bin/* "$HWAGONG_HOME/.venv/bin/python"
export PATH="$tmp/bin:$PATH" SETUP_LOG="$tmp/installs"
touch "$SETUP_LOG"
if TEST_NODE_MAJOR=18 sh "$S" deps > log 2>&1; then echo 'not ok - unsupported Node accepted'; fail=1; fi
check test ! -s "$SETUP_LOG"
echo edited > "$HWAGONG_HOME/package-lock.json"
setup deps voice > log
check test "$(cat "$HWAGONG_HOME/package-lock.json")" = edited
check grep -qx 'npm ci' "$SETUP_LOG"
check test "$(wc -l < "$SETUP_LOG" | tr -d ' ')" = 3
cp "$SETUP_LOG" expected
setup deps voice > log
check cmp "$SETUP_LOG" expected
echo changed >> "$HWAGONG_HOME/requirements-voice.txt"
setup deps voice > log
check test "$(wc -l < "$SETUP_LOG" | tr -d ' ')" = 4
check grep -q '"source": "./plugin"' "$ROOT/.claude-plugin/marketplace.json"
check grep -q '^name: hwagong$' "$ROOT/plugin/skills/hwagong/SKILL.md"
exit "$fail"
