import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { formatDoctor } from '../../src/command/doctor-output';
import { doctorDashboard } from '../../src/command/doctor-tui';
import {
  diagnoseEnvironment,
  environmentFinding,
} from '../../src/domain/doctor-environment';
import { createDotfilesSystem } from '../../src/infra/dotfiles/system';
import type {
  EnvironmentName,
  UserState,
} from '../../src/infra/user-environment';

for (const [os, file] of [
  ['linux', '.config/environment.d/60-ai-cli.conf'],
  ['darwin', '.config/ai-cli/environment'],
] as const) {
  test(`Doctor compares ${os} assignments without sourcing the file or exposing values`, async () => {
    const home = await mkdtemp(join(tmpdir(), 'chc-doctor-env-'));
    try {
      const path = join(home, file);
      const system = {
        ...createDotfilesSystem(home),
        os,
        environment: {
          GLM_API_KEY: 'fixture-matching',
          DEEPSEEK_API_KEY: 'fixture-process',
          TAVILY_API_KEY: 'fixture-temporary',
          NOTION_TOKEN: 'fixture-present',
          ANYSUB_TOKEN: 'fixture-anysub',
          ZAI_CODING_CN_API_KEY: 'fixture-retired',
        },
      };
      const empty = await diagnoseEnvironment(system);
      expect(empty.find((c) => c.name === 'PERPLEXITY_API_KEY')).toMatchObject({
        status: 'warning',
        message: 'Not configured',
      });
      expect(empty.some((c) => c.name === 'ZAI_CODING_CN_API_KEY')).toBe(false);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(
        path,
        [
          '# NOTION_TOKEN=fixture-ignored',
          'GLM_API_KEY="fixture-matching"',
          'DEEPSEEK_API_KEY=fixture-saved',
          'PERPLEXITY_API_KEY=fixture-inactive',
          'NOTION_TOKEN="  "',
          'ANYSUB_TOKEN=fixture-anysub',
          'ZAI_CODING_CN_API_KEY=fixture-retired',
        ].join('\n'),
      );
      const rows = await diagnoseEnvironment(system);
      expect(rows.map((r) => [r.name, r.status, r.message])).toEqual([
        ['GLM_API_KEY', 'ok', 'User and process match'],
        ['DEEPSEEK_API_KEY', 'warning', 'Process value differs'],
        ['PERPLEXITY_API_KEY', 'warning', 'Saved but not loaded'],
        ['TAVILY_API_KEY', 'warning', 'Process only'],
        ['NOTION_TOKEN', 'warning', 'Empty user setting'],
        ['ANYSUB_TOKEN', 'ok', 'User and process match'],
        ['HERMES_HOME', 'ok', 'Default (~/.hermes)'],
      ]);
      const dashboard = doctorDashboard(rows);
      expect(
        dashboard.sections.find((s) => s.id === 'Environment Variables')?.rows,
      ).toHaveLength(7);
      const text = formatDoctor(rows, { color: false, details: true });
      expect(text).toContain('Environment Variables');
      expect(text).toContain(file);
      expect(JSON.stringify({ rows, dashboard, text })).not.toContain(
        'fixture-',
      );
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });
}

test('Windows requires HERMES_HOME and reports stale processes and unavailable user settings', () => {
  const check = (
    name: EnvironmentName,
    saved: UserState | undefined,
    current?: string,
  ) => environmentFinding(name, saved, current, 'HKCU\\Environment', true);
  expect(check('HERMES_HOME', 'absent', undefined).status).toBe('warning');
  expect(check('GLM_API_KEY', 'match', 'fixture-private').status).toBe('ok');
  expect(check('ANYSUB_TOKEN', 'absent').status).toBe('skipped');
  expect(check('ANYSUB_TOKEN', 'different').message).toBe(
    'Saved but not loaded',
  );
  expect(check('TAVILY_API_KEY', undefined, 'fixture-present')).toMatchObject({
    status: 'warning',
    message: 'User settings unreadable',
  });
});
