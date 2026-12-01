#!/bin/sh
# hwagong skill: find or install the library, then print its path.
#   sh setup.sh                       library ready? (clone on first run, update later) → prints LIB=<path>
#   sh setup.sh deps [voice] [music]  install packages: core = Node packages, headless browser, Python core tier;
#                                     voice = edge-tts + faster-whisper; music = numba (pluck.py)
# HWAGONG_HOME = where the library lives (default: the clone you stand in, else ~/hwagong).
set -e
REPO=${HWAGONG_REPO:-https://github.com/TrueShine/hwagong.git}

usage() { echo "사용법: sh setup.sh [deps [voice] [music]]" >&2; exit 1; }
mode=${1:-}
tiers=core
if [ "$#" -gt 0 ]; then
  [ "$mode" = deps ] || usage
  shift
  for t in "$@"; do case $t in voice|music) tiers="$tiers $t" ;; *) usage ;; esac; done
fi

# 1. Which library: $HWAGONG_HOME, else the clone we are standing in, else ~/hwagong
is_lib() { [ -f "$1/core/render/still.mjs" ] && [ -f "$1/plugin/skills/hwagong/SKILL.md" ]; }
if [ -n "$HWAGONG_HOME" ]; then LIB=$HWAGONG_HOME
elif top=$(git rev-parse --show-toplevel 2>/dev/null) && is_lib "$top"; then LIB=$top
else LIB=$HOME/hwagong
fi
case "$LIB" in /*) ;; *) LIB=$(pwd)/$LIB ;; esac

if is_lib "$LIB"; then
  if [ "$(git -C "$LIB" rev-parse --show-toplevel 2>/dev/null)" = "$(cd "$LIB" && pwd -P)" ] &&
     [ "$(git -C "$LIB" config --local --get hwagong.managed 2>/dev/null)" = true ]; then
    if [ "$(git -C "$LIB" symbolic-ref -q HEAD)" != refs/heads/main ] ||
       ! changes=$(git -C "$LIB" status --porcelain --untracked-files=normal) || [ -n "$changes" ]; then
      echo "! 작업 중인 브랜치나 파일을 보존하기 위해 자동 업데이트를 건너뜁니다."
    elif ! git -C "$LIB" fetch --quiet origin main; then
      echo "! $LIB 를 업데이트하지 못했습니다. 지금 있는 라이브러리를 씁니다."
    elif ! git -C "$LIB" merge-base --is-ancestor HEAD FETCH_HEAD ||
         ! git -C "$LIB" merge --quiet --ff-only --no-overwrite-ignore FETCH_HEAD; then
      echo "! 현재 커밋과 파일을 보존하기 위해 자동 업데이트를 건너뜁니다."
    fi
  fi
else
  if [ -e "$LIB" ] && [ -n "$(ls -A "$LIB" 2>/dev/null)" ]; then
    echo "✗ $LIB 는 hwagong 저장소가 아닙니다. HWAGONG_HOME 을 다른 폴더로 지정하세요."; exit 1
  fi
  command -v git >/dev/null || { echo "✗ 라이브러리를 받으려면 git 이 필요합니다"; exit 1; }
  echo "↓ hwagong 라이브러리를 $LIB 에 받는 중"
  git clone --quiet --depth 1 --branch main "$REPO" "$LIB" || { echo "✗ 받기 실패(오프라인?)"; exit 1; }
  git -C "$LIB" config hwagong.managed true
fi
LIB=$(cd "$LIB" && pwd -P)

# Installed packages are tracked by content: a marker holds a checksum of the files they came from (and the
# Python version), so a changed package.json or requirements file triggers a reinstall.
sig() { cat "$@" 2>/dev/null | cksum | cut -d' ' -f1; }
pysig() { echo "$(sig "$1")-$("$LIB/.venv/bin/python" -V 2>&1 | cut -d. -f1,2)"; }
req() { [ "$1" = core ] && echo "$LIB/requirements.txt" || echo "$LIB/requirements-$1.txt"; }
node_ok() { [ "$(cat "$LIB/node_modules/.hwagong-ok" 2>/dev/null)" = "$(sig "$LIB/package.json" "$LIB/package-lock.json")" ]; }
py_ok() { [ "$(cat "$LIB/.venv/.hwagong-$1" 2>/dev/null)" = "$(pysig "$(req "$1")")" ]; }
find_py() {
  for c in python3.12 python3.13 python3.11 python3; do
    "$c" -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null && { echo "$c"; return 0; }
  done
  return 1
}

case "$mode" in
  deps)
    cd "$LIB"
    if ! command -v npm >/dev/null || ! command -v node >/dev/null ||
       ! [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; then
      echo "✗ Node 20 이상과 npm 이 필요합니다"; exit 1
    fi
    if ! node_ok; then
      npm ci --no-audit --no-fund --loglevel=error
      sig package.json package-lock.json > node_modules/.hwagong-ok
    fi
    node node_modules/playwright-core/cli.js install chromium-headless-shell   # the renderer's browser (no-op when present)
    [ ! -e .venv ] || .venv/bin/python -c pass 2>/dev/null || { echo "! $LIB/.venv 가 깨져 다시 만듭니다"; rm -rf .venv; }
    if [ ! -x .venv/bin/python ]; then
      if command -v uv >/dev/null; then uv venv --quiet --python 3.12 .venv
      else py=$(find_py) || { echo "✗ Python 3.11 이상(또는 uv)이 필요합니다"; exit 1; }; "$py" -m venv .venv; fi
    fi
    for t in $tiers; do
      py_ok "$t" && continue
      if command -v uv >/dev/null; then uv pip install --quiet --python .venv/bin/python -r "$(req "$t")"
      else .venv/bin/python -m pip install --quiet --disable-pip-version-check -r "$(req "$t")"; fi
      pysig "$(req "$t")" > ".venv/.hwagong-$t"
    done
    ;;
esac

# 2. System tools the pipeline needs (report only; installing them is up to the user)
miss=""
if command -v node >/dev/null; then
  [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || miss="$miss node20+(지금 $(node -v))"
else miss="$miss node20+"; fi
if command -v ffmpeg >/dev/null; then
  ffv=$(ffmpeg -version 2>/dev/null | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9][0-9]*\)\..*/\1/p')
  [ -z "$ffv" ] || [ "$ffv" -ge 7 ] || miss="$miss ffmpeg7+(지금 $ffv.x)"
else miss="$miss ffmpeg"; fi
command -v ffprobe >/dev/null || miss="$miss ffprobe"
command -v uv >/dev/null || find_py >/dev/null || miss="$miss python3.11+(또는 uv)"
[ -n "$miss" ] && echo "! 없는 도구:$miss"
node_ok && py_ok core || echo "! 패키지가 아직 없습니다: 첫 렌더 전에 'sh setup.sh deps'(몇 분 걸림)를 실행하세요"
echo "LIB=$LIB"
