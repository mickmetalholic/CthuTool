import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { toolkitPathsFor } from '../../src/infra/cthuagent-installers';
import {
  installedState,
  migrateAgentState,
} from '../../src/infra/cthuagent-state';

let home: string;
let old: string;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'chc-agent-state-'));
  old = join(home, '.cthutool', 'ai-toolkit');
  await mkdir(join(old, 'results'), { recursive: true });
});
afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});

test('moves existing state once, preserving receipts and rebasing only managed paths', async () => {
  const paths = toolkitPathsFor('desktop', home);
  expect((await installedState(paths)).state).toBe(old);
  const receipt = 'chatgpt-publication.json';
  const result = join('results', 'claude-3p.json');
  const market = 'claude-code-marketplace-cthuagent';
  const settings = join(home, '.claude', 'settings.json');
  const personal = join(home, '.agents', 'plugins', 'marketplace.json');
  const source =
    './.cthutool/ai-toolkit/artifacts/0.3.5/chatgpt-desktop/codex/plugins/cthuagent';
  await mkdir(dirname(settings), { recursive: true });
  await mkdir(dirname(personal), { recursive: true });
  await writeFile(personal, JSON.stringify([source, `${source}-other`]));
  await writeFile(
    settings,
    JSON.stringify([join(old, market), join(old, 'other')]),
  );
  await writeFile(join(old, receipt), '{"version":"0.3.5"}\n');
  await writeFile(
    join(old, result),
    JSON.stringify({
      code: { marketplace: join(old, market) },
      detail: 'Run chc ai-toolkit status',
    }),
  );
  await migrateAgentState(paths);
  await migrateAgentState(paths);
  expect((await installedState(paths)).state).toBe(paths.state);
  expect(await readFile(join(paths.state, receipt), 'utf8')).toBe(
    '{"version":"0.3.5"}\n',
  );
  expect(JSON.parse(await readFile(join(paths.state, result), 'utf8'))).toEqual(
    {
      code: { marketplace: join(paths.state, market) },
      detail: 'Run chc agent status',
    },
  );
  expect(JSON.parse(await readFile(settings, 'utf8'))).toEqual([
    join(paths.state, market),
    join(old, 'other'),
  ]);
  expect(JSON.parse(await readFile(personal, 'utf8'))).toEqual([
    source.replace('ai-toolkit', 'cthuagent'),
    `${source}-other`,
  ]);
});

test('refuses to merge two data directories or overwrite either receipt', async () => {
  const paths = toolkitPathsFor('desktop', home);
  await mkdir(paths.state);
  for (const root of [old, paths.state])
    await writeFile(join(root, 'chatgpt-publication.json'), root);
  await expect(migrateAgentState(paths)).rejects.toThrow('Cannot move');
  for (const root of [old, paths.state])
    expect(await readFile(join(root, 'chatgpt-publication.json'), 'utf8')).toBe(
      root,
    );
});
