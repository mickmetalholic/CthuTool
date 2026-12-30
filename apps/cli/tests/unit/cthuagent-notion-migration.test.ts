import { afterEach, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { unzipSync } from 'fflate';
import { parse as parseYaml } from 'yaml';
import { updateAnkiLocalUrl } from '../../src/domain/chc-config-store';
import {
  planToolkitTarget,
  readToolkitRelease,
  type ToolkitPaths,
  toolkitTargets,
} from '../../src/domain/cthuagent';
import {
  buildToolkitPackage,
  claudeCodePluginDirectory,
} from '../../src/domain/cthuagent-package';

const source = join(import.meta.dir, '../../../../cthuagent');
const libraryFiles = [
  'books',
  'channels',
  'comics',
  'music-releases',
  'movies',
  'dramas',
  'games',
  'knowledge',
  'documentaries',
  'animation',
  'apps',
  'belongings',
  'people-organizations',
  'book-series',
  'magazines',
  'magazine-issues',
  'podcasts',
  'classical-works',
  'game-series',
  'game-developers',
  'food',
  'consumables',
  'variety-shows',
  'game-emulators',
  'ideas',
  'aircraft-types',
  'airports',
  'aircraft-encounters',
].map((name) => `references/libraries/${name}.md`);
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

test('one explicit Notion entry point routes to distinct library databases', async () => {
  const root = join(source, 'skills/notion-manage');
  const read = (path: string) => readFile(join(root, path), 'utf8');
  const index = await read('SKILL.md');
  const links = [
    ...index.matchAll(
      /^\| [^|]+ \| \[[^\]]+\]\((references\/libraries\/[\w-]+\.md)\) \|/gm,
    ),
  ].map((match) => match[1]);
  expect(links.sort()).toEqual([...libraryFiles].sort());
  const manifest = parseYaml(await read('distribution.yaml'));
  expect(manifest.requiresSkills).toEqual(['notion', 'metadata']);
  expect(
    parseYaml(await read('agents/openai.yaml')).policy
      .allow_implicit_invocation,
  ).toBe(false);
  const databaseIds = new Set<string>();
  for (const path of libraryFiles) {
    expect(manifest.resources).toContain(path);
    const ref = await read(path);
    const id = ref.match(
      /Database: `https:\/\/app\.notion\.com\/p\/([0-9a-f]{32})`/,
    )?.[1];
    if (!id) throw new Error(`Missing database in ${path}`);
    expect(databaseIds.has(id), path).toBe(false);
    databaseIds.add(id);
  }
});

test('missing relations stay pending until the user explicitly answers the list', async () => {
  const helper = join(
    source,
    'skills/notion-manage/scripts/check-operation.mjs',
  );
  const { checkOperation: check } = await import(pathToFileURL(helper).href);
  const list = { kind: 'selection', count: 19 };
  for (const input of [
    {},
    { accepted: true },
    { submitted: false, choice: 'none' },
    { accepted: true, choice: 'all' },
    { status: 'Watching', saved: true },
  ]) {
    expect(check({ ...list, ...input })).toEqual({
      action: 'block',
      reason: 'pending',
    });
  }
  const answer = (choice: unknown) =>
    check({ ...list, submitted: true, choice });
  for (const choice of [undefined, 'Watching', [], [0], [1, 20], [1.5], ['1']])
    expect(answer(choice)).toEqual({ action: 'block', reason: 'clarify' });
  expect(answer('none')).toEqual({ action: 'skip' });
  expect(answer('all')).toEqual({ action: 'select', choice: 'all' });
  expect(answer([1, 19, 1])).toEqual({ action: 'select', choice: [1, 19] });
  expect(check({ ...list, count: 0, submitted: true, choice: 'all' })).toEqual({
    action: 'block',
    reason: 'candidates',
  });
});

test('Notion preflight rejects incomplete or stale writes and preserves unrelated members', async () => {
  const helper = join(
    source,
    'skills/notion-manage/scripts/check-operation.mjs',
  );
  const { checkOperation: check } = await import(pathToFileURL(helper).href);
  const create = {
    kind: 'create',
    matches: [],
    ambiguous: false,
    complete: true,
    source: 'views',
  };
  expect(check(create).action).toBe('create');
  expect(check({ ...create, source: 'search' }).action).toBe('block');
  expect(check({ ...create, complete: false }).reason).toBe('coverage');
  expect(check({ ...create, matches: ['a', 'a'] })).toEqual({
    action: 'reuse',
    id: 'a',
  });
  expect(check({ ...create, matches: ['a', 'b'] }).reason).toBe('identity');
  const before = Array.from({ length: 30 }, (_, i) => String(i));
  const add = {
    kind: 'membership',
    mode: 'add',
    before,
    current: before,
    requested: ['30'],
    complete: true,
  };
  expect(check(add).values).toEqual([...before, '30']);
  expect(check({ ...add, complete: false }).reason).toBe('coverage');
  expect(check({ ...add, current: before.slice(0, 25) }).reason).toBe('stale');
  expect(check({ ...add, mode: 'replace' }).reason).toBe('intent');
  expect(check({ ...add, mode: 'remove', requested: ['0'] }).values).toEqual(
    before.slice(1),
  );
  expect(check({ ...add, requested: ['0'] }).action).toBe('unchanged');
  const remove = { kind: 'remove', complete: true, dependents: ['a', 'a'] };
  expect(check(remove).reason).toBe('dependencies');
  expect(check({ ...remove, confirmed: true })).toEqual({
    action: 'trash',
    affected: 1,
  });
  expect(check({ ...remove, confirmed: true, complete: false }).action).toBe(
    'block',
  );
  const episode = {
    kind: 'knowledge',
    manual: null,
    show: true,
    publication: false,
  };
  expect(check(episode)).toMatchObject({ type: 'Podcast', icon: 'radio' });
  expect(check({ ...episode, show: false, publication: true })).toMatchObject({
    type: 'Magazine Article',
    icon: 'news',
  });
  for (const conflict of [
    { publication: true },
    { show: false },
    { manual: 'Article' },
    { manual: 'Resource' },
  ])
    expect(check({ ...episode, ...conflict }).action).toBe('block');
  const invalid = Bun.spawnSync(['node', helper], {
    stdin: Buffer.from('invalid'),
  });
  expect(invalid.exitCode).toBe(1);
  expect(JSON.parse(invalid.stdout.toString()).action).toBe('block');
});

test('Notion skills and review panel follow host capabilities', async () => {
  home = await mkdtemp(join(tmpdir(), 'cthu-notion-toolkit-'));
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
      `${root}/SKILL.md`,
      ...['duplicates', 'relations', 'removal', 'options', 'templates'].map(
        (name) => `${root}/references/common/${name}.md`,
      ),
      ...libraryFiles.map((path) => `${root}/${path}`),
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
      `${root}/scripts/check-operation.mjs`,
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
      const pkg = JSON.parse(
        await readFile(join(plan.directory, 'package.json'), 'utf8'),
      );
      expect(config).toHaveLength(1);
      expect(config[0].name).toBe('@nechao/dsh-mcp-apps');
      expect(pkg.dependencies[config[0].name]).toBe('0.4.3');
      expect(pkg.dependencies['dsh-mcp-apps']).toBeUndefined();
      for (const name of ['notion-review', 'language-feedback']) {
        expect(config[0].config.servers[name].allowAppToolCalls).toBe('deny');
      }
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
    expect(plan.bindings).toContain('cthu');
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
  for (const target of toolkitTargets) {
    const plan = await planToolkitTarget(release, target, paths);
    if (target !== 'chatgpt-web') {
      expect(plan.mcpBindings.cthu.url).toBe(
        'https://mcp.shadowsnexus.com/mcp',
      );
      expect(plan.bindings).toContain('anki-local');
      expect(plan.skills.map(({ name }) => name)).toContain('anki');
    } else expect(plan.bindings).not.toContain('anki');
    await buildToolkitPackage(plan, source);
  }
});
