import { afterEach, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { unzipSync } from 'fflate';
import { parse as parseYaml } from 'yaml';
import {
  planToolkitTarget as planTarget,
  readToolkitRelease,
  type ToolkitPaths,
  toolkitTargets,
} from '../../src/domain/ai-toolkit';
import {
  buildToolkitPackage,
  claudeCodePluginDirectory,
} from '../../src/domain/ai-toolkit-package';
import {
  updateAnkiLocalUrl,
  updateAnkiUrl,
} from '../../src/domain/chc-config-store';

const planToolkitTarget: typeof planTarget = (
  release,
  target,
  paths,
  readKey = async () => 'fixture-obsidian-key',
) => planTarget(release, target, paths, readKey);

const source = join(import.meta.dir, '../../../../ai-toolkit');
const notionSkills = [
  'metadata',
  'notion',
  'english-story-retelling',
  'notion-manage',
  'notion-review-notes',
];
const panelTargets = new Set([
  'chatgpt-desktop',
  'antigravity',
  'claude-3p',
  'deepseek-harness',
]);
let home: string | undefined;

afterEach(async () => {
  if (home) await rm(home, { recursive: true, force: true });
});

test('Notion skills and review panel follow host capabilities', async () => {
  home = await mkdtemp(join(tmpdir(), 'cthu-notion-toolkit-'));
  await updateAnkiUrl(home, 'https://anki.example.invalid/mcp');
  const paths: ToolkitPaths = {
    home,
    state: join(home, 'state'),
    claudeRoot: join(home, 'Claude', 'org-plugins'),
    dshProfile: 'desktop',
  };
  const release = await readToolkitRelease(source);
  for (const target of toolkitTargets) {
    const plan = await planToolkitTarget(release, target, paths);
    expect(
      notionSkills.every((name) =>
        plan.skills.some((skill) => skill.name === name),
      ),
    ).toBe(true);
    const root = 'skills/notion-manage';
    const workflow = [
      'workflow',
      'identity',
      'browser',
      'sources',
      'artwork',
    ].map((name) => `skills/metadata/references/${name}.md`);
    workflow.push(
      `${root}/references/metadata/covers.md`,
      'skills/metadata/SKILL.md',
    );
    expect(plan.files[`${root}/references/covers.md`]).toBeUndefined();
    for (const [path, data] of Object.entries(plan.files)) {
      if (
        !/^skills\/(?:notion-manage|metadata|nas-library)\//.test(path) ||
        !path.endsWith('.md')
      )
        continue;
      const content = new TextDecoder().decode(data);
      for (const [, link] of content.matchAll(
        /\]\((?!https?:)([^)#]+\.md)(?:#[^)]*)?\)/g,
      )) {
        const linked = posix.join(posix.dirname(path), link);
        expect(
          Object.hasOwn(plan.files, linked),
          `${target}: ${path} → ${linked}`,
        ).toBe(true);
      }
    }
    expect(
      Object.hasOwn(plan.files, 'skills/notion/references/templates.md'),
    ).toBe(true);
    expect(
      Object.hasOwn(plan.files, 'skills/notion-manage/scripts/set-cover.mjs'),
    ).toBe(false);
    expect(Object.hasOwn(plan.files, 'mcp/notion-review/server.mjs')).toBe(
      panelTargets.has(target),
    );
    expect(plan.bindings.includes('notion-review')).toBe(
      panelTargets.has(target),
    );
    await buildToolkitPackage(plan, source);
    const archive =
      target === 'chatgpt-web'
        ? unzipSync(await readFile(plan.artifact))
        : undefined;
    for (const path of [
      ...workflow,
      `${root}/scripts/resolve-album.mjs`,
      `${root}/agents/openai.yaml`,
    ]) {
      const original = await readFile(join(source, path), 'utf8');
      const packaged = archive
        ? archive[`${plan.pluginId}/${path}`]
        : await readFile(join(plan.directory, path));
      expect(new TextDecoder().decode(packaged), `${target}: ${path}`).toEqual(
        original,
      );
      if (target === 'claude-3p')
        expect(
          await readFile(join(claudeCodePluginDirectory(plan), path), 'utf8'),
        ).toEqual(original);
    }
    if (!panelTargets.has(target)) continue;
    expect(
      await readFile(join(plan.directory, 'mcp/notion-review/v1.html'), 'utf8'),
    ).toContain('ui/message');
    if (target === 'chatgpt-desktop') {
      const config = JSON.parse(
        await readFile(join(plan.directory, '.mcp.json'), 'utf8'),
      );
      expect(config.mcpServers['notion-review'].args).toEqual([
        './mcp/notion-review/server.mjs',
      ]);
      const server = await import(
        pathToFileURL(join(plan.directory, 'mcp/notion-review/server.mjs')).href
      );
      const resource = await server.handleReviewMessage({
        jsonrpc: '2.0',
        id: 1,
        method: 'resources/read',
        params: { uri: 'ui://cthu-notion-review/v1.html' },
      });
      expect(resource.result.contents[0].text).toContain('ui/message');
    }
    if (target === 'antigravity') {
      const config = JSON.parse(
        await readFile(join(plan.directory, 'mcp_config.json'), 'utf8'),
      );
      expect(plan.stdioBindings['notion-review'].serverName).toBe('review');
      expect(
        config.mcpServers.review.tools.cthu_notion_review_present.eager,
      ).toBe(true);
      expect(config.mcpServers['notion-review']).toBeUndefined();
    }
    if (target === 'claude-3p') {
      const desktop = JSON.parse(
        await readFile(join(plan.directory, '.mcp.json'), 'utf8'),
      );
      expect(desktop.mcpServers['notion-review']).toMatchObject({
        type: 'stdio',
        command: 'node',
        args: ['$' + '{CLAUDE_PLUGIN_ROOT}/mcp/notion-review/server.mjs'],
      });
      const code = JSON.parse(
        await readFile(
          join(claudeCodePluginDirectory(plan), '.mcp.json'),
          'utf8',
        ),
      );
      expect(code.mcpServers['notion-review']).toBeUndefined();
    }
    if (target === 'deepseek-harness') {
      const config = parseYaml(
        await readFile(join(plan.directory, 'dsh-mcp-apps.yml'), 'utf8'),
      );
      expect(config[0].config.servers['notion-review'].allowAppMessages).toBe(
        'approve',
      );
      expect(
        config[0].config.servers['language-feedback'].allowAppMessages,
      ).toBe('deny');
    }
  }
});

test('the five Anki hosts package both the local and remote connection', async () => {
  home = await mkdtemp(join(tmpdir(), 'cthu-local-anki-toolkit-'));
  await updateAnkiUrl(home, 'https://anki.example.invalid/mcp');
  await updateAnkiLocalUrl(home, 'http://127.0.0.1:8766/');
  const paths: ToolkitPaths = {
    home,
    state: join(home, 'state'),
    claudeRoot: join(home, 'Claude', 'org-plugins'),
    dshProfile: 'desktop',
  };
  const release = await readToolkitRelease(source);
  for (const target of toolkitTargets) {
    const plan = await planToolkitTarget(release, target, paths);
    if (target === 'chatgpt-web') {
      expect(plan.bindings).not.toContain('anki-local');
      continue;
    }
    expect(plan.bindings).toContain('anki');
    expect(plan.bindings).toContain('anki-local');
    await buildToolkitPackage(plan, source);
    expect(
      await readFile(join(plan.directory, 'mcp/anki-local/server.mjs'), 'utf8'),
    ).toContain('collection.sync');
    if (target === 'deepseek-harness') {
      const patch = parseYaml(
        await readFile(join(plan.directory, 'cordis.patch.yml'), 'utf8'),
      );
      const local = patch[0].insert.find(
        (entry: { config?: { serverName?: string } }) =>
          entry.config?.serverName === 'anki-local',
      )?.config;
      expect(local).toMatchObject({
        transport: 'stdio',
        command: 'node',
        env: { CTHU_TOOLKIT_ANKI_LOCAL_URL: 'http://127.0.0.1:8766/api/v1' },
      });
      const mcp = Bun.spawnSync(['node', ...local.args], {
        stdin: Buffer.from('{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n'),
      });
      expect(mcp.exitCode).toBe(0);
      expect(JSON.parse(mcp.stdout.toString()).result.tools).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'anki_local_begin' }),
        ]),
      );
      continue;
    }
    const configPath =
      target === 'antigravity'
        ? 'mcp_config.json'
        : target === 'hermes'
          ? 'mcp.json'
          : '.mcp.json';
    const config = JSON.parse(
      await readFile(join(plan.directory, configPath), 'utf8'),
    );
    expect(config.mcpServers['anki-local']).toMatchObject({
      command: 'node',
      env: { CTHU_TOOLKIT_ANKI_LOCAL_URL: 'http://127.0.0.1:8766/api/v1' },
    });
    if (target === 'claude-3p') {
      const code = JSON.parse(
        await readFile(
          join(claudeCodePluginDirectory(plan), '.mcp.json'),
          'utf8',
        ),
      );
      expect(code.mcpServers['anki-local']).toMatchObject({
        command: 'node',
        env: { CTHU_TOOLKIT_ANKI_LOCAL_URL: 'http://127.0.0.1:8766/api/v1' },
      });
    }
  }
  await updateAnkiUrl(home);
  for (const target of toolkitTargets) {
    const plan = await planToolkitTarget(release, target, paths);
    if (target !== 'chatgpt-web') {
      expect(plan.mcpBindings.anki.url).toBe(
        'https://anki.shadowsnexus.com/mcp',
      );
      expect(plan.bindings).toContain('anki-local');
      expect(plan.skills.map(({ name }) => name)).toContain('anki');
    } else expect(plan.bindings).not.toContain('anki');
    await buildToolkitPackage(plan, source);
  }
});
