import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { runCommand } from 'citty';
import { strFromU8, unzipSync } from 'fflate';
import { parse as parseToml } from 'smol-toml';
import { parse as parseYaml } from 'yaml';
import { createAgentCommand } from '../../src/command/cthuagent.command';
import {
  formatToolkitStatus,
  toolkitStatusSource,
  toolkitStatusView,
  withToolkitProgress,
} from '../../src/command/cthuagent-output';
import {
  chcConfigPath,
  updateLogseqPath,
} from '../../src/domain/chc-config-store';
import {
  chatgptToolkitArchivePath,
  localToolkitTargets,
  planToolkitTarget as planTarget,
  readToolkitRelease,
  selectToolkitTargets,
  type ToolkitPaths,
  toolkitIconPath,
  toolkitId,
  toolkitTargets,
  webToolkitPluginId,
} from '../../src/domain/cthuagent';
import {
  buildToolkitPackage,
  claudeCodePluginDirectory,
  hermesBearerKeyEnv,
  hermesObsidianKeyEnv,
  toolkitMcpBridgeFile,
} from '../../src/domain/cthuagent-package';
import { logseqServers } from '../../src/domain/logseq-mcp';
import { claudeWorkSynced } from '../../src/infra/claude-work-sync';
import {
  dshNotion,
  dshNotionSpec,
  dshNotionStatus,
} from '../../src/infra/cthuagent-dsh';
import { configureHermesToolkitMcp } from '../../src/infra/cthuagent-hermes-mcp';
import {
  installToolkitTarget,
  waitForDshExit,
} from '../../src/infra/cthuagent-installers';
import { retainToolkitArtifacts } from '../../src/infra/cthuagent-retention';
import { prepareWebToolkit } from '../../src/infra/cthuagent-web';
import { processOutput } from '../../src/runtime/output';
import { displayWidth } from '../../src/runtime/terminal-text';

const source = join(import.meta.dir, '../../../../cthuagent');
const samplePath = 'skills/sample-skill/SKILL.md';
const markerPath = 'skills/sample-skill/references/release.md';
const sampleDeclaration = 'skills/sample-skill/distribution.yaml';
const mcpDeclaration = 'mcp/cthu/distribution.yaml';
const notionDeclaration = 'mcp/notion/distribution.yaml';
const coachDirectory = 'hooks/language-coach';
const coachDeclaration = `${coachDirectory}/distribution.yaml`;
const feedbackDirectory = 'mcp/language-feedback';
const feedbackDeclaration = `${feedbackDirectory}/distribution.yaml`;
const gatewayUrl = 'https://mcp.shadowsnexus.com/mcp';
const fixtureObsidianKey = 'fixture-obsidian-key';
const obsidianCoachSkills = [
  'english-coach',
  'english-englishpod',
  'english-pmpec',
  'japanese-coach',
  'japanese-shin-kanzen-n3',
];
const planToolkitTarget = planTarget;

let home: string;
let paths: ToolkitPaths;
let savedHermesHome: string | undefined;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'cthu-toolkit-test-'));
  savedHermesHome = process.env.HERMES_HOME;
  process.env.HERMES_HOME = join(home, '.hermes');
  paths = {
    home,
    state: join(home, 'state'),
    claudeRoot: join(home, 'Claude', 'org-plugins'),
    dshProfile: 'desktop',
  };
});
afterEach(async () => {
  if (savedHermesHome === undefined) delete process.env.HERMES_HOME;
  else process.env.HERMES_HOME = savedHermesHome;
  await rm(home, { recursive: true, force: true });
});

async function json(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value));
}

async function workInventory(version: string) {
  const root = join(
    home,
    process.platform === 'darwin'
      ? 'Library/Application Support'
      : 'AppData/Local',
    'Claude-3p/local-agent-mode-sessions/account/profile/cowork_plugins',
  );
  if (!paths.claudeRoot) throw new Error('Expected the test organization root');
  const source = join(paths.claudeRoot, toolkitId);
  const copy = join(root, 'org/org-provisioned', toolkitId);
  await json(join(source, '.claude-plugin/plugin.json'), {
    name: toolkitId,
    version,
  });
  await json(join(source, 'version.json'), { version });
  await cp(source, copy, { recursive: true });
  await json(join(copy, '.org-plugin-version'), { version });
  const inventory = join(root, 'installed_plugins.json');
  await json(inventory, {
    plugins: {
      [`${toolkitId}@org-provisioned`]: [{ version, installPath: copy }],
    },
  });
  return { copy, inventory, source };
}

type TargetName = (typeof toolkitTargets)[number];

function targetMatrix<T>(selected: Partial<Record<TargetName, T>>) {
  return Object.fromEntries(
    toolkitTargets.map((target) => [target, selected[target] ?? false]),
  ) as Record<TargetName, T | false>;
}

function enabledTargets(...selected: TargetName[]) {
  return targetMatrix(
    Object.fromEntries(selected.map((target) => [target, true])),
  );
}

async function fixtureSource() {
  const fixture = join(home, 'toolkit');
  await cp(source, fixture, { recursive: true });
  await json(join(fixture, mcpDeclaration), {
    targets: enabledTargets(...localToolkitTargets),
  });
  for (const name of [
    'anki-create-english-card',
    'anki-create-japanese-card',
    'cthutool-cli',
    'subtitles',
    'english-story-retelling',
    'metadata',
    'nas-library',
    'logseq',
    'logseq-tech-learning-learn',
    'notion',
    'notion-manage',
    'notion-review-notes',
    'obsidian',
    ...obsidianCoachSkills,
  ])
    await rm(join(fixture, 'skills', name), { recursive: true });
  await rm(join(fixture, 'mcp/notion-review'), { recursive: true });
  await rm(join(fixture, 'mcp/anki-local'), { recursive: true });
  await rm(join(fixture, 'mcp/logseq-reading'), { recursive: true });
  await rm(join(fixture, 'mcp/logseq-tech-learning'), { recursive: true });
  await rm(join(fixture, 'mcp/obsidian'), { recursive: true });
  await json(join(fixture, 'skills/anki/distribution.yaml'), {
    targets: enabledTargets(...localToolkitTargets),
  });
  return fixture;
}

async function desktopFixture() {
  const root = await fixtureSource();
  const distribution = { targets: enabledTargets('chatgpt-desktop') };
  await json(join(root, 'skills/anki/distribution.yaml'), distribution);
  await json(join(root, mcpDeclaration), distribution);
  await rm(join(root, notionDeclaration));
  await rm(join(root, coachDeclaration));
  return root;
}

async function fixtureSkill(root: string, name: string, declaration?: unknown) {
  const directory = join(root, 'skills', name);
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, 'SKILL.md'),
    `---\nname: ${name}\ndescription: Fixture for ${name}\n---\n`,
  );
  if (declaration)
    await json(join(directory, 'distribution.yaml'), declaration);
  return directory;
}

async function portableFixture() {
  const root = await desktopFixture();
  await fixtureSkill(root, 'sample-skill', {
    targets: enabledTargets(...toolkitTargets),
    resources: ['references/release.md'],
  });
  await mkdir(dirname(join(root, markerPath)), { recursive: true });
  await writeFile(join(root, markerPath), 'Fixture release reference');
  return root;
}

describe('CthuAgent', () => {
  test('Claude Work requires a consistent inventory, marker and full deployed contents', async () => {
    const version = '0.3.0';
    const { copy, source, inventory } = await workInventory(version);
    expect(await claudeWorkSynced(paths, version)).toBe(true);
    expect(await claudeWorkSynced(paths, '0.2.10')).toBe(false);
    await json(join(copy, '.org-plugin-version'), { version: '0.2.10' });
    expect(await claudeWorkSynced(paths, version)).toBe(false);
    await json(join(copy, '.org-plugin-version'), { version });
    await json(join(source, '.mcp.json'), { changed: true });
    expect(await claudeWorkSynced(paths, version)).toBe(false);
    await json(join(copy, '.mcp.json'), { changed: true });
    expect(await claudeWorkSynced(paths, version)).toBe(true);
    await json(inventory, {
      plugins: {
        [`${toolkitId}@org-provisioned`]: [{ version, installPath: source }],
      },
    });
    expect(await claudeWorkSynced(paths, version)).toBe(false);
    await writeFile(inventory, '{');
    expect(await claudeWorkSynced(paths, version)).toBe(false);
  });

  test('DSH waits for an observed exit and supports skipping or timing out', async () => {
    let checks = 0;
    const running = async () => ++checks < 2;
    expect(
      await waitForDshExit(running, { onWait: () => {}, intervalMs: 1 }),
    ).toBe(true);
    expect(checks).toBe(2);
    expect(await waitForDshExit(running, { onWait: (skip) => skip() })).toBe(
      false,
    );
    expect(
      await waitForDshExit(running, { onWait: () => {}, timeoutMs: 0 }),
    ).toBe(false);
    expect(checks).toBe(2);
  });
  test('all shared skill instructions and resources match the Web package byte for byte', async () => {
    const release = await readToolkitRelease(source);
    const web = await planTarget(release, 'chatgpt-web', paths);
    for (const target of localToolkitTargets) {
      const { files } = await planTarget(release, target, paths);
      for (const [path, contents] of Object.entries(web.files)) {
        expect(files[path]).toBeDefined();
        expect(Buffer.from(files[path]).equals(contents)).toBe(true);
      }
    }
  });
  test('both Logseq skills resolve the same study query guide on every target', async () => {
    const release = await readToolkitRelease(source);
    const guide = 'references/study-queries.md';
    for (const target of toolkitTargets) {
      const { files } = await planTarget(release, target, paths);
      const base = 'skills/logseq';
      const coach = 'skills/logseq-tech-learning-learn';
      expect(strFromU8(files[`${base}/SKILL.md`])).toContain(`](${guide})`);
      expect(strFromU8(files[`${coach}/SKILL.md`])).toContain(
        `](../logseq/${guide})`,
      );
      expect(strFromU8(files[`${base}/${guide}`])).toContain(
        'logseq-tech-learning_list_notes',
      );
    }
  });

  test('rotates only unchanged target artifacts and preserves the last published ZIP', async () => {
    const dir = (v: string, target: string) =>
      join(paths.state, 'artifacts', v, target);
    const stage = async (v: string) => {
      for (const target of [
        'chatgpt-web',
        'chatgpt-desktop',
        'antigravity',
        'hermes',
      ] as const) {
        await json(join(dir(v, target), 'nested', 'file.json'), { v });
        await retainToolkitArtifacts(paths, target, v);
      }
    };
    await json(join(paths.state, 'chatgpt-publication.json'), {
      version: '1.0.0',
    });
    await stage('1.0.0');
    await stage('1.0.1');
    await json(join(dir('1.0.0', 'hermes'), 'user.json'), {});
    await json(join(dir('0.9.0', 'antigravity'), 'unmanaged.json'), {});
    const cachedDesktop = join(
      home,
      '.codex',
      'plugins',
      'cache',
      'personal',
      toolkitId,
      '1.0.0',
    );
    await mkdir(cachedDesktop, { recursive: true });
    await stage('1.0.2');
    await access(dir('1.0.0', 'chatgpt-desktop'));
    await expect(access(dir('1.0.0', 'antigravity'))).rejects.toThrow();
    await access(dir('1.0.1', 'antigravity'));
    await access(dir('1.0.2', 'antigravity'));
    await access(dir('1.0.0', 'chatgpt-web'));
    await access(join(dir('1.0.0', 'hermes'), 'user.json'));
    await access(join(dir('0.9.0', 'antigravity'), 'unmanaged.json'));
    await json(join(paths.state, 'chatgpt-publication.json'), {
      version: '1.0.2',
    });
    await rm(cachedDesktop, { recursive: true });
    await stage('1.0.3');
    await expect(access(dir('1.0.0', 'chatgpt-desktop'))).rejects.toThrow();
    await expect(access(dir('1.0.0', 'chatgpt-web'))).rejects.toThrow();
  });

  test('Antigravity aggregates local graphs and preserves the full learning workflow', async () => {
    const release = await readToolkitRelease(source);
    for (const graph of logseqServers) {
      const root = join(home, graph.name);
      for (const sub of ['pages', 'journals'])
        await mkdir(join(root, sub), { recursive: true });
      await updateLogseqPath(home, graph, root);
    }
    const plan = await planToolkitTarget(release, 'antigravity', paths);
    const prefix = 'skills/logseq-tech-learning-learn/';
    const main = plan.files[`${prefix}SKILL.md`];
    expect(main.byteLength).toBeLessThan(24000);
    expect(strFromU8(main)).toContain('references/learning-path.md');
    expect(
      strFromU8(plan.files[`${prefix}references/learning-path.md`]),
    ).toContain('### Duplicate checks and page names');
    expect(strFromU8(plan.files['skills/logseq/SKILL.md'])).toContain(
      'logseq-reading_read_note',
    );
    expect(strFromU8(main)).toContain('logseq-tech-learning');
    await buildToolkitPackage(plan, source);
    const servers = JSON.parse(
      await readFile(join(plan.directory, 'mcp_config.json'), 'utf8'),
    ).mcpServers;
    expect(servers.cthu.command).toBe('node');
    expect(servers.cthu.env.CTHU_LOGSEQ_TECH_LEARNING).toBe(
      join(home, 'logseq-tech-learning'),
    );
    expect(servers.cthu.env.CTHU_LOGSEQ_READING).toBe(
      join(home, 'logseq-reading'),
    );
  });

  test('all six targets bind one public gateway without reading backend credentials', async () => {
    const release = await readToolkitRelease(source);
    const url = 'https://mcp.shadowsnexus.com/mcp';
    const root = join(home, 'test-vault');
    await mkdir(join(root, '.obsidian'), { recursive: true });
    await json(chcConfigPath(home), {
      obsidian: { vaultPath: root },
      mcp: {
        anki: { remote: { url: 'legacy-invalid' } },
        obsidian: { remote: { url: 'legacy-invalid' } },
        logseq: {
          reading: { localPath: 'remote' },
          techLearning: { localPath: 'remote' },
        },
      },
    });
    for (const target of toolkitTargets) {
      const plan = await planTarget(release, target, paths);
      expect(plan.mcpBindings.cthu.url).toBe(url);
      const tools = plan.mcpBindings.cthu.enabledTools;
      expect(new Set(tools).size).toBe(38);
      for (const prefix of [
        'anki',
        'obsidian',
        'logseq-reading',
        'logseq-tech-learning',
      ]) {
        expect(tools.some((name) => name.startsWith(`${prefix}_`))).toBe(true);
      }
      expect(tools.some((name) => name.includes('delete'))).toBe(false);
      for (const skill of [
        'anki',
        'obsidian',
        'logseq',
        'logseq-tech-learning-learn',
        ...obsidianCoachSkills,
      ])
        expect(plan.skills.some((s) => s.name === skill)).toBe(true);
      for (const name of [
        'anki',
        'obsidian-remote',
        'logseq-reading',
        'logseq-tech-learning',
      ])
        expect(plan.bindings).not.toContain(name);
      await buildToolkitPackage(plan, source);
      if (target === 'chatgpt-web') {
        const members = unzipSync(await readFile(plan.artifact));
        expect(Object.keys(members).length).toBeGreaterThan(0);
        for (const path of Object.keys(members))
          expect(path.startsWith(`${plan.pluginId}/skills/`)).toBe(true);
        expect(Object.keys(plan.stdioBindings)).toEqual([]);
        for (const file of Object.values(members))
          expect(strFromU8(file)).not.toContain(root);
        continue;
      }
      expect(plan.mcpBindings.cthu.localEnv?.CTHU_TOOLKIT_OBSIDIAN_VAULT).toBe(
        root,
      );
      for (const id of [
        'obsidian',
        'anki-local',
        'logseq-reading',
        'logseq-tech-learning',
      ]) {
        expect(plan.bindings).not.toContain(id);
        expect(plan.stdioBindings[id]).toBeUndefined();
      }
      expect(
        plan.mcpBindings.cthu.localEnv?.CTHU_TOOLKIT_ANKI_LOCAL_URL,
      ).toBeDefined();
      const filename =
        target === 'deepseek-harness'
          ? 'cordis.patch.yml'
          : target === 'hermes'
            ? 'mcp.json'
            : target === 'antigravity'
              ? 'mcp_config.json'
              : '.mcp.json';
      const config = await readFile(join(plan.directory, filename), 'utf8');
      expect(config).toContain(url);
      expect(config).not.toContain('Bearer ');
      expect(config).not.toContain('legacy-invalid');
      if (target === 'claude-3p')
        expect(
          await readFile(
            join(claudeCodePluginDirectory(plan), filename),
            'utf8',
          ),
        ).toContain(url);
    }
  });
  test('validates skill paths and cycles even behind an unavailable conditional MCP', async () => {
    const root = await fixtureSource();
    const target = 'chatgpt-desktop';
    const targets = enabledTargets(target);
    await fixtureSkill(root, 'child', { targets, requiresSkills: ['middle'] });
    await fixtureSkill(root, 'middle', { targets, requiresSkills: ['parent'] });
    await fixtureSkill(root, 'parent', { targets: enabledTargets('hermes') });
    const plan = async () =>
      planToolkitTarget(await readToolkitRelease(root), target, paths);
    await expect(plan()).rejects.toThrow('child → middle → parent');
    const file = join(root, 'skills/parent/distribution.yaml');
    await json(file, { targets, requiresSkills: ['parent'] });
    await expect(plan()).rejects.toThrow(
      'skill dependency cycle: child → middle → parent → parent',
    );
    await json(file, { targets, requiresSkills: ['child'] });
    await expect(plan()).rejects.toThrow('child → middle → parent → child');
    await json(file, { targets, requiresSkills: ['anki', 'anki'] });
    await expect(plan()).rejects.toThrow(
      'requiresSkills contains duplicate entry',
    );
    await json(file, { targets, requiresSkills: 'anki' });
    await expect(plan()).rejects.toThrow('requiresSkills must be a list');
    await json(file, { targets, requiresSkills: ['anki'] });
    const valid = await plan();
    expect(valid.skills.map((s) => s.name)).toEqual([
      'anki',
      'child',
      'middle',
      'parent',
    ]);
    const release = await readToolkitRelease(source);
    const ob = release.skills.find((s) => s.name === 'obsidian');
    if (!ob) throw Error('missing fixture');
    ob.requiresSkills = ['english-coach'];
    await expect(planToolkitTarget(release, target, paths)).rejects.toThrow(
      'skill dependency cycle',
    );
  });

  test('rejects retired direct server bindings even if a key exists locally', async () => {
    const fixture = await fixtureSource();
    for (const [name, key] of [
      ['anki', 'mcp.anki.remote.url'],
      ['obsidian-remote', 'mcp.obsidian.remote.url'],
      ['logseq-reading', 'mcp.logseq.reading.url'],
    ]) {
      const dir = join(fixture, 'mcp', name);
      await mkdir(dir, { recursive: true });
      await json(join(dir, 'distribution.yaml'), {
        targets: enabledTargets('hermes'),
      });
      await json(join(dir, 'mcp.yaml'), {
        transport: 'streamable-http',
        urlConfigKey: key,
      });
      await expect(readToolkitRelease(fixture)).rejects.toThrow('urlConfigKey');
      await rm(dir, { recursive: true });
    }
  });
  test('the shared Anki skill requires the gateway and card skills use the shared skill', async () => {
    const release = await readToolkitRelease(source);
    for (const missing of ['cthu']) {
      await expect(
        planToolkitTarget(
          { ...release, mcp: release.mcp.filter((s) => s.name !== missing) },
          'chatgpt-desktop',
          paths,
        ),
      ).rejects.toThrow(`has no ${missing} binding for anki`);
    }
    const plan = await planToolkitTarget(release, 'chatgpt-desktop', paths);
    for (const skill of plan.skills.filter((s) =>
      s.name.startsWith('anki-create-'),
    )) {
      expect(skill.dependencies).toEqual({
        requiresSkills: ['anki'],
        requires: [],
        requiresAny: [],
        whenAny: [],
      });
    }
    for (const name of ['anki', 'metadata', 'notion', 'obsidian', 'logseq']) {
      await expect(
        planToolkitTarget(
          { ...release, skills: release.skills.filter((s) => s.name !== name) },
          'chatgpt-desktop',
          paths,
        ),
      ).rejects.toThrow('missing skill dependency');
    }
  });

  test('ships the subtitle CLI skill on shell-capable targets only', async () => {
    const release = await readToolkitRelease(source);
    for (const target of toolkitTargets) {
      const plan = await planToolkitTarget(release, target, paths);
      expect(Boolean(plan.files['skills/subtitles/SKILL.md'])).toBe(
        target !== 'chatgpt-web',
      );
    }
  });

  test('packages the NAS library and its scripts for all local targets', async () => {
    const release = await readToolkitRelease(source);
    const resources = [
      'SKILL.md',
      'agents/openai.yaml',
      'references/audiobooks.md',
      'references/basketball.md',
      'references/calibre.md',
      'references/collection-checks.md',
      'references/comics.md',
      'references/emby.md',
      'references/media-validation.md',
      'references/media-health.md',
      'references/media-subtitles.md',
      'references/media-metadata.md',
      'references/jellyfin.md',
      'references/plex.md',
      'references/media-naming.md',
      'references/media-libraries.md',
      'references/games.md',
      'references/import.md',
      'references/library-map.md',
      'references/notion-lookup.md',
      'references/recycle-bin.md',
      'scripts/audiobooks.py',
      'scripts/audit-collection.mjs',
      'scripts/audit-nas.mjs',
      'scripts/compare-libraries.mjs',
      'scripts/nfo-reader.py',
      'scripts/audit-subtitles.mjs',
      'scripts/audit-metadata.mjs',
      'scripts/audit-media-health.mjs',
      'scripts/audit-ignore.mjs',
      'scripts/media-io.mjs',
      'scripts/walk-nas.mjs',
      'scripts/plan-nas.mjs',
      'scripts/nas-import-paths.mjs',
      'scripts/import-nas.mjs',
      'scripts/search-nas.mjs',
      'scripts/unc-client.mjs',
      'scripts/recycle-bin.mjs',
    ];
    for (const target of toolkitTargets) {
      const plan = await planToolkitTarget(release, target, paths);
      const expected = target !== 'chatgpt-web';
      expect(plan.skills.some((skill) => skill.name === 'nas-library')).toBe(
        expected,
      );
      for (const resource of resources) {
        const file = `skills/nas-library/${resource}`;
        expect(Boolean(plan.files[file])).toBe(expected);
        if (expected)
          expect(plan.files[file]).toEqual(
            new Uint8Array(await readFile(join(source, file))),
          );
      }
    }
  });

  test('the local tech graph ships only the full coach entry and serves the read-only inventory', async () => {
    const release = await readToolkitRelease(source);
    const root = join(home, 'Study');
    for (const sub of ['pages', 'journals'])
      await mkdir(join(root, sub), { recursive: true });
    await writeFile(join(root, 'pages', 'Example.md'), 'status:: #NOW');
    await updateLogseqPath(home, logseqServers[1], root);
    const plan = await planToolkitTarget(release, 'chatgpt-desktop', paths);
    expect(
      plan.files['skills/logseq-tech-learning-learn/SKILL.md'],
    ).toBeDefined();
    expect(plan.files['skills/learn/SKILL.md']).toBeUndefined();
    expect(plan.mcpBindings['logseq-tech-learning']).toBeUndefined();
    expect(plan.mcpBindings['logseq-reading']).toBeUndefined();
    expect(plan.stdioBindings['logseq-reading']).toBeUndefined();
    await buildToolkitPackage(plan, source);
    const { cthu } = JSON.parse(
      await readFile(join(plan.directory, '.mcp.json'), 'utf8'),
    ).mcpServers;
    expect(cthu.env.CTHU_LOGSEQ_TECH_LEARNING).toBe(root);
    // A remote-only selection must override any inherited local path.
    expect(cthu.env.CTHU_LOGSEQ_READING).toBe('');
    const child = spawnSync('node', cthu.args, {
      input:
        JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'logseq-tech-learning_list_notes',
            arguments: {},
          },
        }) + '\n',
      cwd: plan.directory,
      env: { ...process.env, ...cthu.env },
      encoding: 'utf8',
      windowsHide: true,
      timeout: 5000,
    });
    expect(child.status).toBe(0);
    const inventory = JSON.parse(
      JSON.parse(child.stdout).result.content[0].text,
    );
    expect(inventory).toEqual(['pages/Example.md']);
  });

  test('packages a keyless Obsidian adapter on all five local targets', async () => {
    const root = join(home, 'Local Vault');
    await mkdir(join(root, '.obsidian'), { recursive: true });
    await json(chcConfigPath(home), { obsidian: { vaultPath: root } });
    const release = await readToolkitRelease(source);
    for (const target of toolkitTargets) {
      const plan = await planToolkitTarget(release, target, paths);
      const local = target !== 'chatgpt-web';
      expect(plan.bindings).not.toContain('obsidian');
      for (const skill of plan.skills.filter(({ name }) =>
        name.startsWith('anki-create-'),
      )) {
        const instructions = strFromU8(
          plan.files[`skills/${skill.name}/SKILL.md`],
        );
        expect(instructions).toContain('anki_get_all_tags');
      }
      expect(
        Boolean(plan.files['skills/cthutool-cli/references/installation.md']),
      ).toBe(local);
      for (const name of [...obsidianCoachSkills, 'english-story-retelling']) {
        const skill = plan.skills.find((entry) => entry.name === name);
        expect(skill).toBeDefined();
        if (skill) {
          const folder = `skills/${name}`;
          const body = strFromU8(plan.files[`${folder}/SKILL.md`]);
          const metadata = parseYaml(
            strFromU8(plan.files[`${folder}/agents/openai.yaml`]),
          );
          const language = name.startsWith('english-') ? 'English' : 'Japanese';
          expect(metadata.interface.display_name).toStartWith(`${language} · `);
          expect(body).toContain(`# ${metadata.interface.display_name}`);
          expect(metadata.interface.default_prompt).toContain(`$${name}`);
          expect(metadata.policy.allow_implicit_invocation).toBe(false);
          if (name !== 'english-pmpec' && name !== 'english-story-retelling')
            expect(body).toContain(`state/${name}/`);
          for (const resource of skill.resources) {
            expect(plan.files[`skills/${name}/${resource}`]).toBeDefined();
          }
        }
        expect(
          Object.keys(plan.files).some((file) =>
            file.startsWith(`skills/${name}/state/`),
          ),
        ).toBe(false);
      }
      expect(
        !!plan.mcpBindings.cthu.localEnv?.CTHU_TOOLKIT_OBSIDIAN_VAULT,
      ).toBe(local);
      expect(!!plan.files['mcp/obsidian/server.mjs']).toBe(local);
      expect(plan.mcpBindings.obsidian).toBeUndefined();
      await buildToolkitPackage(plan, source);
      if (!local) {
        const members = unzipSync(await readFile(plan.artifact));
        expect(
          Object.keys(members).some((file) => file.includes('mcp/obsidian/')),
        ).toBe(false);
        expect(
          Object.values(members).some((file) =>
            strFromU8(file).includes(fixtureObsidianKey),
          ),
        ).toBe(false);
        continue;
      }
      if (target === 'deepseek-harness') {
        const config = parseYaml(
          await readFile(join(plan.directory, 'cordis.patch.yml'), 'utf8'),
        );
        const entry = config[0].insert.find(
          (entry: { config?: { serverName?: string } }) =>
            entry.config?.serverName === 'cthu',
        );
        expect(entry.config).toMatchObject({
          transport: 'stdio',
          serverName: 'cthu',
          command: 'node',
          env: { CTHU_TOOLKIT_OBSIDIAN_VAULT: root },
        });
        continue;
      }
      const file =
        target === 'antigravity'
          ? 'mcp_config.json'
          : target === 'hermes'
            ? 'mcp.json'
            : '.mcp.json';
      const config = await readFile(join(plan.directory, file), 'utf8');
      const binding = JSON.parse(config).mcpServers.cthu;
      expect(binding).toMatchObject({
        command: 'node',
        env: { CTHU_TOOLKIT_OBSIDIAN_VAULT: root },
      });
      expect(binding.headers).toBeUndefined();
      if (target === 'claude-3p') {
        expect(binding.type).toBe('stdio');
        const code = JSON.parse(
          await readFile(
            join(claudeCodePluginDirectory(plan), '.mcp.json'),
            'utf8',
          ),
        );
        expect(code.mcpServers.cthu).toEqual(binding);
      }
    }
    await json(chcConfigPath(home), {});
    const noKeys = await planToolkitTarget(release, 'chatgpt-desktop', paths);
    for (const key of ['obsidian.vaultPath'])
      expect(
        noKeys.skipped.some((item) =>
          item.reason.includes(`chc config set ${key}`),
        ),
      ).toBe(true);
    expect(
      (await planTarget(release, 'chatgpt-web', paths)).bindings,
    ).not.toContain('obsidian');
  });
  test('distribution summarizes skipped targets and keeps paths and errors available', async () => {
    const fixture = await desktopFixture();
    const release = await readToolkitRelease(fixture);
    const command = createAgentCommand({
      source: () => fixture,
      paths: () => paths,
      async install() {
        return { status: 'installed' };
      },
    });
    const chunks: string[] = [];
    const errors: string[] = [];
    const output = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    const errorOutput = spyOn(processOutput.stderr, 'write').mockImplementation(
      (chunk) => errors.push(chunk),
    );
    const oldExitCode = process.exitCode ?? 0;
    try {
      await runCommand(command, { rawArgs: ['distribute'] });
      const summary = chunks.pop() ?? '';
      expect(summary).toContain(`Distribution · ${release.version}`);
      expect(summary).toMatch(
        /ChatGPT Desktop[^\n]*Installed[^\n]*1 skill · 1 MCP/,
      );
      expect(summary).toContain('Skipped (4) · No package selected');
      expect(summary).not.toContain('ChatGPT Web');
      expect(summary).toContain('Antigravity · Hermes');
      expect(summary).not.toContain('artifacts');
      expect(errors.splice(0)).toEqual([
        '→ Reading CthuAgent release\n',
        '→ Distributing to ChatGPT Desktop\n',
      ]);

      await runCommand(command, {
        rawArgs: ['distribute', '--dry-run', '--details'],
      });
      const preview = chunks.pop() ?? '';
      expect(preview).toContain(`Preview · ${release.version}`);
      expect(preview).toContain('Skills  anki');
      expect(preview).toContain('MCP  cthu');
      expect(preview).toContain('Artifact  ');
      expect(preview).toContain('Destination  ');
      expect(preview).toContain('Files  mcp/cthu/server.mjs');
      expect(preview).toContain('skills/anki/SKILL.md');
      expect(preview).not.toContain(gatewayUrl);
      expect(errors).toEqual([]);

      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'chatgpt-desktop', '--json'],
      });
      expect(JSON.parse(chunks.pop() ?? '').result[0].status).toBe('installed');
      expect(errors).toEqual([]);
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'chatgpt-desktop', '--quiet'],
      });
      expect(chunks).toEqual([]);
      expect(errors).toEqual([]);

      await runCommand(command, {
        rawArgs: ['distribute', '--dry-run', '--quiet'],
      });
      expect(chunks).toEqual([]);
      expect(errors).toEqual([]);
      expect(process.exitCode ?? 0).toBe(0);
    } finally {
      output.mockRestore();
      errorOutput.mockRestore();
      process.exitCode = oldExitCode;
    }
  });

  test('distribution reports a pending phase before the installer returns and stops after failure', async () => {
    const lines: string[] = [];
    let notifyFirstUpdate = () => {};
    const firstUpdate = new Promise<void>((resolve) => {
      notifyFirstUpdate = resolve;
    });
    const output = spyOn(processOutput.stderr, 'write').mockImplementation(
      (line) => {
        lines.push(line);
        if (line.includes('elapsed')) notifyFirstUpdate();
      },
    );

    try {
      const running = withToolkitProgress(
        true,
        'Distributing to DeepSeek Harness',
        async (reportPhase) => {
          expect(lines).toEqual(['→ Distributing to DeepSeek Harness\n']);
          reportPhase('Installing plugin and dependencies');
          await firstUpdate;
          expect(lines[1]).toMatch(
            /DeepSeek Harness · Installing plugin and dependencies · \d+s elapsed/,
          );
          throw new Error('Installer failed');
        },
        10,
      );
      await expect(running).rejects.toThrow('Installer failed');
      const finished = lines.length;
      await Bun.sleep(40);
      expect(lines).toHaveLength(finished);
    } finally {
      output.mockRestore();
    }
  });

  test('status separates current package content from saved results and paths', async () => {
    const fixture = await fixtureSource();
    const release = await readToolkitRelease(fixture);
    const artifact = join(paths.state, 'old-chatgpt.zip');
    const destination = join(paths.home, 'private plugin');
    const failure = 'Invalid MCP declaration';
    const codex = {
      target: 'codex',
      version: release.version,
      status: 'failed',
      detail: failure,
    };
    const chatgpt = {
      target: 'chatgpt',
      version: '0.2.0',
      status: 'pending_publication',
      artifact,
      destination,
      detail: 'Publish the old package.',
    };
    await json(join(paths.state, 'results', 'codex.json'), codex);
    await json(join(paths.state, 'results', 'chatgpt.json'), chatgpt);
    const command = createAgentCommand({
      source: () => fixture,
      paths: () => paths,
      install: installToolkitTarget,
    });
    const chunks: string[] = [];
    const output = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    const oldExitCode = process.exitCode ?? 0;
    try {
      await runCommand(command, { rawArgs: ['status'] });
      const table = chunks.pop() ?? '';
      expect(table).toContain(`Source release ${release.version}`);
      expect(table).toMatch(/ChatGPT Desktop[^\n]*Failed/);
      expect(table).toMatch(/Skills\s+anki\s*│/);
      expect(table).toMatch(/MCP\s+cthu · language-feedback\s*│/);
      expect(table).toMatch(/Hooks\s+language-coach\s*│/);
      expect(table).toMatch(
        /ChatGPT Web[^\n]*Awaiting publication[^\n]*0\.2\.0/,
      );
      expect(table).toContain('No package');
      expect(table).toContain('! 1 failed');
      expect(table).toContain(failure);
      expect(table).not.toContain('Publish the old package.');
      expect(table).not.toContain('old-chatgpt.zip');
      expect(process.exitCode).toBe(1);

      await runCommand(command, { rawArgs: ['status', '--details'] });
      const expanded = chunks.pop() ?? '';
      expect(expanded).toContain('old-chatgpt.zip');
      expect(expanded).toContain('private plugin');
      await runCommand(command, { rawArgs: ['status', '--json'] });
      const jsonStatus = JSON.parse(chunks.pop() ?? '');
      expect(jsonStatus).toMatchObject({
        ok: false,
        command: 'agent status',
      });
      expect(jsonStatus.currentPlan.version).toBe(release.version);
      expect(
        jsonStatus.currentPlan.targets['chatgpt-desktop'].skills[0]
          .dependencies,
      ).toBeDefined();
      expect(jsonStatus.result.slice(0, 2)).toEqual([
        { ...codex, target: 'chatgpt-desktop' },
        { ...chatgpt, target: 'chatgpt-web' },
      ]);
      const web = {
        target: 'chatgpt-web',
        version: release.version,
        status: 'published',
      };
      await json(join(paths.state, 'results', 'chatgpt-web.json'), web);
      await runCommand(command, { rawArgs: ['status', '--json'] });
      expect(JSON.parse(chunks.pop() ?? '').result[1]).toEqual(web);
    } finally {
      output.mockRestore();
      process.exitCode = oldExitCode;
    }

    const compact = formatToolkitStatus(
      [{ target: 'chatgpt-web', result: chatgpt }],
      await toolkitStatusSource(release, paths, (rel, target, dirs) =>
        planToolkitTarget(rel, target, dirs),
      ),
      { columns: 30 },
    );
    expect(compact).toContain('No package');
    expect(compact.split('\n').every((line) => displayWidth(line) <= 30)).toBe(
      true,
    );
  });

  test('status keeps the saved inventory separate from the configuration-aware preview', async () => {
    const release = await readToolkitRelease(source);
    const target = 'chatgpt-desktop' as const;
    const saved = {
      version: '0.1.1',
      status: 'installed',
      skills: [{ name: 'legacy-skill' }],
      bindings: ['legacy-server'],
      hooks: ['old-hook'],
    };
    const rows = [{ target, result: saved }];
    const root = join(home, 'Reading');
    for (const folder of ['pages', 'journals'])
      await mkdir(join(root, folder), { recursive: true });
    await updateLogseqPath(home, logseqServers[0], root);
    const preview = await toolkitStatusSource(
      release,
      paths,
      (rel, target, dirs) => planToolkitTarget(rel, target, dirs),
    );
    const agent = toolkitStatusView(rows, preview).agents[0];
    expect(agent.skills.map((s) => s.name)).toContain('logseq');
    expect(agent.skills.map((s) => s.name)).toContain(
      'logseq-tech-learning-learn',
    );
    for (const name of ['learn', 'legacy-skill'])
      expect(agent.skills.map((s) => s.name)).not.toContain(name);
    expect(agent.mcp).toContain('cthu');
    expect(agent.mcp).not.toContain('logseq-reading');
    expect(agent.mcp).not.toContain('logseq-tech-learning');
    expect(agent.fields.join(' ')).toContain('legacy-skill');
    expect(agent.fields.join(' ')).toContain('legacy-server');
    expect(agent.fields.join(' ')).toContain('old-hook');
    const output = formatToolkitStatus(rows, preview, {
      columns: 104,
      color: false,
    });
    expect(output).toContain('Current plan');
    expect(output).toContain('Last recorded distribution');
    expect(output).not.toContain(fixtureObsidianKey);
    expect(JSON.stringify(agent)).not.toContain(root);
    expect(
      toolkitStatusView(
        [{ target, result: { status: 'installed' } }],
        preview,
      ).agents[0].fields.join(' '),
    ).toContain('unavailable');
    const optional = await toolkitStatusSource(
      release,
      paths,
      (rel, host, dirs) => planTarget(rel, host, dirs),
    );
    const current = toolkitStatusView(rows, optional).agents[0];
    expect(current.planError).toBeUndefined();
    expect(current.skipped).toContainEqual(
      expect.objectContaining({ kind: 'mcp', name: 'obsidian' }),
    );
    expect(current.fields.join(' ')).toContain('legacy-skill');
    const summary = formatToolkitStatus(rows, optional, {
      columns: 110,
      color: false,
    });
    expect(summary).toContain('Skipped (');
    expect(summary).toContain('Skills · anki');
    expect(summary).toContain('obsidian.vaultPath');
    expect(summary).not.toContain(fixtureObsidianKey);
    expect(
      toolkitStatusView(rows, {
        error: 'missing checkout',
      }).agents[0].fields.join(' '),
    ).toContain('legacy-skill');
  });

  test('status inspects current Notion bindings separately from saved inventory and OAuth', async () => {
    const release = await readToolkitRelease(source);
    const server = release.mcp.find((entry) => entry.name === 'notion');
    if (!server?.url || !paths.claudeRoot)
      throw new Error('Missing Notion fixture');
    const rows = [
      {
        target: 'hermes' as const,
        result: { status: 'installed', bindings: ['notion'] },
      },
      { target: 'claude-3p' as const, result: { status: 'not_distributed' } },
      {
        target: 'chatgpt-desktop' as const,
        result: { status: 'not_distributed' },
      },
    ];
    const preview = () =>
      toolkitStatusSource(release, paths, planToolkitTarget);
    const missing = toolkitStatusView(rows, await preview()).agents;
    expect(missing[0].notionMcp).toContain('Missing');
    expect(missing[0].fields.join(' ')).toContain('Recorded MCP');
    expect(missing[1].notionMcp).toContain('Work: Missing');
    expect(missing[2].notionMcp).toContain('Agent-managed');

    const config = join(home, '.hermes', 'config.yaml');
    const work = join(paths.claudeRoot, toolkitId, '.mcp.json');
    await json(config, {
      mcp_servers: { notion: { url: server.url, auth: 'oauth' } },
      other: 'private-setting',
    });
    await json(work, {
      mcpServers: { notion: { type: 'http', url: server.url, oauth: true } },
    });
    const configured = await preview();
    const view = toolkitStatusView(rows, configured);
    expect(view.agents[0].notionMcp).toContain('Configured (OAuth)');
    expect(view.agents[1].notionMcp).toContain('Code: Agent-managed');
    const output = formatToolkitStatus(rows, configured, {
      columns: 104,
      color: false,
    });
    expect(output).toContain('Work: Configured (OAuth)');
    expect(output).not.toContain('private-setting');
    expect(output).not.toContain(server.url);

    await writeFile(
      config,
      'mcp_servers: { notion: { auth: oauth, url: private-setting } }',
    );
    await writeFile(work, 'private-setting');
    const broken = toolkitStatusView(rows, await preview()).agents;
    expect(broken[0].notionMcp).toContain('Config mismatch');
    expect(broken[1].notionMcp).toContain('Unreadable config');
    expect(JSON.stringify(broken)).not.toContain('private-setting');
  });

  test('status lists planned contents and the different Claude Work and Code MCP servers', async () => {
    const release = await readToolkitRelease(source);
    const root = join(home, 'Vault');
    await mkdir(join(root, '.obsidian'), { recursive: true });
    await json(chcConfigPath(home), { obsidian: { vaultPath: root } });
    const configured = await toolkitStatusSource(
      release,
      paths,
      (rel, target, dirs) => planTarget(rel, target, dirs),
    );
    const rows = [
      {
        target: 'chatgpt-desktop' as const,
        result: { status: 'not_distributed' },
      },
      { target: 'claude-3p' as const, result: { status: 'not_distributed' } },
    ];
    const status = formatToolkitStatus(rows, configured, {
      columns: 104,
      color: false,
    });
    expect(status).toContain('anki-create-english-card');
    expect(status).toContain('Create English Expression Anki notes');
    expect(status).toContain('anki-create-japanese-card');
    expect(status).toContain('language-coach');
    expect(status).toMatch(/MCP \(Work\)\s+cthu/);
    expect(status).toMatch(/MCP \(Code\)\s+cthu/);
    const claude = toolkitStatusView(rows, configured).agents[1];
    expect(claude.mcp).toContain('notion-review');
    expect(claude.codeMcp).not.toContain('notion-review');
    expect(claude.mcp).toContain('cthu');
    expect(claude.codeMcp).toEqual(['cthu']);
    for (const columns of [16, 30, 60, 104, 120, 144]) {
      for (const color of [false, true]) {
        const rendered = stripVTControlCharacters(
          formatToolkitStatus(rows, configured, { columns, color }),
        );
        expect(
          rendered
            .split('\n')
            .filter(Boolean)
            .every((line) => displayWidth(line) === columns),
        ).toBe(true);
      }
    }
    const wide = formatToolkitStatus(rows, configured, {
      columns: 144,
      color: false,
    });
    expect(wide).toMatch(/ChatGPT Desktop[^\n]*│ {2}│[^\n]*Claude Desktop/);
    expect(status).toContain('╭');
    expect(status).toContain('╰');
  });

  test('the native status viewer handles mouse navigation, scrolling, resize and Escape', async () => {
    const release = await readToolkitRelease(source);
    const configured = await toolkitStatusSource(
      release,
      paths,
      (rel, target, dirs) => planToolkitTarget(rel, target, dirs),
    );
    const view = toolkitStatusView(
      toolkitTargets.map((target) => ({
        target,
        result: { status: 'installed', version: release.version },
      })),
      configured,
    );
    view.agents[0].skills.push(
      ...Array.from({ length: 30 }, (_, index) => ({
        name: `extra-skill-${index + 1}`,
        description: undefined,
      })),
    );
    const built = await Bun.build({
      entrypoints: [
        join(import.meta.dir, '../../src/command/cthuagent-tui.ts'),
      ],
      target: 'node',
    });
    expect(built.success).toBe(true);
    const entry = join(home, 'status-view.mjs');
    await writeFile(entry, await built.outputs[0].text());
    // Exercise Node and its FFI, even when the unit test runner is Bun.
    const result = spawnSync(
      'node',
      [
        '--experimental-ffi',
        '--disable-warning=ExperimentalWarning',
        '--input-type=module',
        '-e',
        `
        import assert from 'node:assert/strict';
        import { readFileSync } from 'node:fs';
        import { pathToFileURL } from 'node:url';
        import * as ui from '@opentui/core';
        import { createTestRenderer } from '@opentui/core/testing';
        const { mountToolkitStatus } = await import(pathToFileURL(process.argv[1]).href);
        const view = JSON.parse(readFileSync(0, 'utf8'));
        const setup = await createTestRenderer({ width: 100, height: 20, backgroundColor: ui.RGBA.defaultBackground() });
        const unmount = mountToolkitStatus(ui, setup.renderer, view);
        const frame = () => setup.captureCharFrame();
        const locate = (query) => {
          const lines = frame().split('\\n');
          const y = lines.findIndex(line => line.includes(query));
          assert.ok(y >= 0, query);
          return { x: lines[y].indexOf(query) + 1, y };
        };
        const click = async (query) => {
          const { x, y } = locate(query);
          await setup.mockMouse.click(x, y);
          await setup.renderOnce();
          assert.ok(setup.captureSpans().lines.flatMap(line => line.spans).every(span => span.bg.intent === 'default' || span.bg.a === 0));
        };
        try {
          await setup.renderOnce();
          assert.ok(frame().includes('anki-create-english-card'));
          assert.ok(frame().includes('Create English Expression Anki notes'));
          assert.ok(frame().includes('MCP · cthu'));
          assert.ok(frame().includes('Skills · anki'));
          assert.ok(frame().includes('cthu'));
          assert.ok(frame().includes('6 agents'));
          assert.equal(frame().split('╭').length - 1, 1);
          assert.ok(frame().includes('Esc Exit'));
          await setup.mockInput.pressArrow('down');
          await setup.renderOnce();
          assert.ok(frame().includes('anki-create-english-card'));
          await setup.mockInput.pressArrow('right');
          await setup.renderOnce();
          assert.ok(frame().includes('cthu'));
          await setup.mockInput.pressArrow('left');
          await setup.mockInput.pressArrow('up');
          await setup.renderOnce();
          assert.ok(frame().includes('anki-create-english-card'));
          const at = locate('•  anki');
          // Wrapped descriptions change the number of rows before the test skills.
          assert.ok(!frame().includes('extra-skill-'));
          while (!frame().includes('extra-skill-')) {
            const previous = frame();
            await setup.mockMouse.scroll(at.x, at.y, 'down');
            await setup.renderOnce();
            assert.notEqual(frame(), previous, 'Skills stopped scrolling before reaching the test entries');
          }
          assert.ok(!frame().includes('anki-create-english-card'));
          await click('ChatGPT Web');
          assert.ok(frame().includes('anki-create-english-card'));
          assert.ok(!frame().includes('extra-skill-'));
          await click('MCP 1');
          assert.ok(frame().includes('cthu'));
          await click('Claude Desktop');
          await click('MCP ' + view.agents.find((agent) => agent.target === 'claude-3p').mcp.length);
          assert.ok(frame().includes('Notion MCP'));
          assert.ok(frame().includes('Work'));
          assert.ok(frame().includes('Code'));
          assert.ok(frame().includes('notion-review'));
          await click('Hooks 1');
          assert.ok(frame().includes('language-coach'));
          await click('Status');
          assert.ok(frame().includes('Last recorded distribution'));
          setup.renderer.resize(64, 16);
          await setup.renderOnce();
          await click('Skills');
          assert.ok(frame().includes('anki'));
          setup.renderer.resize(54, 13);
          await setup.renderOnce();
          assert.ok(frame().split('\\n').some(line => line.includes('Claude Desktop    │')));
          for (const tab of ['Skills', 'MCP', 'Hooks', 'Status'])
            assert.ok(frame().includes(tab));
          setup.renderer.resize(45, 10);
          await setup.renderOnce();
          assert.ok(frame().includes('Enlarge the terminal'));
          setup.renderer.resize(80, 24);
          await setup.renderOnce();
          assert.ok(frame().includes('6 agents'));
          assert.ok(frame().includes('Esc Exit'));
          await setup.mockInput.pressEscape();
          await setup.renderer.closed;
        } finally {
          unmount();
          setup.renderer.destroy();
          await setup.renderer.closed;
        }
      `,
        entry,
      ],
      {
        cwd: join(import.meta.dir, '../..'),
        input: JSON.stringify(view),
        encoding: 'utf8',
        timeout: 15000,
      },
    );
    expect(result.status, result.stderr || result.stdout).toBe(0);
  });

  test('CLI preview is read only, and a retry affects only the failed target', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const validator = await fixtureSkill(fixture, 'hermes-check', {
      targets: enabledTargets('hermes'),
      resources: ['missing.md'],
    });
    await writeFile(join(validator, 'missing.md'), 'Fixture');
    const calls: string[] = [];
    const command = createAgentCommand({
      source: () => fixture,
      paths: () => paths,
      inspectCode: async () => ({
        status: 'installed',
        version: release.version,
      }),
      async install(plan) {
        calls.push(plan.target);
        if (plan.target === 'claude-3p') return { status: 'pending_sync' };
        return { status: 'installed' };
      },
    });
    const chunks: string[] = [];
    const output = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    const oldExitCode = process.exitCode;
    try {
      await runCommand(command, {
        rawArgs: ['distribute', '--dry-run', '--json'],
      });
      expect(calls).toEqual([]);
      await expect(access(paths.state)).rejects.toThrow();
      expect(chunks).toHaveLength(1);
      const preview = JSON.parse(chunks.pop() ?? '').result;
      expect(preview.map((row: { target: string }) => row.target)).toEqual(
        localToolkitTargets,
      );
      expect(preview).toHaveLength(5);
      expect(preview.map((row: { pluginId: string }) => row.pluginId)).toEqual(
        Array(5).fill('cthuagent'),
      );
      expect(preview[0].skills[1].resources).toEqual(['references/release.md']);
      expect(preview[0].files).toEqual([
        toolkitMcpBridgeFile,
        'mcp/cthu/bridge.mjs',
        'mcp/cthu/tools.json',
        'mcp/cthu/anki.mjs',
        'mcp/cthu/markdown.mjs',
        'skills/anki/SKILL.md',
        samplePath,
        markerPath,
        toolkitIconPath,
      ]);
      expect(preview[0].destination).toContain('cthuagent');
      expect(JSON.stringify(preview)).not.toContain(gatewayUrl);
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'all', '--dry-run', '--json'],
      });
      const missing = JSON.parse(chunks.pop() ?? '').result;
      expect(missing.map((row: { target: string }) => row.target)).toEqual(
        localToolkitTargets,
      );
      expect(missing[0].status).toBe('planned');
      expect(missing[0].bindings).toContain('cthu');
      expect(
        missing
          .slice(1)
          .every((row: { status: string }) => row.status === 'planned'),
      ).toBe(true);
      await expect(access(paths.state)).rejects.toThrow();

      await rm(join(validator, 'missing.md'));
      await runCommand(command, {
        rawArgs: ['distribute', '--json'],
      });
      expect(calls).toEqual(
        localToolkitTargets.filter((target) => target !== 'hermes'),
      );
      expect(chunks).toHaveLength(1);
      const result = JSON.parse(chunks.pop() ?? '');
      expect(result.ok).toBe(false);
      const failed = result.result.find(
        (row: { target: string }) => row.target === 'hermes',
      );
      expect(failed.status).toBe('failed');
      expect(failed.detail).toMatch(/hermes skill hermes-check: .*missing.md/);
      expect(process.exitCode).toBe(1);

      await writeFile(join(validator, 'missing.md'), 'Fixture');
      process.exitCode = 0;
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'hermes', '--json'],
      });
      expect(calls).toHaveLength(5);
      expect(calls.at(-1)).toBe('hermes');
      expect(JSON.parse(chunks.pop() ?? '').ok).toBe(true);
      await runCommand(command, { rawArgs: ['status', '--json'] });
      const claude = JSON.parse(chunks.pop() ?? '').result.find(
        (row: { target: string }) => row.target === 'claude-3p',
      );
      expect(claude.status).toBe('pending_sync');
      await json(join(paths.state, 'claude-3p-sync.json'), {
        version: claude.version,
        pluginId: claude.pluginId,
        marker: 'observed-release-marker',
      });
      await runCommand(command, { rawArgs: ['status', '--json'] });
      expect(
        JSON.parse(chunks.pop() ?? '').result.find(
          (row: { target: string }) => row.target === 'claude-3p',
        ).status,
      ).toBe('pending_sync');
      await workInventory(claude.version);
      await runCommand(command, { rawArgs: ['status', '--json'] });
      expect(
        JSON.parse(chunks.pop() ?? '').result.map(
          (row: { status: string }) => row.status,
        ),
      ).toEqual(
        toolkitTargets.map((target) =>
          target === 'chatgpt-web' ? 'not_distributed' : 'installed',
        ),
      );

      const installedChatGpt = join(paths.state, 'results', 'chatgpt-web.json');
      await expect(access(installedChatGpt)).rejects.toThrow();
      for (const target of ['chatgpt-web', 'chatgpt']) {
        for (const options of [[], ['--dry-run']]) {
          await runCommand(command, {
            rawArgs: ['distribute', '--target', target, '--json', ...options],
          });
          const failure = JSON.parse(chunks.pop() ?? '');
          expect(failure.error.code).toBe('invalid_option');
          expect(failure.error.message).toContain('$publish-chatgpt-plugin');
          expect(process.exitCode).not.toBe(0);
        }
      }
      expect(calls).toHaveLength(5);
      await expect(access(installedChatGpt)).rejects.toThrow();
    } finally {
      output.mockRestore();
      process.exitCode = oldExitCode;
    }
  });

  test('Claude preview, distribution, and status show Work and Code', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const command = createAgentCommand({
      source: () => fixture,
      paths: () => paths,
      inspectCode: async () => ({
        status: 'failed',
        version: release.version,
        detail: 'Claude Code CLI unavailable. Retry distribution.',
      }),
      async install(plan) {
        return {
          status: 'failed',
          surfaces: {
            desktop: {
              status: 'pending_sync',
              version: plan.version,
              artifact: plan.artifact,
              destination: plan.destination,
            },
            code: {
              status: 'failed',
              version: plan.version,
              detail: 'Claude Code CLI unavailable. Retry distribution.',
            },
          },
        };
      },
    });
    const chunks: string[] = [];
    const errors: string[] = [];
    const output = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    const errorOutput = spyOn(processOutput.stderr, 'write').mockImplementation(
      (chunk) => errors.push(chunk),
    );
    const oldExitCode = process.exitCode;
    try {
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'claude-3p', '--dry-run'],
      });
      const preview = chunks.pop() ?? '';
      expect(preview).toContain('Claude Desktop (3P)');
      expect(preview).toContain('Work  ○ Planned');
      expect(preview).toContain('Code  ○ Planned');
      expect(preview).toContain('claude-code-marketplace');
      await expect(access(paths.state)).rejects.toThrow();

      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'claude-3p'],
      });
      const distribution = chunks.pop() ?? '';
      expect(distribution).toContain('Work  ◐ Awaiting sync');
      expect(distribution).toContain('Code  ! Failed');
      expect(distribution).toContain('Claude Code CLI unavailable');
      await runCommand(command, { rawArgs: ['status', '--json'] });
      const status = JSON.parse(chunks.pop() ?? '').result.find(
        (row: { target: string }) => row.target === 'claude-3p',
      );
      expect(status.status).toBe('failed');
      expect(status.surfaces.desktop.status).toBe('pending_sync');
      expect(status.surfaces.code.status).toBe('failed');
      await runCommand(command, { rawArgs: ['status'] });
      const humanStatus = chunks.pop() ?? '';
      expect(humanStatus).toContain('Work  ◐ Awaiting sync');
      expect(humanStatus).toContain('Code  ! Failed');
    } finally {
      output.mockRestore();
      errorOutput.mockRestore();
      process.exitCode = oldExitCode;
    }
  });
  test('plans each release without writing and applies target selections', async () => {
    const release = await readToolkitRelease(await fixtureSource());
    expect(release.mcp.map(({ name }) => name)).toEqual(['cthu', 'notion']);
    for (const target of toolkitTargets) {
      const plan = await planToolkitTarget(release, target, paths);
      const hasAnki = target !== 'chatgpt-web';
      const hasIcon = [
        'chatgpt-desktop',
        'antigravity',
        'deepseek-harness',
      ].includes(target);
      expect(plan.skills.map((skill) => skill.name)).toEqual(
        hasAnki ? ['anki'] : [],
      );
      const hasCard = [
        'chatgpt-desktop',
        'antigravity',
        'deepseek-harness',
      ].includes(target);
      const hasCoach = hasCard || target === 'hermes' || target === 'claude-3p';
      expect(plan.bindings).toEqual([
        ...(hasAnki ? ['cthu'] : []),
        ...(['hermes', 'claude-3p', 'deepseek-harness'].includes(target)
          ? ['notion']
          : []),
        ...(hasCard ? ['language-feedback'] : []),
      ]);
      expect(plan.hooks.map(({ name }) => name)).toEqual(
        hasCoach ? ['language-coach'] : [],
      );
      expect(Object.keys(plan.files)).toEqual([
        ...(hasAnki
          ? [
              toolkitMcpBridgeFile,
              'mcp/cthu/bridge.mjs',
              'mcp/cthu/tools.json',
              'mcp/cthu/anki.mjs',
              'mcp/cthu/markdown.mjs',
            ]
          : []),
        ...(hasCoach
          ? [`${coachDirectory}/${target}.mjs`, `${coachDirectory}/coach.mjs`]
          : []),
        ...(hasCard
          ? [`${feedbackDirectory}/server.mjs`, `${feedbackDirectory}/v1.html`]
          : []),
        ...(hasAnki ? ['skills/anki/SKILL.md'] : []),
        ...(hasIcon ? [toolkitIconPath] : []),
      ]);
    }
    await expect(access(paths.state)).rejects.toThrow();
    expect(selectToolkitTargets('codex')).toEqual(['chatgpt-desktop']);
    expect(() => selectToolkitTargets('chatgpt')).toThrow(
      '$publish-chatgpt-plugin',
    );
    expect(() => selectToolkitTargets(undefined)).toThrow('Use --target');
    const fixture = await fixtureSource();
    await fixtureSkill(fixture, 'zeta-chat', {
      targets: enabledTargets('chatgpt-web'),
    });
    await fixtureSkill(fixture, 'alpha-chat', {
      targets: enabledTargets('chatgpt-web'),
    });
    await fixtureSkill(fixture, 'local-only');
    const subset = await readToolkitRelease(fixture);
    expect(
      (await planToolkitTarget(subset, 'chatgpt-web', paths)).skills.map(
        (skill) => skill.name,
      ),
    ).toEqual(['alpha-chat', 'zeta-chat']);
    expect(
      (await planToolkitTarget(subset, 'chatgpt-desktop', paths)).skills.map(
        (skill) => skill.name,
      ),
    ).toEqual(['anki']);
  });

  test('requires companion MCP target declarations and honors disabled targets', async () => {
    const fixture = await fixtureSource();
    const declarationPath = join(fixture, feedbackDeclaration);
    await json(declarationPath, {
      targets: enabledTargets('antigravity', 'deepseek-harness'),
    });
    const release = await readToolkitRelease(fixture);
    await expect(
      planToolkitTarget(release, 'chatgpt-desktop', paths),
    ).rejects.toThrow(
      'Companion MCP language-feedback is disabled for chatgpt-desktop',
    );
    expect(
      (await planToolkitTarget(release, 'antigravity', paths)).bindings,
    ).toContain('language-feedback');
    await json(declarationPath, { targets: { 'chatgpt-desktop': true } });
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'missing: chatgpt-web',
    );
  });

  test('plans a hook-only package and validates the coach declaration before writing', async () => {
    const fixture = await fixtureSource();
    const declarationPath = join(fixture, coachDeclaration);
    const setup = {
      resources: ['coach.mjs'],
      targets: targetMatrix({ hermes: { feedback: 'markdown' } }),
    };
    await rm(join(fixture, 'skills/anki/distribution.yaml'));
    await rm(join(fixture, mcpDeclaration));
    await rm(join(fixture, notionDeclaration));
    await json(declarationPath, setup);
    const command = createAgentCommand({
      source: () => fixture,
      paths: () => paths,
      async install() {
        throw new Error('Preview must not install');
      },
    });
    const chunks: string[] = [];
    const output = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    try {
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'hermes', '--dry-run', '--json'],
      });
      expect(JSON.parse(chunks.pop() ?? '').result[0]).toMatchObject({
        status: 'planned',
        hooks: ['language-coach'],
        skills: [],
        bindings: [],
      });
    } finally {
      output.mockRestore();
    }
    for (const [target, feedback, error] of [
      ['chatgpt-web', 'markdown', 'hook adapter is unavailable'],
      ['antigravity', 'absent-mcp', 'absent-mcp'],
      ['hermes', 'language-feedback', 'Card presentation is unavailable'],
      ['claude-3p', 'language-feedback', 'Card presentation is unavailable'],
    ] as const) {
      await json(declarationPath, {
        ...setup,
        targets: targetMatrix({ [target]: { feedback } }),
      });
      await expect(
        planToolkitTarget(await readToolkitRelease(fixture), target, paths),
      ).rejects.toThrow(error);
    }
    await json(declarationPath, {
      ...setup,
      targets: { hermes: { feedback: 'markdown' } },
    });
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'missing: chatgpt-desktop',
    );
    await json(declarationPath, {
      ...setup,
      targets: targetMatrix({ hermes: true }),
    });
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'hermes must be a mapping',
    );
    await json(declarationPath, { ...setup, targets: targetMatrix({}) });
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'targets must select at least one target',
    );
    await json(declarationPath, {
      ...setup,
      targets: {
        ...setup.targets,
        nowhere: { feedback: 'markdown' },
      },
    });
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'Unknown target: nowhere',
    );
    await json(declarationPath, { ...setup, resources: ['../outside.mjs'] });
    await expect(
      planToolkitTarget(await readToolkitRelease(fixture), 'hermes', paths),
    ).rejects.toThrow('Invalid skill resource path');
    await json(declarationPath, setup);
    await rm(join(fixture, coachDirectory, 'hermes.mjs'));
    await expect(
      planToolkitTarget(await readToolkitRelease(fixture), 'hermes', paths),
    ).rejects.toThrow('hermes.mjs');
    await expect(access(paths.state)).rejects.toThrow();
  });

  test('DeepSeek packages one native balance client and keeps Notion OAuth in the official bundle', async () => {
    const plan = await planTarget(
      await readToolkitRelease(source),
      'deepseek-harness',
      paths,
    );
    await buildToolkitPackage(plan, source);
    expect(plan.mcpBindings.notion).toMatchObject({
      auth: 'oauth',
      url: 'https://mcp.notion.com/mcp',
    });
    const pkg = JSON.parse(
      await readFile(join(plan.directory, 'package.json'), 'utf8'),
    );
    const patch = await readFile(
      join(plan.directory, 'cordis.patch.yml'),
      'utf8',
    );
    expect(patch).toContain('cthuagent/account-balance');
    expect(patch).not.toContain('@dsh-local/');
    expect(patch).not.toContain('serverName: notion\n');
    expect(pkg.dsh.client.platform).toBe('web');
    const client = await readFile(
      join(plan.directory, pkg.exports['./client']),
      'utf8',
    );
    expect(client).toContain("id: 'cthuagent'");
    expect(client).toContain('conversation.composer.dock');
    const host = await import(
      pathToFileURL(join(plan.directory, pkg.exports['./account-balance'])).href
    );
    let reads = 0;
    let logout!: () => void;
    let route!: { path: string; fetch: (req: Request) => Promise<Response> };
    host.apply({
      on(name: string, callback: () => void) {
        if (name === 'deepseek-account/signed-out') logout = callback;
      },
      effect(setup: () => void) {
        setup();
      },
      connection: {
        fetch: {
          register(value: typeof route) {
            route = value;
          },
        },
      },
      deepseekAccount: {
        getState: async () => ({
          links: { usageUrl: 'https://platform.deepseek.com/usage' },
        }),
        getBalance: async () => {
          reads++;
          return {
            status: 'ready',
            value: [{ currency: 'CNY', balance: '10', token: 'private' }],
            bonusWallets: [],
          };
        },
      },
    });
    expect(client).toContain(route.path);
    const snapshot = async () =>
      (await route.fetch(new Request(`https://localhost${route.path}`))).json();
    const [response] = await Promise.all([snapshot(), snapshot()]);
    expect(response).toMatchObject({
      value: { wallets: [{ currency: 'CNY', balance: '10' }] },
    });
    expect(JSON.stringify(response)).not.toContain('private');
    expect(reads).toBe(1);
    logout();
    await snapshot();
    expect(reads).toBe(2);
  });

  test('DeepSeek provider respects all packaged skill invocation policies and preserves manual access', async () => {
    const release = await readToolkitRelease(source);
    const plan = await planTarget(release, 'deepseek-harness', paths);
    await buildToolkitPackage(plan, source);
    const provider = await import(
      pathToFileURL(join(plan.directory, 'provider.mjs')).href
    );
    expect(provider.name).toBe('cthuagent');
    type Provider = {
      list: () => Promise<
        {
          name: string;
          invocation: { modelInvocable: boolean; userInvocable: boolean };
        }[]
      >;
    };
    let loaded: Provider | undefined;
    provider.apply({
      skills: {
        registerProvider: (build: () => Provider) => {
          loaded = build();
        },
      },
    });
    if (!loaded) throw new Error('No provider registered');
    const entries = await loaded.list();
    expect(entries).toHaveLength(plan.skills.length);
    for (const { name, invocation } of entries) {
      const metadata = plan.files[`skills/${name}/agents/openai.yaml`];
      const implicit = metadata
        ? parseYaml(strFromU8(metadata)).policy?.allow_implicit_invocation
        : undefined;
      expect(invocation).toEqual({
        modelInvocable: implicit ?? true,
        userInvocable: true,
      });
    }
    for (const skill of plan.skills.filter((entry) =>
      obsidianCoachSkills.includes(entry.name),
    )) {
      expect(skill.description).toContain(`$${skill.name}`);
      const body = strFromU8(plan.files[`skills/${skill.name}/SKILL.md`]).split(
        '---',
      )[2];
      expect(body).toContain(`Start only on \`$${skill.name}\`.`);
    }
    expect(entries.some((entry) => entry.name === 'learn')).toBe(false);
    for (const name of [
      'logseq-tech-learning-learn',
      'english-story-retelling',
      ...obsidianCoachSkills,
    ])
      expect(
        entries.find((entry) => entry.name === name)?.invocation.modelInvocable,
      ).toBe(false);
    expect(
      entries.find((entry) => entry.name === 'nas-library')?.invocation
        .modelInvocable,
    ).toBe(true);
  });

  test('retains the coaching rules through all packaged hook input formats', async () => {
    const release = await readToolkitRelease(source);
    const english = 'Please correct my English: She go to school.';
    const chinese = '帮我解释一下这个 hook 的用法';
    const longPaste = '一段很长的粘贴材料用来验证结尾的英文问题。'.repeat(12);
    for (const target of [
      'chatgpt-desktop',
      'antigravity',
      'hermes',
      'claude-3p',
    ] as const) {
      const plan = await planToolkitTarget(release, target, paths);
      await buildToolkitPackage(plan, source);
      const entry = join(plan.directory, coachDirectory, `${target}.mjs`);
      const runHook = (input: string) => {
        const result = Bun.spawnSync(
          [
            'node',
            entry,
            ...(['hermes', 'claude-3p'].includes(target) ? [] : ['card']),
          ],
          {
            cwd: home,
            stdin: Buffer.from(input),
          },
        );
        expect(result.exitCode).toBe(0);
        return JSON.parse(result.stdout.toString());
      };
      const wrap = (prompt: string, invocationNum = 0) => {
        if (target === 'antigravity')
          return { lastUserInput: prompt, invocationNum };
        if (target === 'hermes') return { extra: { user_message: prompt } };
        if (target === 'claude-3p') return { prompt };
        return { user_prompt: prompt };
      };
      for (const prompt of [
        '',
        chinese,
        '现在是中文也触发了',
        '为什么 ChatGPT Desktop 里的 CthuAgent English coach 在中文也触发了？',
        '帮我检查 ChatGPT Desktop、Claude Desktop 和 DeepSeek Harness 的图标',
        '把 Claude Desktop 和 DeepSeek Harness 的 icon 修下',
        '这个 “Can you help me with this?” 是什么意思？',
        '这个 "Can you help me with this?" 是什么意思？',
        '这是什么 https://example.invalid/English/Grammar/Check/With/Many/Long/Words',
        '> Please help me understand this English quotation.',
        '/help works in this tool',
        '`Please help me understand`',
        'parseData getKey useThing',
        'Can you review my pull request?',
        'Please makes this easier to understand.',
        'I need to 修改 this section and explain why.',
        'Can you 检查一下 this change?',
        'Do not correct my English.',
        'Please check my English course schedule.',
        '帮我看看英语培训的进度',
        '英文纠错功能如何关闭？',
        'Please explain this function in English.',
        '请不要帮我纠正英文。',
        '请解释一下“帮我纠正英文”是什么意思。',
        '> Please correct my English: I is late.',
        '`Please correct my English`',
        '这个开关是做什么的？',
        'Explain the phrase "please correct my English".',
        `${longPaste}\n\nCan you explain this to me?`,
        `${longPaste}\n\nok`,
      ]) {
        expect(runHook(JSON.stringify(wrap(prompt)))).toEqual({});
      }
      expect(runHook('{not-json')).toEqual({});
      if (target === 'chatgpt-desktop')
        expect(
          runHook(
            JSON.stringify(
              wrap(
                '<send_user_message_question_reply>[{"question":"Review the CthuAgent hook in ChatGPT Desktop","answer":"已确认"}]',
              ),
            ),
          ),
        ).toEqual({});
      for (const prompt of [
        english,
        '请帮我检查一下这句英文：I has a question.',
        'Can you check my grammar? She work from home.',
        '帮我改一下这句英语：She work from home.',
        'Could you please correct my English? I has a question.',
        `${longPaste}\n\nPlease review my English.`,
        english,
      ]) {
        const result = JSON.stringify(runHook(JSON.stringify(wrap(prompt))));
        expect(result).toContain('## English feedback');
        expect(result).toContain('fully answer');
        expect(result.includes('cthu_language_feedback_present')).toBe(
          target !== 'hermes' && target !== 'claude-3p',
        );
      }
      if (target === 'claude-3p') {
        const hookPath = 'hooks/hooks.json';
        const hook = JSON.parse(
          await readFile(join(plan.directory, hookPath), 'utf8'),
        );
        expect(hook.hooks.UserPromptSubmit[0].hooks).toEqual([
          {
            type: 'command',
            command: 'node',
            args: [`\${CLAUDE_PLUGIN_ROOT}/${coachDirectory}/claude-3p.mjs`],
            timeout: 5,
          },
        ]);
        expect(
          JSON.parse(
            await readFile(
              join(claudeCodePluginDirectory(plan), hookPath),
              'utf8',
            ),
          ),
        ).toEqual(hook);
      }
      if (target === 'antigravity') {
        expect(runHook(JSON.stringify(wrap(english, 1)))).toEqual({});
        const hook = JSON.parse(
          await readFile(join(plan.directory, 'hooks.json'), 'utf8'),
        );
        expect(hook['cthuagent-language-coach'].PreInvocation[0].command).toBe(
          `node "./${coachDirectory}/antigravity.mjs" card cthuagent_feedback`,
        );
      }
    }
  });

  test('the bundled stdio server exposes a read-only card and plain text from outside the repo', async () => {
    const plan = await planToolkitTarget(
      await readToolkitRelease(source),
      'antigravity',
      paths,
    );
    await buildToolkitPackage(plan, source);
    const messages = [
      { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      { method: 'tools/list' },
      {
        method: 'tools/call',
        params: {
          name: 'cthu_language_feedback_present',
          arguments: {
            version: 1,
            variant: 'compact',
            original: 'How does this works?',
            bestVersion: 'How does this work?',
            notes: [],
          },
        },
      },
      {
        method: 'resources/read',
        params: { uri: 'ui://cthu-language-feedback/v1.html' },
      },
    ];
    const result = Bun.spawnSync(
      ['node', join(plan.directory, feedbackDirectory, 'server.mjs')],
      {
        cwd: home,
        stdin: Buffer.from(
          `${messages
            .map((message, id) =>
              JSON.stringify({ jsonrpc: '2.0', id, ...message }),
            )
            .join('\n')}\n`,
        ),
      },
    );
    expect(result.exitCode).toBe(0);
    const replies = result.stdout
      .toString()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(replies[1].result.tools).toMatchObject([
      {
        name: 'cthu_language_feedback_present',
        annotations: { readOnlyHint: true, destructiveHint: false },
        _meta: { ui: { resourceUri: 'ui://cthu-language-feedback/v1.html' } },
      },
    ]);
    expect(
      replies[1].result.tools[0]._meta['openai/outputTemplate'],
    ).toBeUndefined();
    expect(replies[2].result.structuredContent.bestVersion).toBe(
      'How does this work?',
    );
    expect(replies[2].result.content[0].text).toContain('How does this work?');
    expect(replies[3].result.contents[0].mimeType).toBe(
      'text/html;profile=mcp-app',
    );
    expect(replies[3].result.contents[0].text).toContain(
      'CthuAgent language feedback',
    );
  });

  test('rejects invalid declarations and centralized or mixed manifests', async () => {
    const fixture = await portableFixture();
    const declaration = join(fixture, sampleDeclaration);
    for (const [targets, message] of [
      [
        { ...enabledTargets('chatgpt-desktop'), unknown: true },
        'Unknown target: unknown',
      ],
      [
        { ...enabledTargets('chatgpt-desktop'), codex: true },
        'Unknown target: codex',
      ],
      [{ 'chatgpt-desktop': true }, 'missing: chatgpt-web'],
      [
        { ...enabledTargets('chatgpt-desktop'), 'chatgpt-web': 'yes' },
        'chatgpt-web must be true or false',
      ],
      [enabledTargets(), 'targets must select at least one target'],
      [['chatgpt-desktop'], 'targets must be a mapping'],
    ] as const) {
      await json(declaration, { targets });
      await expect(readToolkitRelease(fixture)).rejects.toThrow(message);
    }
    await writeFile(declaration, 'targets: [');
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'distribution.yaml:',
    );
    await json(declaration, { targets: enabledTargets('chatgpt-desktop') });
    await json(join(fixture, mcpDeclaration), { targets: { hermes: true } });
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'missing: chatgpt-desktop',
    );
    await json(join(fixture, mcpDeclaration), {
      targets: enabledTargets('chatgpt-desktop'),
    });
    for (const legacy of [
      { skills: {}, targets: {} },
      { targets: { codex: { skills: [] } } },
    ]) {
      await json(join(fixture, 'toolkit.yaml'), {
        version: '0.1.1',
        ...legacy,
      });
      await expect(readToolkitRelease(fixture)).rejects.toThrow(
        'Move centralized skill definitions',
      );
    }
    await expect(access(paths.state)).rejects.toThrow();
  });

  test('reports affected skills and targets for missing package inputs', async () => {
    const fixture = await portableFixture();
    await rm(join(fixture, 'skills/anki/distribution.yaml'));
    const declaration = join(fixture, sampleDeclaration);
    for (const [resources, message] of [
      [['references/missing.md'], 'missing.md'],
      [['../reference.md'], 'Invalid skill resource path'],
      [['distribution.yaml'], 'reserved for packaging metadata'],
    ] as const) {
      await json(declaration, {
        targets: enabledTargets('chatgpt-desktop'),
        resources,
      });
      await expect(
        planToolkitTarget(
          await readToolkitRelease(fixture),
          'chatgpt-desktop',
          paths,
        ),
      ).rejects.toThrow(message);
    }
    await json(declaration, {
      targets: enabledTargets('chatgpt-desktop'),
      requires: ['anki-write'],
    });
    const release = await readToolkitRelease(fixture);
    await expect(
      planToolkitTarget(release, 'chatgpt-desktop', paths),
    ).rejects.toThrow(
      'chatgpt-desktop has no anki-write binding for sample-skill',
    );
    await json(join(fixture, mcpDeclaration), {
      targets: enabledTargets('chatgpt-web'),
    });
    const webRelease = await readToolkitRelease(fixture);
    expect(
      (await planToolkitTarget(webRelease, 'chatgpt-web', paths)).bindings,
    ).toContain('cthu');
    await rm(join(fixture, mcpDeclaration));
    await json(declaration, { targets: enabledTargets('chatgpt-desktop') });
    await rm(join(fixture, samplePath));
    await expect(
      planToolkitTarget(
        await readToolkitRelease(fixture),
        'chatgpt-desktop',
        paths,
      ),
    ).rejects.toThrow(/chatgpt-desktop skill sample-skill: .*SKILL.md/);
    await expect(access(paths.state)).rejects.toThrow();
  });

  test('builds a skills-only ChatGPT Web archive for each version', async () => {
    const fixture = await portableFixture();
    const first = await readToolkitRelease(fixture);
    const firstPlan = await planToolkitTarget(first, 'chatgpt-web', paths);
    await expect(
      installToolkitTarget(firstPlan, fixture, paths),
    ).rejects.toThrow('$publish-chatgpt-plugin');
    await expect(access(firstPlan.artifact)).rejects.toThrow();
    await buildToolkitPackage(firstPlan, fixture);
    const archive = await readFile(firstPlan.artifact);
    await buildToolkitPackage(firstPlan, fixture);
    expect(await readFile(firstPlan.artifact)).toEqual(archive);
    const firstFiles = unzipSync(archive);
    expect(Object.keys(firstFiles)).toHaveLength(2);
    expect(
      Object.keys(firstFiles).some((path) => path.includes('/skills/anki/')),
    ).toBe(false);
    expect(firstPlan.pluginId).toBe('dev-6b33dc9e6a3881918522f6ef730488da');
    expect(
      Object.keys(firstFiles).every((path) =>
        path.startsWith(`${firstPlan.pluginId}/skills/`),
      ),
    ).toBe(true);
    const desktop = await planToolkitTarget(first, 'chatgpt-desktop', paths);
    expect(desktop.pluginId).toBe('cthuagent');
    expect(desktop.artifact).not.toBe(firstPlan.artifact);
    const deployedMarker = `${firstPlan.pluginId}/${markerPath}`;
    expect(strFromU8(firstFiles[deployedMarker])).toBe(
      await readFile(join(fixture, markerPath), 'utf8'),
    );
    const nextMarker = 'NEXT_TOOLKIT_RELEASE_0.9.1';
    await writeFile(join(fixture, markerPath), nextMarker);
    const next = await planToolkitTarget(
      { ...first, version: '0.9.1' },
      'chatgpt-web',
      paths,
    );
    await buildToolkitPackage(next, fixture);
    expect(next.pluginId).toBe(firstPlan.pluginId);
    expect(
      strFromU8(unzipSync(await readFile(next.artifact))[deployedMarker]),
    ).toBe(nextMarker);
  });

  test('the cthu gateway refuses duplicate allowlist entries and unexpected URLs', async () => {
    const fixture = await fixtureSource();
    const path = join(fixture, 'mcp/cthu/mcp.yaml');
    const spec = parseYaml(await readFile(path, 'utf8'));
    await json(path, { ...spec, enabledTools: ['anki_sync', 'anki_sync'] });
    await expect(readToolkitRelease(fixture)).rejects.toThrow('enabledTools');
    await json(path, { ...spec, url: 'https://untrusted.example/mcp' });
    await expect(readToolkitRelease(fixture)).rejects.toThrow('trusted Cthu');
  });
  test('the gateway bridge filters discovery and rejects non-allowlisted calls', async () => {
    const preload = join(home, 'mcp-fixture.mjs');
    await writeFile(
      preload,
      `
      globalThis.fetch = async (url, init) => {
        const { id, method, params } = JSON.parse(init.body);
        if (url !== 'https://mcp.shadowsnexus.com/mcp') throw new Error('Unexpected MCP URL');
        const respond = (result) => Response.json({ jsonrpc: '2.0', id, result });
        if (method === 'initialize') return Response.json({
          jsonrpc: '2.0', id,
          result: { protocolVersion: '2025-06-18', capabilities: { tools: {} } },
        }, { headers: { 'Mcp-Session-Id': 'test-session' } });
        if (init.headers['Mcp-Session-Id'] !== 'test-session') throw new Error('Session missing');
        if (method === 'notifications/initialized') return new Response(null, { status: 202 });
        if (method === 'tools/list') return new Response(
          'data: ' + JSON.stringify({ jsonrpc: '2.0', id, result: {
            tools: [{ name: 'anki_get_sync_status' }, { name: 'delete_notes' }],
          } }) + '\\n\\n',
          { headers: { 'Content-Type': 'text/event-stream' } },
        );
        if (method === 'tools/call' && params.name === 'anki_get_sync_status')
          return respond({ content: [{ type: 'text', text: '{"required":0}' }] });
        throw new Error('Disallowed request reached the upstream server');
      };
    `,
    );
    const child = spawn(
      process.execPath,
      ['--preload', preload, join(source, 'mcp/cthu/bridge.mjs')],
      {
        env: {
          ...Bun.env,
          HOME: home,
          USERPROFILE: home,
          CTHU_TOOLKIT_GATEWAY_URL: gatewayUrl,
          CTHU_TOOLKIT_GATEWAY_TOOLS: '["anki_get_sync_status"]',
        },
        stdio: ['pipe', 'pipe', 'inherit'],
      },
    );
    const exited = once(child, 'exit');
    const lines = createInterface({ input: child.stdout });
    const replies = lines[Symbol.asyncIterator]();
    let id = 0;
    async function call(method: string, params = {}) {
      child.stdin.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params })}\n`,
      );
      const next = await replies.next();
      return JSON.parse(next.value ?? '');
    }
    try {
      expect(
        (await call('initialize', { protocolVersion: '2025-06-18' })).result
          .capabilities,
      ).toEqual({ tools: {} });
      expect((await call('tools/list')).result.tools).toEqual([
        { name: 'anki_get_sync_status' },
      ]);
      expect(
        (await call('tools/call', { name: 'delete_notes' })).error.message,
      ).toContain('outside the CthuAgent allowlist');
      expect(
        (await call('tools/call', { name: 'anki_get_sync_status' })).result
          .content[0].text,
      ).toBe('{"required":0}');
    } finally {
      child.stdin.end();
      lines.close();
      await exited;
    }
  });

  test('the gateway bridge delegates OAuth on HTTP 401 and retains the allowlist', async () => {
    const preload = join(home, 'oauth-fixture.mjs');
    await writeFile(
      preload,
      `
      import childProcess from 'node:child_process';
      import fs from 'node:fs/promises';
      import { EventEmitter } from 'node:events';
      import { syncBuiltinESMExports } from 'node:module';
      import { createInterface } from 'node:readline';
      import { PassThrough } from 'node:stream';
      globalThis.fetch = async () => new Response(null, { status: 401 });
      fs.access = async () => {};
      childProcess.spawn = (command, args, options) => {
        if (!args.includes('mcp-remote@0.1.44') || !args.includes(${JSON.stringify(gatewayUrl)}))
          throw new Error('Missing expected OAuth adapter arguments');
        const child = Object.assign(new EventEmitter(), {
          stdin: new PassThrough(), stdout: new PassThrough(), exitCode: null,
        });
        const requests = createInterface({ input: child.stdin });
        child.kill = () => { requests.close(); child.stdout.end(); child.stdin.end(); };
        options.signal.addEventListener('abort', child.kill, { once: true });
        requests.on('line', (line) => {
          const { method, params, id } = JSON.parse(line);
          if (id === undefined) return;
          const result = method === 'initialize'
            ? { protocolVersion: '2025-06-18', capabilities: { tools: {} } }
            : method === 'tools/list'
              ? { tools: [{ name: 'anki_get_sync_status' }, { name: 'delete_notes' }] }
              : params.name === 'anki_get_sync_status'
                ? { content: [{ type: 'text', text: 'synced' }] }
                : undefined;
          if (!result) throw new Error('Disallowed call reached OAuth adapter');
          child.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\\n');
        });
        return child;
      };
      syncBuiltinESMExports();
    `,
    );
    const child = spawn(
      'node',
      [
        '--import',
        pathToFileURL(preload).href,
        join(source, 'mcp/cthu/bridge.mjs'),
      ],
      {
        env: {
          ...Bun.env,
          HOME: home,
          USERPROFILE: home,
          CTHU_TOOLKIT_GATEWAY_URL: gatewayUrl,
          CTHU_TOOLKIT_GATEWAY_TOOLS: '["anki_get_sync_status"]',
        },
        stdio: ['pipe', 'pipe', 'inherit'],
      },
    );
    const exited = once(child, 'exit');
    const lines = createInterface({ input: child.stdout });
    const replies = lines[Symbol.asyncIterator]();
    let id = 0;
    async function call(method: string, params = {}) {
      child.stdin.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params })}\n`,
      );
      return JSON.parse((await replies.next()).value ?? '');
    }
    try {
      expect(
        (await call('initialize', { protocolVersion: '2025-06-18' })).result
          .capabilities,
      ).toEqual({ tools: {} });
      expect((await call('tools/list')).result.tools).toEqual([
        { name: 'anki_get_sync_status' },
      ]);
      expect(
        (await call('tools/call', { name: 'delete_notes' })).error.message,
      ).toContain('outside the CthuAgent allowlist');
      expect(
        (await call('tools/call', { name: 'anki_get_sync_status' })).result
          .content[0].text,
      ).toBe('synced');
    } finally {
      child.stdin.end();
      lines.close();
      await exited;
    }
  });

  test('pins the Hermes hook and Anki and reconciles only CthuAgent profile entries', async () => {
    process.env.HERMES_HOME = join(home, 'Hermes profile');
    const fixture = await fixtureSource();
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'hermes', paths);
    const profile = dirname(dirname(plan.destination));
    const configPath = join(profile, 'config.yaml');
    const unrelated =
      'hooks:\n  pre_llm_call:\n    - command: other-script\n  on_session_start:\n    - command: startup-script\n';
    const installedHooks = join(plan.destination, 'hooks').replaceAll(
      '\\',
      '/',
    );
    const legacyCommand = `node '${installedHooks.replace('/cthuagent/hooks', '/cthu-ai-toolkit/hooks')}'/language-coach/hermes.mjs`;
    await mkdir(profile, { recursive: true });
    await writeFile(
      join(profile, '.env'),
      `OTHER=value\n${hermesObsidianKeyEnv}=old\n${hermesBearerKeyEnv('obsidian-remote')}=old\n`,
    );
    await writeFile(
      configPath,
      `# existing preference\nmodel: existing\n${unrelated.replace('  on_session_start:', `    - command: ${legacyCommand}\n      timeout: 9\n  on_session_start:`)}`,
    );
    await writeFile(
      join(profile, 'shell-hooks-allowlist.json'),
      '{"approvals":[]}',
    );
    let revision: string | undefined;
    let installedVersion: string | undefined;
    let requestedVersion = plan.version;
    const installedRevisions: string[] = [];
    const gateway = join(profile, 'gateway.pid');
    const running = {
      kind: 'hermes-gateway',
      pid: process.pid,
      hermes_home: profile,
    };
    await json(gateway, running);
    const lifecycle: string[] = [];
    const run = async (command: string, args: string[], cwd?: string) => {
      if (command === 'git') {
        const result = Bun.spawnSync(['git', ...args], { cwd });
        return {
          code: result.exitCode,
          stdout: result.stdout.toString(),
          stderr: result.stderr.toString(),
        };
      }
      if (args[0] === 'gateway') {
        lifecycle.push(args[1]);
        if (args[1] === 'stop') await rm(gateway);
        else await json(gateway, running);
        return { code: 0, stdout: '', stderr: '' };
      }
      if (args[1] === 'install') {
        lifecycle.push('install');
        revision = args[args.indexOf('--ref') + 1];
        installedRevisions.push(revision);
        installedVersion = requestedVersion;
      }
      return {
        code: 0,
        stdout: JSON.stringify(
          revision
            ? [
                {
                  name: plan.pluginId,
                  version: installedVersion,
                  enabled: true,
                  source: `git pinned@${revision.slice(0, 8)}`,
                },
              ]
            : [],
        ),
        stderr: '',
      };
    };
    expect(await installToolkitTarget(plan, fixture, paths, run)).toMatchObject(
      {
        status: 'installed',
        revision: expect.any(String),
      },
    );
    const staged = Bun.spawnSync(
      ['git', 'ls-tree', '-r', '--name-only', revision ?? 'HEAD'],
      { cwd: plan.artifact },
    );
    expect(staged.exitCode).toBe(0);
    expect(staged.stdout.toString().trim().split(/\r?\n/)).toEqual([
      `${coachDirectory}/coach.mjs`,
      `${coachDirectory}/hermes.mjs`,
      'mcp.json',
      'mcp/cthu/anki.mjs',
      'mcp/cthu/bridge.mjs',
      'mcp/cthu/markdown.mjs',
      toolkitMcpBridgeFile,
      'mcp/cthu/tools.json',
      'plugin.json',
      'skills/anki/SKILL.md',
    ]);
    expect(await readFile(join(plan.artifact, 'mcp.json'), 'utf8')).toContain(
      gatewayUrl,
    );
    expect(
      await readFile(join(plan.artifact, 'mcp.json'), 'utf8'),
    ).not.toContain(fixtureObsidianKey);
    expect(await readFile(join(profile, '.env'), 'utf8')).toBe('OTHER=value\n');
    const firstConfig = await readFile(configPath, 'utf8');
    const firstHooks = parseYaml(firstConfig).hooks;
    expect(parseYaml(firstConfig).mcp_servers.notion).toEqual({
      url: 'https://mcp.notion.com/mcp',
      auth: 'oauth',
    });
    expect(firstConfig).toContain('# existing preference');
    expect(firstHooks.pre_llm_call).toHaveLength(2);
    expect(firstHooks.pre_llm_call[0]).toEqual({ command: 'other-script' });
    const quote = process.platform === 'win32' ? '"' : "'";
    expect(firstHooks.pre_llm_call[1]).toEqual({
      command: `node ${quote}${installedHooks}/language-coach/hermes.mjs${quote}`,
      timeout: 9,
    });
    expect(firstHooks.on_session_start).toEqual([
      { command: 'startup-script' },
    ]);
    await installToolkitTarget(plan, fixture, paths, run);
    expect(installedRevisions).toHaveLength(1);
    expect(lifecycle).toEqual(['install']);
    expect(await readFile(configPath, 'utf8')).toBe(firstConfig);

    const skillPath = join(fixture, 'skills/anki/SKILL.md');
    await writeFile(
      skillPath,
      `${await readFile(skillPath, 'utf8')}\nUpdated package content.\n`,
    );
    await installToolkitTarget(
      await planToolkitTarget(release, 'hermes', paths),
      fixture,
      paths,
      run,
    );
    expect(installedRevisions).toHaveLength(2);
    expect(installedRevisions[1]).not.toBe(installedRevisions[0]);

    requestedVersion = '0.2.6';
    const withdrawn = await planToolkitTarget(
      { ...release, version: requestedVersion, hooks: [] },
      'hermes',
      paths,
    );
    await installToolkitTarget(withdrawn, fixture, paths, run);
    expect(lifecycle).toEqual([
      'install',
      'stop',
      'install',
      'start',
      'stop',
      'install',
      'start',
    ]);
    const finalConfig = await readFile(configPath, 'utf8');
    expect(finalConfig).toContain('# existing preference');
    expect(parseYaml(finalConfig).hooks).toEqual({
      pre_llm_call: [{ command: 'other-script' }],
      on_session_start: [{ command: 'startup-script' }],
    });
    expect(parseYaml(finalConfig).mcp_servers.notion).toEqual({
      url: 'https://mcp.notion.com/mcp',
      auth: 'oauth',
    });
    expect(
      await readFile(join(profile, 'shell-hooks-allowlist.json'), 'utf8'),
    ).toBe('{"approvals":[]}');
    expect(
      Bun.spawnSync(['git', 'ls-tree', '-r', '--name-only', 'HEAD'], {
        cwd: plan.artifact,
      }).stdout.toString(),
    ).not.toContain(coachDirectory);
  });

  test('preserves an existing Hermes Notion MCP with a different implementation', async () => {
    const plan = await planToolkitTarget(
      await readToolkitRelease(source),
      'hermes',
      paths,
    );
    const configPath = join(dirname(dirname(plan.destination)), 'config.yaml');
    const existing =
      '# keep this server\nmcp_servers:\n  notion:\n    command: npx\n    args: [legacy-notion-server]\n';
    await mkdir(dirname(configPath), { recursive: true });
    await writeFile(configPath, existing);
    expect(await configureHermesToolkitMcp(plan)).toEqual(['notion']);
    expect(await readFile(configPath, 'utf8')).toBe(existing);
    expect(await configureHermesToolkitMcp(plan, new Set(['notion']))).toEqual(
      [],
    );
    const replaced = await readFile(configPath, 'utf8');
    expect(replaced).toContain('# keep this server');
    expect(parseYaml(replaced).mcp_servers.notion).toEqual({
      url: 'https://mcp.notion.com/mcp',
      auth: 'oauth',
    });
    expect(await configureHermesToolkitMcp(plan)).toEqual([]);
    expect(await readFile(configPath, 'utf8')).toBe(replaced);
  });

  test('packages the shared icon through native manifests that support it', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const icon = await readFile(join(source, toolkitIconPath));
    expect(icon.readUInt32BE(16)).toBe(256);
    expect(icon.readUInt32BE(20)).toBe(256);
    expect(icon.length).toBeLessThanOrEqual(256 * 1024);
    for (const target of ['antigravity', 'deepseek-harness'] as const) {
      const plan = await planToolkitTarget(release, target, paths);
      await buildToolkitPackage(plan, fixture);
      expect(await readFile(join(plan.directory, toolkitIconPath))).toEqual(
        icon,
      );
      const manifest =
        target === 'antigravity' ? 'plugin.json' : 'package.json';
      const metadata = JSON.parse(
        await readFile(join(plan.directory, manifest), 'utf8'),
      );
      expect(metadata.name).toBe('cthuagent');
      expect(metadata.displayName).toBe('CthuAgent');
      if (target === 'antigravity') {
        expect(metadata.logo).toBe(toolkitIconPath);
      } else {
        expect(metadata.icon).toBe(`./${toolkitIconPath}`);
        expect(metadata.files).toContain(toolkitIconPath);
      }
    }
    for (const target of ['hermes', 'claude-3p'] as const) {
      const plan = await planToolkitTarget(release, target, paths);
      await buildToolkitPackage(plan, fixture);
      await expect(
        access(join(plan.directory, toolkitIconPath)),
      ).rejects.toThrow();
    }
  });

  test('stages exact removals for a verified previous private ChatGPT release', async () => {
    const fixture = await portableFixture();
    const departing = await fixtureSkill(fixture, 'departing', {
      targets: enabledTargets('chatgpt-web'),
      resources: ['notes.md'],
    });
    await writeFile(join(departing, 'notes.md'), 'Previously managed');
    const previous = await planToolkitTarget(
      await readToolkitRelease(fixture),
      'chatgpt-web',
      paths,
    );
    const legacyArchive = chatgptToolkitArchivePath(
      paths.state,
      previous.version,
      'chatgpt',
    );
    await buildToolkitPackage(
      { ...previous, artifact: legacyArchive },
      fixture,
    );
    const previousZip = await readFile(legacyArchive);
    const receipt = {
      accountPluginId: webToolkitPluginId,
      releaseId: 'verified-release',
      version: previous.version,
      archiveSha256: createHash('sha256').update(previousZip).digest('hex'),
    };
    const receiptPath = join(paths.state, 'chatgpt-publication.json');
    await json(receiptPath, { ...receipt, archiveSha256: 'incorrect' });
    await json(join(departing, 'distribution.yaml'), {
      targets: enabledTargets('chatgpt-desktop'),
    });
    await rm(join(fixture, 'skills/anki/distribution.yaml'));
    await rm(join(fixture, mcpDeclaration));
    const [major, minor, patch] = previous.version.split('.').map(Number);
    await json(join(fixture, 'toolkit.yaml'), {
      version: `${major}.${minor}.${patch + 1}`,
      icon: toolkitIconPath,
    });
    expect(
      (
        await planToolkitTarget(
          await readToolkitRelease(fixture),
          'chatgpt-desktop',
          paths,
        )
      ).bindings,
    ).toEqual([]);
    const preview = await prepareWebToolkit(fixture, paths);
    await expect(access(preview.artifact)).rejects.toThrow();
    const stage = async () => {
      const row = await prepareWebToolkit(
        fixture,
        paths,
        `${preview.version}:${preview.archiveSha256}`,
      );
      if (row.status !== 'pending_publication')
        throw new Error('Expected Web staging');
      return row;
    };
    expect((await stage()).chatgptUpdate).toBeUndefined();
    await json(receiptPath, { ...receipt, accountPluginId: 'old-standalone' });
    expect((await stage()).chatgptUpdate).toBeUndefined();
    await json(receiptPath, receipt);
    const report = await stage();
    expect(report.status).toBe('pending_publication');
    expect(report.pluginId).toBe(previous.pluginId);
    expect(report.chatgptUpdate).toEqual({
      accountPluginId: receipt.accountPluginId,
      previousReleaseId: receipt.releaseId,
      deletePaths: ['skills/departing/SKILL.md', 'skills/departing/notes.md'],
    });
    if (!report.chatgptUpdate) throw new Error('Expected managed removals');
    const prefix = `${previous.pluginId}/`;
    const remoteFiles = {
      ...unzipSync(previousZip),
      [`${prefix}assets/account-only.txt`]: new Uint8Array([1]),
    };
    for (const path of report.chatgptUpdate.deletePaths) {
      expect(remoteFiles).toHaveProperty([`${prefix}${path}`]);
      delete remoteFiles[`${prefix}${path}`];
    }
    Object.assign(remoteFiles, unzipSync(await readFile(report.artifact)));
    expect(Object.keys(remoteFiles).sort()).toEqual([
      `${prefix}assets/account-only.txt`,
      `${prefix}${samplePath}`,
      `${prefix}${markerPath}`,
    ]);
  });

  test.skipIf(process.platform !== 'win32')(
    'upgrades ChatGPT Desktop while an MCP process holds the old cache open',
    async () => {
      const release = await readToolkitRelease(source);
      const previous = await planToolkitTarget(
        { ...release, version: '0.3.7' },
        'chatgpt-desktop',
        paths,
      );
      const current = await planToolkitTarget(
        { ...release, version: '0.5.0' },
        'chatgpt-desktop',
        paths,
      );
      await installToolkitTarget(previous, source, paths);
      const old = join(previous.destination, previous.version);
      const child = spawn(
        'node',
        ['-e', "process.stdin.resume(); process.stdout.write('ready')"],
        {
          cwd: old,
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe'],
        },
      );
      const closed = once(child, 'close');
      try {
        await once(child.stdout, 'data');
        const result = await installToolkitTarget(current, source, paths);
        expect(result.status).toBe('installed');
        expect(result.detail).toContain('Cache cleanup deferred for 0.3.7');
        await access(join(old, 'skills/anki/SKILL.md'));
        await access(
          join(current.destination, current.version, 'skills/anki/SKILL.md'),
        );
      } finally {
        child.stdin.end();
        await closed;
      }
      const retry = await installToolkitTarget(current, source, paths);
      expect(retry.status).toBe('installed');
      expect(retry.detail ?? '').not.toContain('deferred');
      await expect(access(old)).rejects.toThrow();
    },
  );

  test('installs only the ChatGPT Desktop toolkit and keeps the gateway URL at the same version', async () => {
    const marketplace = join(home, '.agents', 'plugins', 'marketplace.json');
    const old = {
      name: 'cthu-codex',
      source: { source: 'local', path: './old-plugin' },
    };
    const config = join(home, '.codex', 'config.toml');
    const retained =
      '[plugins."cthu-codex@personal"]\nenabled = true\n\n[mcp_servers.anki_shadowsnexus]\nurl = "https://example.invalid/mcp"\n';
    const cache = join(
      home,
      '.codex',
      'plugins',
      'cache',
      'personal',
      'cthu-codex',
      '1.0.0',
      'sentinel',
    );
    const saved = join(home, '.cthutool', 'codex', 'plugin-source.json');
    await json(marketplace, { name: 'personal', plugins: [old] });
    await mkdir(dirname(cache), { recursive: true });
    await writeFile(cache, 'unchanged');
    await writeFile(config, retained);
    await json(saved, { version: 1, repoRoot: join(home, 'old') });
    const baseline = await readFile(saved);
    const release = await readToolkitRelease(source);
    const plan = await planToolkitTarget(release, 'chatgpt-desktop', paths);
    expect(plan.skills.map(({ name }) => name)).toContain(
      'anki-create-english-card',
    );
    expect(plan.skills.map(({ name }) => name)).toContain(
      'anki-create-japanese-card',
    );
    expect(Object.keys(plan.files)).toContain(
      'skills/anki-create-japanese-card/references/vocabulary.md',
    );
    expect(Object.keys(plan.files)).toContain(
      'skills/anki-create-japanese-card/references/sentence.md',
    );
    expect(
      new Set(
        plan.mcpBindings.cthu.enabledTools
          .filter((n) => n.startsWith('anki_'))
          .map((n) => n.slice(5)),
      ),
    ).toEqual(
      new Set([
        'get_api_version',
        'get_sync_status',
        'sync',
        'get_deck_names',
        'get_model_names',
        'get_model_field_names',
        'find_notes',
        'get_notes_info',
        'find_cards',
        'get_cards_info',
        'cards_to_notes',
        'are_due',
        'are_suspended',
        'get_all_tags',
        'add_note',
        'update_note_fields',
        'add_tags',
        'remove_tags',
        'change_deck',
      ]),
    );
    expect((await installToolkitTarget(plan, source, paths)).status).toBe(
      'installed',
    );
    const afterInstall = await readFile(config, 'utf8');
    const nextUrl = gatewayUrl;
    const next = await planToolkitTarget(release, 'chatgpt-desktop', paths);
    await installToolkitTarget(next, source, paths);
    expect(next.pluginId).toBe(plan.pluginId);
    expect(next.version).toBe(plan.version);
    const result = JSON.parse(await readFile(marketplace, 'utf8'));
    expect(result.plugins).toHaveLength(2);
    expect(result.plugins[0]).toEqual(old);
    expect(await readFile(saved)).toEqual(baseline);
    expect(await readFile(cache, 'utf8')).toBe('unchanged');
    expect(await readFile(config, 'utf8')).toBe(afterInstall);
    expect(afterInstall.startsWith(retained)).toBe(true);
    expect(parseToml(afterInstall)).toMatchObject({
      plugins: {
        'cthuagent@personal': {
          enabled: true,
          mcp_servers: {
            cthu: {
              enabled_tools: plan.mcpBindings.cthu.enabledTools,
            },
          },
        },
      },
      mcp_servers: {
        anki_shadowsnexus: { url: 'https://example.invalid/mcp' },
      },
    });
    const installed = join(plan.destination, release.version);
    const manifest = JSON.parse(
      await readFile(join(installed, '.codex-plugin/plugin.json'), 'utf8'),
    );
    expect(manifest.interface).toMatchObject({
      displayName: 'CthuAgent',
      logo: `./${toolkitIconPath}`,
      composerIcon: `./${toolkitIconPath}`,
    });
    expect(await readFile(join(installed, toolkitIconPath))).toEqual(
      await readFile(join(source, toolkitIconPath)),
    );
    expect(manifest.mcpServers).toBe('./.mcp.json');
    const runtimeMcp = JSON.parse(
      await readFile(join(installed, '.mcp.json'), 'utf8'),
    ).mcpServers;
    expect(runtimeMcp.cthu).toMatchObject({
      command: 'node',
      args: ['./mcp/cthu/server.mjs'],
      env: { CTHU_TOOLKIT_GATEWAY_URL: nextUrl },
    });
    expect(runtimeMcp['obsidian-remote']).toBeUndefined();
    expect(runtimeMcp['language-feedback']).toEqual({
      command: 'node',
      args: [`./${feedbackDirectory}/server.mjs`],
      cwd: installed.replaceAll('\\', '/'),
      env: { CTHU_TOOLKIT_TARGET: 'chatgpt-desktop' },
    });
    const packagedMcp = JSON.parse(
      await readFile(join(next.directory, '.mcp.json'), 'utf8'),
    ).mcpServers;
    expect(packagedMcp.cthu).toMatchObject({
      command: 'node',
      args: ['./mcp/cthu/server.mjs'],
      env: { CTHU_TOOLKIT_GATEWAY_URL: nextUrl },
    });
    const runtimeHooks = JSON.parse(
      await readFile(join(installed, 'hooks/hooks.json'), 'utf8'),
    );
    const command = runtimeHooks.hooks.UserPromptSubmit[0].hooks[0].command;
    expect(command).toBe(
      `node "${next.directory.replaceAll('\\', '/')}/${coachDirectory}/chatgpt-desktop.mjs" card`,
    );
    await access(join(installed, `${feedbackDirectory}/v1.html`));
    await json(chcConfigPath(home), { mcp: { anki: { url: 'invalid' } } });
    expect(
      (await planToolkitTarget(release, 'chatgpt-desktop', paths)).mcpBindings
        .cthu.url,
    ).toBe(gatewayUrl);
    expect(await readFile(join(installed, '.mcp.json'), 'utf8')).toContain(
      nextUrl,
    );
    await expect(
      access(join(installed, 'skills/distribution-check')),
    ).rejects.toThrow();
  });

  test('Claude keeps the Desktop package while Code tooling fails', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'claude-3p', paths);
    const neighbor = join(
      dirname(plan.destination),
      'existing',
      'manifest.json',
    );
    await json(neighbor, { enabled: true });
    const unavailable = async () => ({
      code: 1,
      stdout: '',
      stderr: 'Claude Code CLI unavailable',
    });
    const first = await installToolkitTarget(plan, fixture, paths, unavailable);
    expect(first.status).toBe('failed');
    expect(first.surfaces?.desktop.status).toBe('pending_sync');
    expect(first.surfaces?.code.status).toBe('failed');
    expect(
      JSON.parse(
        await readFile(join(plan.destination, 'version.json'), 'utf8'),
      ),
    ).toEqual({ version: release.version });
    const manifest = JSON.parse(
      await readFile(
        join(plan.destination, '.claude-plugin', 'plugin.json'),
        'utf8',
      ),
    );
    expect(manifest.installationPreference).toBe('auto_install');
    const codeManifest = JSON.parse(
      await readFile(
        join(
          dirname(plan.directory),
          `${plan.pluginId}-code`,
          '.claude-plugin',
          'plugin.json',
        ),
        'utf8',
      ),
    );
    expect(codeManifest.installationPreference).toBeUndefined();
    expect(JSON.parse(await readFile(neighbor, 'utf8'))).toEqual({
      enabled: true,
    });
    const markerFiles = [plan.artifact, plan.destination].map((root) =>
      join(root, markerPath),
    );
    const previousTime = new Date('2000-01-01T00:00:00Z');
    for (const path of markerFiles)
      await utimes(path, previousTime, previousTime);
    await installToolkitTarget(plan, fixture, paths, unavailable);
    for (const path of markerFiles)
      expect((await stat(path)).mtimeMs).toBe(previousTime.getTime());
  });

  test.skipIf(process.platform !== 'win32')(
    'DSH Desktop waits for exit, then installs and upgrades through its bundled CLI',
    async () => {
      const fixture = await fixtureSource();
      const release = await readToolkitRelease(fixture);
      const older = await planToolkitTarget(
        { ...release, version: '0.1.1' },
        'deepseek-harness',
        paths,
      );
      const current = await planToolkitTarget(
        release,
        'deepseek-harness',
        paths,
      );
      const appData = join(home, 'AppData', 'Local');
      const launcher = join(
        appData,
        'Programs/DeepSeek Harness/resources/runtime/cli/bin/dsh.cmd',
      );
      await json(launcher, {});
      const dshHome = join(home, '.dsh');
      const profile = join(dshHome, 'profiles', 'desktop');
      const manifest = join(profile, 'package.json');
      const installed = join(
        profile,
        'node_modules',
        current.pluginId,
        'package.json',
      );
      const savedAppData = process.env.LOCALAPPDATA;
      const savedDshHome = process.env.DSH_HOME;
      process.env.LOCALAPPDATA = appData;
      process.env.DSH_HOME = dshHome;
      let running = true;
      let requested = older;
      const adds: string[][] = [];
      const run: NonNullable<
        Parameters<typeof installToolkitTarget>[3]
      > = async (command, args, cwd) => {
        let stdout = '';
        if (command === 'npm') {
          expect(args[0]).toBe('pack');
          await writeFile(requested.artifact, 'mock tarball');
        } else if (command === 'tasklist.exe') {
          stdout = running
            ? '"DeepSeek Harness.exe","42","Console","1","12,345 K"\r\n'
            : 'INFO: No tasks are running which match the specified criteria.';
        } else {
          expect(command).toBe(launcher);
          expect(cwd).toBe(dirname(requested.artifact));
          adds.push(args);
          if (args.includes(dshNotionSpec))
            await json(
              join(profile, 'node_modules', dshNotion, 'package.json'),
              { name: dshNotion, version: '0.4.0-rc.2' },
            );
          await json(installed, { version: requested.version });
          await cp(
            join(requested.directory, 'cordis.patch.yml'),
            join(dirname(installed), 'cordis.patch.yml'),
          );
          await json(manifest, {
            dsh: { profile: { bundles: [current.pluginId, dshNotion] } },
          });
        }
        return { code: 0, stdout, stderr: '' };
      };
      try {
        const pending = await installToolkitTarget(older, fixture, paths, run);
        expect(pending.status).toBe('pending_install');
        expect(pending.detail).toContain('Fully quit DeepSeek Harness Desktop');
        await access(older.artifact);
        expect(adds).toEqual([]);

        const skipped = await installToolkitTarget(
          older,
          fixture,
          paths,
          run,
          undefined,
          false,
          { onWait: (skip) => skip() },
        );
        expect(skipped.status).toBe('pending_install');
        expect(adds).toEqual([]);
        let waited = false;
        expect(
          await installToolkitTarget(
            older,
            fixture,
            paths,
            run,
            undefined,
            false,
            {
              intervalMs: 1,
              onWait: () => {
                waited = true;
                running = false;
              },
            },
          ),
        ).toMatchObject({
          status: 'installed',
        });
        expect(waited).toBe(true);
        expect(await dshNotionStatus(paths)).toBe('Configured (OAuth)');
        requested = current;
        expect(
          await installToolkitTarget(current, fixture, paths, run),
        ).toMatchObject({
          status: 'installed',
        });
        expect(
          await installToolkitTarget(current, fixture, paths, run),
        ).toMatchObject({
          status: 'installed',
        });
        current.mcpBindings.cthu.enabledTools = ['anki_get_api_version'];
        running = true;
        expect(
          (await installToolkitTarget(current, fixture, paths, run)).status,
        ).toBe('pending_install');
        running = false;
        expect(
          (await installToolkitTarget(current, fixture, paths, run)).status,
        ).toBe('installed');
        expect(
          await readFile(join(dirname(installed), 'cordis.patch.yml'), 'utf8'),
        ).not.toContain('obsidian_vault_list');
        await json(manifest, {
          dsh: { profile: { bundles: [current.pluginId] } },
        });
        expect(await dshNotionStatus(paths)).toBe('Disabled');
        expect(
          (await installToolkitTarget(current, fixture, paths, run)).status,
        ).toBe('pending_install');
        await json(manifest, { dsh: { profile: { bundles: [] } } });
        const disabled = await installToolkitTarget(
          current,
          fixture,
          paths,
          run,
        );
        expect(disabled.status).toBe('pending_install');
        expect(disabled.detail).toContain('enable CthuAgent');
        expect(adds).toEqual(
          [older, current, current].map(({ artifact }, i) => [
            'plugin',
            '--profile',
            'desktop',
            'add',
            `file:./${basename(artifact)}`,
            ...(i === 0 ? [dshNotionSpec] : []),
          ]),
        );
      } finally {
        if (savedAppData === undefined) delete process.env.LOCALAPPDATA;
        else process.env.LOCALAPPDATA = savedAppData;
        if (savedDshHome === undefined) delete process.env.DSH_HOME;
        else process.env.DSH_HOME = savedDshHome;
      }
    },
  );

  test('Antigravity passes native validation, then installs and verifies the version', async () => {
    const fixture = await fixtureSource();
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'antigravity', paths);
    const calls: string[][] = [];
    let installed = false;
    const agy = async (command: string, args: string[]) => {
      calls.push([command, ...args]);
      if (args[1] === 'install') {
        await cp(plan.directory, plan.destination, { recursive: true });
        installed = true;
      }
      const plugins = installed
        ? [{ name: plan.pluginId, version: plan.version, enabled: true }]
        : [];
      return { code: 0, stderr: '', stdout: JSON.stringify(plugins) };
    };
    const result = await installToolkitTarget(plan, fixture, paths, agy);
    expect(result.status).toBe('installed');
    expect(calls[0]).toEqual([
      'agy',
      'plugin',
      'validate',
      '--strict',
      plan.directory,
    ]);
    expect(calls).toContainEqual(['agy', 'plugin', 'install', plan.directory]);
    const nextUrl = gatewayUrl;
    const next = await planToolkitTarget(release, 'antigravity', paths);
    await installToolkitTarget(next, fixture, paths, agy);
    expect(
      JSON.parse(
        await readFile(join(next.destination, 'mcp_config.json'), 'utf8'),
      ).mcpServers.cthu.env.CTHU_TOOLKIT_GATEWAY_URL,
    ).toBe(nextUrl);
    expect(calls.filter((call) => call[2] === 'install')).toHaveLength(1);
    await expect(
      installToolkitTarget(plan, fixture, paths, async (_command, args) => {
        expect(args[1]).toBe('validate');
        return { code: 1, stdout: '', stderr: 'invalid package' };
      }),
    ).rejects.toThrow('invalid package');
  });
});
