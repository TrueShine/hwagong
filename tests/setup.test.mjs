import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('setup preserves local work and installs only changed dependency tiers', () => {
  execFileSync('sh', [fileURLToPath(new URL('./setup.test.sh', import.meta.url))], { stdio: 'inherit' });
});
