import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

mkdirSync('coverage', { recursive: true });
execFileSync('go', ['test', '-coverprofile=coverage/coverage.out', './...'], {
  stdio: 'inherit',
});
const lines = readFileSync('coverage/coverage.out', 'utf8').split('\n');
writeFileSync(
  'coverage/source.out',
  lines
    .filter(
      (line) =>
        !line.includes('/api.gen.go:') && !line.includes('/database/queries/'),
    )
    .join('\n'),
);
const report = execFileSync(
  'go',
  ['tool', 'cover', '-func=coverage/source.out'],
  { encoding: 'utf8' },
);
console.log(report);
const total = report.match(/total:.*?([\d.]+)%/);
if (!total || Number(total[1]) < 75)
  throw new Error('Go statement coverage must reach 75%');
