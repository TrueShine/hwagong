import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const guide = fs.readFileSync(path.join(ROOT, 'TECHNIQUE.md'), 'utf8');
const example = guide.split('## 9.')[1].match(/```sh\n([\s\S]*?)```/)[1];

for (const source of ['LIB', 'HWAGONG_HOME']) {
  test(`build example respects ${source} and delivers the poster from a path with spaces`, () => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'hw-guide-'));
    try {
      const lib = path.join(temp, '도구 폴더'), film = path.join(temp, '영상 폴더'), bin = path.join(temp, 'bin');
      for (const dir of [path.join(lib, '.venv/bin'), path.join(lib, 'core/render'), film, bin]) fs.mkdirSync(dir, { recursive: true });
      const script = (file, text) => fs.writeFileSync(file, '#!/bin/sh\n' + text, { mode: 0o755 });
      script(path.join(lib, '.venv/bin/python'), 'exit 0\n');
      script(path.join(lib, 'core/render/mux.sh'), 'exit 0\n');
      script(path.join(bin, 'node'), `
if [ "$1" = core/render/still.mjs ]; then
  time=$3
  while [ "$#" -gt 0 ]; do
    if [ "$1" = --out ]; then out=$2; break; fi
    shift
  done
  mkdir -p "$out"
  printf 'rendered frame' > "$out/t_$time.jpg"
fi
`);
      // Guard the example before executing it: a wrong fallback must never run tools in a real user library.
      const guard = `cd() { case "$1" in "$GUIDE_LIB"|"$GUIDE_FILM") command cd "$1";; *) return 91;; esac; }\n`;
      const build = path.join(film, 'build.sh');
      fs.writeFileSync(build, guard + example);
      const env = { ...process.env, PATH: bin + path.delimiter + process.env.PATH, GUIDE_LIB: lib, GUIDE_FILM: film };
      delete env.LIB; delete env.HWAGONG_HOME;
      env[source] = lib;
      if (source === 'LIB') env.HWAGONG_HOME = path.join(temp, 'unused');
      const result = spawnSync('sh', [build], { cwd: temp, env, encoding: 'utf8', timeout: 10000 });
      assert.equal(result.status, 0, result.stderr || `build exited ${result.status}`);
      assert.equal(fs.readFileSync(path.join(film, 'poster.jpg'), 'utf8'), 'rendered frame');
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
}
