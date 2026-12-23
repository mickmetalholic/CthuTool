import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type ToolkitPlan, toolkitId } from '../../src/domain/ai-toolkit';
import { claudeWorkRoot } from '../../src/infra/claude-work-directory';
import { deployClaudeWork } from '../../src/infra/claude-work-elevation';

const plan = {
  target: 'claude-3p',
  directory: 'source',
  destination: 'destination',
} as ToolkitPlan;

test('Claude Work provisions the documented macOS organization plugin root', () => {
  expect(claudeWorkRoot('darwin')).toBe(
    '/Library/Application Support/Claude/org-plugins',
  );
  expect(claudeWorkRoot('linux')).toBeNull();
});

test('Claude Work attempts ordinary deployment before requesting elevation', async () => {
  const calls: string[] = [];
  const operations = {
    async deploy() {
      calls.push('deploy');
    },
    async elevate() {
      calls.push('elevate');
    },
    isProtected: () => true,
  };
  await deployClaudeWork(plan, true, undefined, operations);
  expect(calls).toEqual(['deploy']);
  operations.deploy = async () => {
    calls.push('deploy');
    throw Object.assign(new Error('Permission denied'), { code: 'EACCES' });
  };
  await deployClaudeWork(
    plan,
    true,
    (message) => calls.push(message),
    operations,
  );
  expect(calls).toEqual([
    'deploy',
    'deploy',
    'Claude Work · waiting for administrator approval',
    'elevate',
  ]);
  await expect(
    deployClaudeWork(plan, false, undefined, operations),
  ).rejects.toThrow('Permission denied');
  await expect(
    deployClaudeWork(plan, true, undefined, {
      ...operations,
      isProtected: () => false,
    }),
  ).rejects.toThrow('Permission denied');
  expect(calls.filter((call) => call === 'elevate')).toHaveLength(1);
  await expect(
    deployClaudeWork(plan, true, undefined, {
      ...operations,
      async deploy() {
        throw new Error('Invalid manifest');
      },
    }),
  ).rejects.toThrow('Invalid manifest');
});

test.skipIf(process.platform !== 'win32')(
  'bundled deployment helper copies and validates a staged package',
  async () => {
    const root = await mkdtemp(join(tmpdir(), 'cthu-work-test-'));
    try {
      const version = '0.2.21';
      const directory = join(
        root,
        'artifacts',
        version,
        'claude-3p',
        toolkitId,
      );
      const programFiles = join(root, 'Program Files');
      await mkdir(join(directory, '.claude-plugin'), { recursive: true });
      await mkdir(programFiles);
      const manifest = JSON.stringify({ name: toolkitId, version });
      const file = join('.claude-plugin', 'plugin.json');
      await writeFile(join(directory, file), manifest);
      const helper = join(import.meta.dir, '../../dist/claude-work-deploy.js');
      const deploy = (source: string) =>
        spawnSync('node', [
          helper,
          Buffer.from(JSON.stringify({ source, version })).toString('base64'),
          programFiles,
        ]);
      expect(deploy(directory).status).toBe(0);
      expect(
        await readFile(
          join(programFiles, 'Claude', 'org-plugins', toolkitId, file),
          'utf8',
        ),
      ).toBe(manifest);
      await writeFile(join(directory, file), '{}');
      expect(deploy(directory).status).toBe(1);
      expect(
        await readFile(
          join(programFiles, 'Claude', 'org-plugins', toolkitId, file),
          'utf8',
        ),
      ).toBe(manifest);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
);
