"""Build several films one after another: python core/render/batch.py <film dir>...
Runs each film's build.sh in turn and keeps going past a failure. Each build's output goes to <film>/out/build.log;
the screen gets one line per film (ok 3m12s / FAIL), a summary, and a command that rebuilds only the failed films.
LIB defaults to this library's root. Exits 1 if any film failed. One at a time on purpose: a single build already uses every core."""
import os, shlex, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
dirs = [os.path.abspath(d) for d in sys.argv[1:]]
if not dirs: print('usage: python core/render/batch.py <film dir>...', file=sys.stderr); sys.exit(2)
env = {**os.environ, 'LIB': os.environ.get('LIB') or ROOT}
failed = []
for i, d in enumerate(dirs, 1):
    if not os.path.isdir(d): failed.append(d); print(f'[{i}/{len(dirs)}] FAIL {d} (not a directory)', flush=True); continue
    os.makedirs(os.path.join(d, 'out'), exist_ok=True); log = os.path.join(d, 'out', 'build.log'); t = time.time()
    try:
        with open(log, 'w') as f:
            if os.path.exists(os.path.join(d, 'build.sh')): code = subprocess.run(['sh', os.path.join(d, 'build.sh')], cwd=ROOT, env=env, stdout=f, stderr=subprocess.STDOUT).returncode
            else: f.write('no build.sh\n'); code = 1
    except KeyboardInterrupt:   # stopped by hand: this film and the ones not started yet go into the rerun command
        failed += dirs[i - 1:]; print(f'[{i}/{len(dirs)}] stopped {d}', flush=True); break
    m, s = divmod(int(time.time() - t), 60)
    if code: failed.append(d); print(f'[{i}/{len(dirs)}] FAIL {d} (log: {log})', flush=True)
    else: print(f'[{i}/{len(dirs)}] ok {m}m{s:02d}s {d}', flush=True)
print(f'batch: {len(dirs) - len(failed)}/{len(dirs)} built')
if failed:
    print('rebuild the failed ones: ' + shlex.join([sys.executable, os.path.abspath(__file__), *failed]))
    sys.exit(1)
