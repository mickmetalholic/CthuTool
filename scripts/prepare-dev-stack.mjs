import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const placeholder = 'replace_with_a_random_local_password';

export function prepareLocalDatabase(directory, env = process.env) {
  const path = join(directory, '.env');
  const example = readFileSync(join(directory, '.env.example'), 'utf8');
  if (!existsSync(path)) {
    // Each checkout needs its own volume because Postgres only sets its
    // password when the data directory is first initialized.
    const project = 'cthutool-' + randomBytes(6).toString('hex');
    const settings = example.replace(
      placeholder,
      randomBytes(24).toString('hex'),
    );
    writeFileSync(
      path,
      `${settings.trimEnd()}\nCOMPOSE_PROJECT_NAME=${project}\n`,
      {
        flag: 'wx',
        mode: 0o600,
      },
    );
    console.log('Created apps/api/.env for local development.');
  }

  const settings = parseEnv(readFileSync(path, 'utf8'));
  const { POSTGRES_PASSWORD: password, POSTGRES_PORT: port } = settings;
  if (
    !password ||
    password === placeholder ||
    !/^[A-Za-z0-9_-]+$/.test(password)
  ) {
    throw new Error(
      'Set a unique URL-safe POSTGRES_PASSWORD in apps/api/.env.',
    );
  }
  // Only automatically migrate the database published by this Compose file.
  const template = parseEnv(example).DATABASE_URL;
  const local = `postgres://cthutool:${password}@127.0.0.1:${port}/cthutool?sslmode=disable`;
  if (
    !port ||
    !/^\d+$/.test(port) ||
    ![template, local].includes(settings.DATABASE_URL) ||
    (env.DATABASE_URL !== undefined && env.DATABASE_URL !== local) ||
    (env.POSTGRES_PORT !== undefined && env.POSTGRES_PORT !== port) ||
    (env.POSTGRES_PASSWORD !== undefined && env.POSTGRES_PASSWORD !== password)
  ) {
    throw new Error(
      'dev:stack requires the local Compose settings from apps/api/.env.example. For an existing database use pnpm dev:web.',
    );
  }
}

function ensureDocker() {
  const check = spawnSync(
    'docker',
    ['version', '--format', '{{.Server.Version}}'],
    { stdio: 'ignore' },
  );
  if (check.error)
    throw new Error(
      'Install Docker with Docker Compose before running dev:stack.',
    );
  if (check.status === 0) return;
  const context = execFileSync('docker', ['context', 'show'], {
    encoding: 'utf8',
  }).trim();
  if (context !== 'desktop-linux' || process.env.DOCKER_HOST) {
    throw new Error('Start the local Docker engine before running dev:stack.');
  }
  execFileSync('docker', ['desktop', 'start', '--timeout', '90'], {
    stdio: 'inherit',
  });
}

if (import.meta.main) {
  try {
    prepareLocalDatabase('apps/api');
    ensureDocker();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
