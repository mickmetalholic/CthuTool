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

test('automatic Notion management routes to distinct library databases', async () => {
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
  ).toBe(true);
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

test('each new library page needs its own live, applicable template', async () => {
  const helper = join(
    source,
    'skills/notion-manage/scripts/check-operation.mjs',
  );
  const { checkOperation: check } = await import(pathToFileURL(helper).href);
  const book = {
    kind: 'create',
    source: 'query',
    matches: [],
    ambiguous: false,
    complete: true,
    library: 'books',
    templatesComplete: true,
    templates: [{ id: 'book', match: true }],
    canApply: true,
    template_id: 'book',
  };
  for (const changes of [
    { templatesComplete: false },
    { templates: [] },
    { templates: [{ id: 'book' }] },
    { templates: [{ id: 'book', match: false }] },
    { templates: [...book.templates, { id: 'other', match: true }] },
    { templates: [...book.templates, ...book.templates] },
    { canApply: false },
    { template_id: undefined },
    { template_id: 'stale' },
    { content: '' },
  ]) {
    expect(check({ ...book, ...changes }).action).toBe('block');
  }
  expect(check(book)).toEqual({ action: 'create', template_id: 'book' });
  const author = {
    ...book,
    library: 'people-organizations',
    templates: [
      { id: 'person', match: true },
      { id: 'band', match: false },
    ],
  };
  expect(check(author).action).toBe('block');
  expect(check({ ...author, template_id: 'band' }).action).toBe('block');
  expect(check({ ...author, template_id: 'person' })).toEqual({
    action: 'create',
    template_id: 'person',
  });
  const blocked = Bun.spawnSync(['node', helper], {
    stdin: Buffer.from(JSON.stringify(author)),
  });
  expect(blocked.exitCode).toBe(1);
  expect(JSON.parse(blocked.stdout.toString()).action).toBe('block');
});

test('no-template creation is limited to verified library exceptions', async () => {
  const helper = join(
    source,
    'skills/notion-manage/scripts/check-operation.mjs',
  );
  const { checkOperation: check } = await import(pathToFileURL(helper).href);
  const empty = {
    kind: 'create',
    source: 'views',
    matches: [],
    ambiguous: false,
    complete: true,
    templatesComplete: true,
    templates: [],
  };
  for (const path of libraryFiles) {
    const library = posix.basename(path, '.md');
    const input = { ...empty, library };
    expect(check(input).action).toBe(
      ['apps', 'belongings'].includes(library) ? 'create' : 'block',
    );
    expect(check({ ...input, templatesComplete: false }).action).toBe('block');
    expect(
      check({ ...input, templates: [{ id: 'live', match: true }] }).action,
    ).toBe('block');
  }
  const other = [{ id: 'other', match: false }];
  expect(check({ ...empty, library: 'apps', templates: other }).action).toBe(
    'block',
  );
  expect(check({ ...empty, library: 'belongings', templates: other })).toEqual({
    action: 'create',
    exception: 'belongings',
  });
  const knowledge = {
    ...empty,
    library: 'knowledge',
    templates: [{ id: 'article', match: false, ordinary: true }],
    manual: null,
    show: false,
    publication: true,
  };
  expect(check(knowledge)).toEqual({
    action: 'create',
    exception: 'Magazine Article',
  });
  expect(check({ ...knowledge, show: true, publication: false })).toEqual({
    action: 'create',
    exception: 'Podcast',
  });
  for (const changes of [
    { templates: [] },
    { templates: other },
    { templatesComplete: false },
    { template_id: 'article' },
    { manual: 'Article' },
    { show: true },
    { publication: false },
    { library: 'books' },
  ]) {
    expect(check({ ...knowledge, ...changes }).action).toBe('block');
  }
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
  expect(check(create)).toEqual({ action: 'block', reason: 'template' });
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
    for (const [name, implicit] of [
      ['notion-manage', true],
      ['notion-review-notes', false],
    ] as const) {
      const policy = plan.files[`skills/${name}/agents/openai.yaml`];
      expect(
        parseYaml(new TextDecoder().decode(policy)).policy
          .allow_implicit_invocation,
      ).toBe(implicit);
    }
    const workflow = [
      'workflow',
      'identity',
      'browser',
      'sources',
      'artwork',
    ].map((name) => `skills/metadata/references/${name}.md`);
    workflow.push(
      `${root}/SKILL.md`,
      'skills/notion/SKILL.md',
      'skills/notion/references/templates.md',
      'skills/english-story-retelling/SKILL.md',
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

test('all five hosts use one stdio cthu server with local adapters and remote fallback', async () => {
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
    expect(plan.bindings).not.toContain('anki-local');
    await buildToolkitPackage(plan, source);
    expect(
      await readFile(join(plan.directory, 'mcp/anki-local/server.mjs'), 'utf8'),
    ).toContain('collection.sync');
    const checkServer = (
      root: string,
      binding: { command: string; args: string[]; env: Record<string, string> },
    ) => {
      const entry = binding.args[0].replace(
        /^\$\{(?:CLAUDE_)?PLUGIN_ROOT\}/,
        root,
      );
      const child = Bun.spawnSync([binding.command, entry], {
        cwd: root,
        env: { ...process.env, ...binding.env },
        stdin: Buffer.from('{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n'),
      });
      expect(child.exitCode).toBe(0);
      const tools = JSON.parse(child.stdout.toString()).result.tools;
      expect(tools.map((t: { name: string }) => t.name)).toEqual(
        plan.mcpBindings.cthu.enabledTools,
      );
    };
    for (const name of [
      'anki-local',
      'obsidian',
      'logseq-reading',
      'logseq-tech-learning',
    ])
      expect(plan.bindings).not.toContain(name);
    for (const name of ['anki', 'logseq', 'obsidian']) {
      const skill = await readFile(
        join(plan.directory, 'skills', name, 'SKILL.md'),
        'utf8',
      );
      expect(skill).toBe(
        await readFile(join(source, 'skills', name, 'SKILL.md'), 'utf8'),
      );
      expect(skill).not.toContain('<!-- cthu:');
    }
    if (target === 'deepseek-harness') {
      const patch = parseYaml(
        await readFile(join(plan.directory, 'cordis.patch.yml'), 'utf8'),
      );
      const local = patch[0].insert.find(
        (entry: { config?: { serverName?: string } }) =>
          entry.config?.serverName === 'cthu',
      )?.config;
      expect(local).toMatchObject({
        transport: 'stdio',
        command: 'node',
        env: { CTHU_TOOLKIT_ANKI_LOCAL_URL: 'http://127.0.0.1:8766/api/v1' },
      });
      expect(local.args[0].__jsExpr).toContain(
        './node_modules/cthuagent/mcp/cthu/server.mjs',
      );
      const mcp = Bun.spawnSync(
        ['node', join(plan.directory, 'mcp/cthu/server.mjs')],
        {
          env: { ...process.env, ...local.env },
          stdin: Buffer.from(
            '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n',
          ),
        },
      );
      expect(mcp.exitCode).toBe(0);
      expect(JSON.parse(mcp.stdout.toString()).result.tools).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'anki_get_sync_status' }),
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
    expect(config.mcpServers.cthu).toMatchObject({
      command: 'node',
      env: { CTHU_TOOLKIT_ANKI_LOCAL_URL: 'http://127.0.0.1:8766/api/v1' },
    });
    checkServer(plan.directory, config.mcpServers.cthu);
    if (target === 'claude-3p') {
      const code = JSON.parse(
        await readFile(
          join(claudeCodePluginDirectory(plan), '.mcp.json'),
          'utf8',
        ),
      );
      checkServer(claudeCodePluginDirectory(plan), code.mcpServers.cthu);
      expect(code.mcpServers.cthu).toMatchObject({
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
      expect(plan.bindings).not.toContain('anki-local');
      expect(plan.skills.map(({ name }) => name)).toContain('anki');
    } else expect(plan.bindings).not.toContain('anki');
    await buildToolkitPackage(plan, source);
  }
});
