import { execFileSync, spawnSync } from 'node:child_process';

// A versioned "go run" ignores the current module. Reuse the Go toolchain
// selected for the API instead of downloading a second one for Air.
const toolchain = execFileSync('go', ['env', 'GOVERSION'], {
  encoding: 'utf8',
}).trim();
const result = spawnSync(
  'go',
  ['run', 'github.com/air-verse/air@v1.69.0', '-c', '.air.toml'],
  {
    stdio: 'inherit',
    env: { HOMEPAGE_DEV: '1', ...process.env, GOTOOLCHAIN: toolchain },
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
