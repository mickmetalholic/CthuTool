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
import { createAiToolkitCommand } from '../../src/command/ai-toolkit.command';
import {
  formatToolkitStatus,
  toolkitStatusSource,
  toolkitStatusView,
  withToolkitProgress,
} from '../../src/command/ai-toolkit-output';
import {
  chatgptToolkitArchivePath,
  planToolkitTarget as planTarget,
  readToolkitRelease,
  selectToolkitTargets,
  type ToolkitPaths,
  toolkitIconPath,
  toolkitId,
  toolkitTargets,
} from '../../src/domain/ai-toolkit';
import {
  buildToolkitPackage,
  claudeCodePluginDirectory,
  hermesBearerKeyEnv,
  hermesObsidianKeyEnv,
  toolkitMcpBridgeFile,
} from '../../src/domain/ai-toolkit-package';
import {
  chcConfigPath,
  updateAnkiUrl,
  updateLogseqPath,
  updateObsidianRemoteUrl,
} from '../../src/domain/chc-config-store';
import { logseqServers } from '../../src/domain/logseq-mcp';
import {
  configureHermesToolkitCredential,
  configureHermesToolkitMcp,
} from '../../src/infra/ai-toolkit-hermes-mcp';
import {
  installToolkitTarget,
  waitForDshExit,
} from '../../src/infra/ai-toolkit-installers';
import { retainToolkitArtifacts } from '../../src/infra/ai-toolkit-retention';
import { claudeWorkSynced } from '../../src/infra/claude-work-sync';
import { processOutput } from '../../src/runtime/output';
import { displayWidth } from '../../src/runtime/terminal-text';

const source = join(import.meta.dir, '../../../../ai-toolkit');
const samplePath = 'skills/sample-skill/SKILL.md';
const markerPath = 'skills/sample-skill/references/release.md';
const sampleDeclaration = 'skills/sample-skill/distribution.yaml';
const mcpDeclaration = 'mcp/anki/distribution.yaml';
const notionDeclaration = 'mcp/notion/distribution.yaml';
const coachDirectory = 'hooks/language-coach';
const coachDeclaration = `${coachDirectory}/distribution.yaml`;
const feedbackDirectory = 'mcp/language-feedback';
const feedbackDeclaration = `${feedbackDirectory}/distribution.yaml`;
const fixtureAnkiUrl = 'https://anki.example.invalid/mcp';
const fixtureObsidianKey = 'fixture-obsidian-key';
const obsidianCoachSkills = [
  'coach-english',
  'coach-english-englishpod',
  'coach-english-pmpec',
  'coach-japanese',
  'coach-japanese-shin-kanzen-n3',
];
const planToolkitTarget: typeof planTarget = (
  release,
  target,
  paths,
  readKey = async () => fixtureObsidianKey,
) => planTarget(release, target, paths, readKey, async () => undefined);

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
  await updateAnkiUrl(home, fixtureAnkiUrl);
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

// Previous direct-server declarations still exercise upgrades from pre-gateway packages.
const directFixtures = join(import.meta.dir, '../fixtures/toolkit-direct');
async function directSource() {
  const fixture = join(home, 'toolkit');
  await cp(source, fixture, { recursive: true });
  await rm(join(fixture, 'mcp/cthu/distribution.yaml'));
  await cp(directFixtures, fixture, { recursive: true });
  return fixture;
}
async function directRelease() {
  return readToolkitRelease(await directSource());
}
async function fixtureSource() {
  const fixture = await directSource();
  for (const name of [
    'anki-create-english-card',
    'anki-create-japanese-card',
    'cthutool-cli',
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
  await rm(join(fixture, 'mcp/obsidian-remote'), { recursive: true });
  const ankiDistribution = join(fixture, 'skills/anki/distribution.yaml');
  await writeFile(
    ankiDistribution,
    (await readFile(ankiDistribution, 'utf8')).replace(
      '[anki-local, anki]',
      '[]',
    ),
  );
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

describe('Cthu AI Toolkit', () => {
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
  test('rotates only unchanged target artifacts and preserves the last published ZIP', async () => {
    const dir = (v: string, target: string) =>
      join(paths.state, 'artifacts', v, target);
    const stage = async (v: string) => {
      for (const target of ['chatgpt-web', 'antigravity', 'hermes'] as const) {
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
    await stage('1.0.2');
    await expect(access(dir('1.0.0', 'antigravity'))).rejects.toThrow();
    await access(dir('1.0.1', 'antigravity'));
    await access(dir('1.0.2', 'antigravity'));
    await access(dir('1.0.0', 'chatgpt-web'));
    await access(join(dir('1.0.0', 'hermes'), 'user.json'));
    await access(join(dir('0.9.0', 'antigravity'), 'unmanaged.json'));
    await json(join(paths.state, 'chatgpt-publication.json'), {
      version: '1.0.2',
    });
    await stage('1.0.3');
    await expect(access(dir('1.0.0', 'chatgpt-web'))).rejects.toThrow();
  });

  test('Antigravity shortens local graph tool prefixes and preserves the full learning workflow', async () => {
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
      'ls-read',
    );
    expect(strFromU8(main)).toContain('ls-tech');
    await buildToolkitPackage(plan, source);
    const servers = JSON.parse(
      await readFile(join(plan.directory, 'mcp_config.json'), 'utf8'),
    ).mcpServers;
    expect(servers['ls-tech'].command).toBe('node');
    expect(servers['ls-read'].command).toBe('node');
  });

  test('all six targets bind one public gateway without reading backend credentials', async () => {
    const release = await readToolkitRelease(source);
    const url = 'https://mcp.shadowsnexus.com/mcp';
    const refuse = async () => {
      throw new Error('No credentials should be read');
    };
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
    const mocked = spyOn({ refuse }, 'refuse');
    for (const target of toolkitTargets) {
      const plan = await planTarget(release, target, paths, mocked, mocked);
      expect(mocked).not.toHaveBeenCalled();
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
        const read = (path: string) =>
          JSON.parse(strFromU8(members[`${plan.pluginId}/${path}`]));
        expect(read('plugin.json').extensions['com.openai'].apps).toBe(
          './.app.json',
        );
        expect(read('.app.json').apps).toEqual({
          cthu: { id: 'asdk_app_6b315925aa3c8191b33a51d044c2ac15' },
          notion: { id: 'asdk_app_69c18c28f1188191bf5b8445c4ab0a2e' },
        });
        for (const filename of ['mcp.json', '.mcp.json'])
          expect(members[`${plan.pluginId}/${filename}`]).toBeUndefined();
        expect(Object.keys(plan.stdioBindings)).toEqual([]);
        for (const file of Object.values(members))
          expect(strFromU8(file)).not.toContain(root);
        continue;
      }
      expect(plan.stdioBindings.obsidian.env).toBeDefined();
      expect(plan.stdioBindings['anki-local']).toBeDefined();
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
    ob.requiresSkills = ['coach-english'];
    await expect(
      planToolkitTarget(release, target, paths, async () => undefined),
    ).rejects.toThrow('skill dependency cycle');
  });

  test('unconfigured optional MCPs omit only their transitive dependents on all local targets', async () => {
    const release = await directRelease();
    for (const target of toolkitTargets) {
      const plan = await planTarget(
        release,
        target,
        paths,
        async () => undefined,
        async () => undefined,
      );
      const names = plan.skills.map((s) => s.name);
      if (target === 'chatgpt-web') {
        expect(plan.skipped).toEqual([]);
        expect(names).toContain('notion-manage');
        continue;
      }
      expect(names).toEqual(
        expect.arrayContaining([
          'anki',
          'anki-create-english-card',
          'metadata',
          'nas-library',
          'notion-manage',
        ]),
      );
      expect(plan.bindings).toEqual(
        expect.arrayContaining(['anki', 'anki-local']),
      );
      for (const name of [
        'obsidian',
        ...obsidianCoachSkills,
        'logseq',
        'logseq-tech-learning-learn',
      ]) {
        expect(names).not.toContain(name);
        expect(
          plan.skipped.some((s) => s.kind === 'skill' && s.name === name),
        ).toBe(true);
        expect(plan.files[`skills/${name}/SKILL.md`]).toBeUndefined();
      }
      for (const name of [
        'obsidian',
        'obsidian-remote',
        'logseq-reading',
        'logseq-tech-learning',
      ]) {
        expect(plan.bindings).not.toContain(name);
        expect(
          plan.skipped.some((s) => s.kind === 'mcp' && s.name === name),
        ).toBe(true);
      }
      await buildToolkitPackage(plan, source);
      await expect(
        access(join(plan.directory, 'skills/obsidian')),
      ).rejects.toThrow();
      await access(join(plan.directory, 'skills/anki/SKILL.md'));
      if (target === 'hermes') {
        const file = join(home, '.hermes', '.env');
        await mkdir(dirname(file), { recursive: true });
        await writeFile(
          file,
          `OTHER=value\n${hermesObsidianKeyEnv}=old\n${hermesBearerKeyEnv('obsidian-remote')}=old\n`,
        );
        await configureHermesToolkitCredential(plan);
        expect(await readFile(file, 'utf8')).toBe('OTHER=value\n');
      }
    }
    const nested = release.skills.find((s) => s.name === 'nas-library');
    if (!nested) throw Error('missing fixture');
    nested.requiresSkills.push('coach-english');
    const plan = await planToolkitTarget(
      release,
      'chatgpt-desktop',
      paths,
      async () => {
        throw Error('never leak fixture secret');
      },
    );
    expect(
      plan.skipped.find((s) => s.name === 'nas-library')?.reason,
    ).toContain('coach-english → obsidian →');
    expect(JSON.stringify(plan.skipped)).not.toContain('never leak');
    expect(plan.skills.map((s) => s.name)).toContain('metadata');
    expect(plan.skills.map((s) => s.name)).not.toContain('nas-library');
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

  test('packages the NAS library and its scripts for all local targets', async () => {
    const release = await readToolkitRelease(source);
    const resources = [
      'SKILL.md',
      'agents/openai.yaml',
      'references/emby.md',
      'references/import.md',
      'references/library-map.md',
      'references/notion-lookup.md',
      'scripts/audit-nas.mjs',
      'scripts/walk-nas.mjs',
      'scripts/plan-nas.mjs',
      'scripts/nas-import-paths.mjs',
      'scripts/import-nas.mjs',
      'scripts/search-nas.mjs',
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

  test('Logseq MCP profiles distribute independently with their shared skill and isolated credentials', async () => {
    const release = await directRelease();
    const reading = 'logseq-reading';
    const tech = 'logseq-tech-learning';
    const coach = 'logseq-tech-learning-learn';
    const keys = new Map([
      [reading, 'fixture-reading-token'],
      [tech, 'fixture-tech-token'],
    ]);
    const planFor = (target: TargetName, configured: string[]) =>
      planTarget(
        release,
        target,
        paths,
        async () => fixtureObsidianKey,
        async (_home, settings) =>
          configured.includes(settings.service)
            ? keys.get(settings.service)
            : undefined,
      );
    for (const selected of [[], [reading], [tech], [reading, tech]]) {
      const plan = await planFor('chatgpt-desktop', selected);
      expect(
        plan.bindings.filter((name) => name.startsWith('logseq-')).sort(),
      ).toEqual(selected);
      expect(plan.skills.some((skill) => skill.name === 'logseq')).toBe(
        selected.length > 0,
      );
      expect(Boolean(plan.files['skills/logseq/agents/openai.yaml'])).toBe(
        selected.length > 0,
      );
      expect(plan.skills.some((skill) => skill.name === coach)).toBe(
        selected.includes(tech),
      );
      expect(Boolean(plan.files[`skills/${coach}/SKILL.md`])).toBe(
        selected.includes(tech),
      );
      expect(plan.files['skills/learn/SKILL.md']).toBeUndefined();
    }
    const web = await planFor('chatgpt-web', [reading, tech]);
    expect(web.bindings.some((name) => name.startsWith('logseq-'))).toBe(false);
    expect(web.skills.some((skill) => skill.name === 'logseq')).toBe(false);
    expect(
      web.files['skills/logseq-tech-learning-learn/SKILL.md'],
    ).toBeUndefined();
    expect(web.files['skills/learn/SKILL.md']).toBeUndefined();
    for (const target of toolkitTargets.filter(
      (target) => target !== 'chatgpt-web',
    )) {
      const plan = await planFor(target, [reading, tech]);
      await buildToolkitPackage(plan, source);
      const directory = join(plan.directory, 'skills', coach);
      const agent = parseYaml(
        await readFile(join(directory, 'agents/openai.yaml'), 'utf8'),
      );
      expect(agent.policy.allow_implicit_invocation).toBe(false);
      expect(agent.interface.default_prompt).toContain(`$${coach}`);
      const instructions = await readFile(join(directory, 'SKILL.md'), 'utf8');
      expect(instructions).toContain(`name: ${coach}`);
      expect(instructions).not.toContain('$learn');
      await expect(
        access(join(plan.directory, 'skills/learn')),
      ).rejects.toThrow();
      expect(
        await readFile(
          join(
            plan.directory,
            'skills/logseq-tech-learning-learn/references/notion-promotion.md',
          ),
          'utf8',
        ),
      ).toContain('../../notion/SKILL.md');
      const file =
        target === 'deepseek-harness'
          ? 'cordis.patch.yml'
          : target === 'hermes'
            ? 'mcp.json'
            : target === 'antigravity'
              ? 'mcp_config.json'
              : '.mcp.json';
      const raw = await readFile(join(plan.directory, file), 'utf8');
      const native =
        target === 'deepseek-harness'
          ? Object.fromEntries(
              parseYaml(raw)[0].insert.map(
                (item: { config: { serverName?: string } }) => [
                  item.config?.serverName,
                  item.config,
                ],
              ),
            )
          : JSON.parse(raw).mcpServers;
      for (const [name, token] of keys) {
        const url = `https://${name}-mcp.shadowsnexus.com/mcp`;
        expect(plan.mcpBindings[name]).toMatchObject({
          url,
          apiKey: token,
          auth: 'bearer',
        });
        const binding = native[name];
        expect(binding.url ?? binding.serverUrl).toBe(url);
        const expected =
          target === 'hermes'
            ? '$' +
              '{CTHU_TOOLKIT_' +
              name.toUpperCase().replaceAll('-', '_') +
              '_API_KEY}'
            : token;
        expect((binding.headers ?? binding.http_headers).Authorization).toBe(
          `Bearer ${expected}`,
        );
        if (target === 'claude-3p') {
          const code = JSON.parse(
            await readFile(
              join(claudeCodePluginDirectory(plan), '.mcp.json'),
              'utf8',
            ),
          );
          expect(code.mcpServers[name]).toEqual(binding);
        }
        if (target === 'hermes') expect(raw).not.toContain(token);
      }
      if (target === 'hermes') {
        await configureHermesToolkitCredential(plan);
        const envPath = join(home, '.hermes', '.env');
        expect(await readFile(envPath, 'utf8')).toContain(
          'CTHU_TOOLKIT_LOGSEQ_READING_API_KEY=fixture-reading-token',
        );
        await configureHermesToolkitCredential(await planFor(target, [tech]));
        const env = await readFile(envPath, 'utf8');
        expect(env).not.toContain('fixture-reading-token');
        expect(env).toContain(
          'CTHU_TOOLKIT_LOGSEQ_TECH_LEARNING_API_KEY=fixture-tech-token',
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
    const { entry } = plan.stdioBindings['logseq-tech-learning'];
    await buildToolkitPackage(plan, source);
    const child = spawnSync('node', [join(plan.directory, entry)], {
      input: `${[
        { id: 1, method: 'tools/list' },
        {
          id: 2,
          method: 'tools/call',
          params: { name: 'list_learning_topics', arguments: {} },
        },
      ]
        .map((request) => JSON.stringify({ jsonrpc: '2.0', ...request }))
        .join('\n')}\n`,
      encoding: 'utf8',
      cwd: home,
      windowsHide: true,
    });
    expect(child.status).toBe(0);
    const [list, inventory] = child.stdout
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line).result);
    expect(list.tools).toContainEqual(
      expect.objectContaining({ name: 'list_learning_topics' }),
    );
    expect(JSON.parse(inventory.content[0].text)).toMatchObject({
      counts: { '#NOW': 1 },
      scanned: 1,
    });
  });

  test('Local Logseq stdio runs without the graph credential alongside the other remote graph', async () => {
    const release = await directRelease();
    const root = join(home, 'My OneDrive', '应用', 'logseq', 'reading');
    for (const sub of ['pages', 'journals'])
      await mkdir(join(root, sub), { recursive: true });
    await writeFile(join(root, 'pages', 'Book.md'), '- Local');
    await updateLogseqPath(home, logseqServers[0], root);
    const requests: string[] = [];
    for (const target of toolkitTargets.filter((t) => t !== 'chatgpt-web')) {
      const plan = await planTarget(
        release,
        target,
        paths,
        async () => fixtureObsidianKey,
        async (_, settings) => {
          requests.push(settings.service);
          return 'fixture-tech-key';
        },
      );
      const entry = plan.stdioBindings['logseq-reading'].entry;
      expect(plan.mcpBindings['logseq-reading']).toBeUndefined();
      expect(plan.mcpBindings['logseq-tech-learning'].apiKey).toBe(
        'fixture-tech-key',
      );
      expect(plan.skills.some((s) => s.name === 'logseq')).toBe(true);
      await buildToolkitPackage(plan, source);
      const file =
        target === 'deepseek-harness'
          ? 'cordis.patch.yml'
          : target === 'hermes'
            ? 'mcp.json'
            : target === 'antigravity'
              ? 'mcp_config.json'
              : '.mcp.json';
      const raw = await readFile(join(plan.directory, file), 'utf8');
      const local =
        target === 'deepseek-harness'
          ? parseYaml(raw)[0].insert.find(
              (item: { config: { serverName?: string } }) =>
                item.config?.serverName === 'logseq-reading',
            ).config
          : JSON.parse(raw).mcpServers['logseq-reading'];
      expect(local.command).toBe('node');
      expect(local.url).toBeUndefined();
      expect(JSON.stringify(local)).not.toContain('fixture-tech-key');
      if (target === 'chatgpt-desktop' || target === 'deepseek-harness') {
        const input = `${[
          {
            id: 1,
            method: 'initialize',
            params: { protocolVersion: '2025-06-18' },
          },
          { method: 'notifications/initialized' },
          { id: 2, method: 'tools/list' },
          {
            id: 3,
            method: 'tools/call',
            params: {
              name: 'read_note',
              arguments: { path: 'pages/Book.md' },
            },
          },
        ]
          .map((row) => JSON.stringify({ jsonrpc: '2.0', ...row }))
          .join('\n')}\n`;
        const child = spawnSync(
          'node',
          target === 'deepseek-harness'
            ? local.args
            : [join(plan.directory, entry)],
          { input, encoding: 'utf8', cwd: home, windowsHide: true },
        );
        expect(child.stderr).toBe('');
        expect(child.status).toBe(0);
        const reply = child.stdout
          .trim()
          .split(/\r?\n/)
          .map((line) => JSON.parse(line));
        expect(reply.length).toBe(3);
        expect(reply[0].result.serverInfo.name).toBe('logseq-reading');
        expect(reply[1].result.tools.length).toBe(8);
        expect(JSON.parse(reply[2].result.content[0].text).markdown).toBe(
          '- Local',
        );
      }
    }
    expect([...new Set(requests)]).toEqual(['logseq-tech-learning']);
    await rm(root, { recursive: true });
    await expect(
      planTarget(
        release,
        'chatgpt-desktop',
        paths,
        async () => fixtureObsidianKey,
        async () => 'do-not-fallback',
      ),
    ).rejects.toThrow();
  });

  test('Logseq never borrows credentials from Obsidian or the other graph', async () => {
    const release = await directRelease();
    const plan = await planTarget(
      release,
      'chatgpt-desktop',
      paths,
      async (_home, settings) =>
        'remote' in settings ? 'remote-only' : undefined,
      async (_home, settings) => {
        if (settings.service === 'logseq-reading')
          throw new Error('Keychain unavailable');
        return 'tech-only';
      },
    );
    expect(plan.mcpBindings['logseq-reading']).toBeUndefined();
    expect(plan.mcpBindings['logseq-tech-learning'].apiKey).toBe('tech-only');
    expect(plan.mcpBindings['obsidian-remote'].apiKey).toBe('remote-only');
    const other = await planTarget(
      release,
      'chatgpt-desktop',
      paths,
      async () => undefined,
      async () => 'other-key',
    );
    expect(other.bindings).toContain('logseq-tech-learning');
    expect(other.skills.some((skill) => skill.name === 'obsidian')).toBe(false);
  });

  test('the default remote Obsidian connection is optional until its key is configured', async () => {
    const root = join(home, 'Vault');
    await mkdir(join(root, '.obsidian'), { recursive: true });
    await json(chcConfigPath(home), { obsidian: { vaultPath: root } });
    const release = await directRelease();
    expect(
      (
        await planToolkitTarget(
          release,
          'chatgpt-desktop',
          paths,
          async () => undefined,
        )
      ).bindings,
    ).not.toContain('obsidian-remote');
    const remoteKey = 'fixture-remote-obsidian-key';
    const withRemote = await planToolkitTarget(
      release,
      'chatgpt-desktop',
      paths,
      async (_home, settings) =>
        'remote' in settings ? remoteKey : fixtureObsidianKey,
    );
    expect(withRemote.mcpBindings['obsidian-remote']).toMatchObject({
      url: 'https://obsidian-mcp.shadowsnexus.com/mcp/',
      auth: 'bearer',
      apiKey: remoteKey,
    });
    expect(withRemote.stdioBindings.obsidian.env).toEqual({
      CTHU_TOOLKIT_OBSIDIAN_VAULT: root,
    });
    await updateObsidianRemoteUrl(
      home,
      'https://alternative.example.invalid/mcp/',
    );
    const localOnly = await planToolkitTarget(
      release,
      'chatgpt-desktop',
      paths,
      async () => undefined,
    );
    expect(localOnly.bindings).toContain('obsidian');
    expect(localOnly.bindings).not.toContain('obsidian-remote');
  });

  test('remote-only Obsidian includes all dependent skills and native MCP packages on each local target', async () => {
    const release = await directRelease();
    const remoteKey = 'fixture-remote-obsidian-key';
    const url = 'https://obsidian-mcp.shadowsnexus.com/mcp/';
    const headers = { Authorization: `Bearer ${remoteKey}` };
    for (const target of toolkitTargets.filter(
      (target) => target !== 'chatgpt-web',
    )) {
      const plan = await planTarget(
        release,
        target,
        paths,
        async (_home, settings) => {
          if ('remote' in settings) return remoteKey;
          throw new Error('Local key unavailable');
        },
      );
      expect(plan.bindings).toContain('obsidian-remote');
      expect(plan.bindings).not.toContain('obsidian');
      expect(plan.mcpBindings['obsidian-remote']).toMatchObject({
        url,
        auth: 'bearer',
        apiKey: remoteKey,
      });
      for (const name of ['obsidian', ...obsidianCoachSkills])
        expect(plan.skills.some((skill) => skill.name === name)).toBe(true);
      await buildToolkitPackage(plan, source);
      if (target === 'deepseek-harness') {
        const config = parseYaml(
          await readFile(join(plan.directory, 'cordis.patch.yml'), 'utf8'),
        );
        const servers = config[0].insert.map(
          (entry: { config?: { serverName?: string } }) => entry.config,
        );
        expect(
          servers.find(
            (entry: { serverName?: string }) =>
              entry?.serverName === 'obsidian',
          ),
        ).toBeUndefined();
        expect(
          servers.find(
            (entry: { serverName?: string }) =>
              entry?.serverName === 'obsidian-remote',
          ),
        ).toMatchObject({ url, headers });
        continue;
      }
      const file =
        target === 'antigravity'
          ? 'mcp_config.json'
          : target === 'hermes'
            ? 'mcp.json'
            : '.mcp.json';
      const config = JSON.parse(
        await readFile(join(plan.directory, file), 'utf8'),
      );
      expect(config.mcpServers.obsidian).toBeUndefined();
      const binding = config.mcpServers['obsidian-remote'];
      if (target === 'chatgpt-desktop')
        expect(binding).toEqual({ url, http_headers: headers });
      if (target === 'antigravity')
        expect(binding).toEqual({ serverUrl: url, headers });
      if (target === 'hermes') {
        expect(binding).toEqual({
          type: 'streamable-http',
          url,
          headers: {
            Authorization: `Bearer \${CTHU_TOOLKIT_OBSIDIAN_REMOTE_API_KEY}`,
          },
        });
        const envPath = join(home, '.hermes', '.env');
        await mkdir(dirname(envPath), { recursive: true });
        await writeFile(
          envPath,
          `OTHER_SETTING=preserve\n${hermesObsidianKeyEnv}=stale\n`,
        );
        await configureHermesToolkitCredential(plan);
        expect(await readFile(envPath, 'utf8')).toBe(
          `OTHER_SETTING=preserve\nCTHU_TOOLKIT_OBSIDIAN_REMOTE_API_KEY=${remoteKey}\n`,
        );
      }
      if (target === 'claude-3p') {
        expect(binding).toEqual({ type: 'http', url, headers });
        const code = JSON.parse(
          await readFile(
            join(claudeCodePluginDirectory(plan), '.mcp.json'),
            'utf8',
          ),
        );
        expect(code.mcpServers.obsidian).toBeUndefined();
        expect(code.mcpServers['obsidian-remote']).toEqual(binding);
      }
    }
  });
  test('packages a keyless Obsidian stdio MCP on all five local targets', async () => {
    const root = join(home, 'Local Vault');
    await mkdir(join(root, '.obsidian'), { recursive: true });
    await json(chcConfigPath(home), { obsidian: { vaultPath: root } });
    const release = await directRelease();
    for (const target of toolkitTargets) {
      const plan = await planToolkitTarget(
        release,
        target,
        paths,
        async () => undefined,
      );
      const local = target !== 'chatgpt-web';
      expect(plan.bindings.includes('obsidian')).toBe(local);
      for (const skill of plan.skills.filter(({ name }) =>
        name.startsWith('anki-create-'),
      )) {
        const instructions = strFromU8(
          plan.files[`skills/${skill.name}/SKILL.md`],
        );
        expect(instructions).toContain(
          '`anki_local_read` with `tags.list` locally',
        );
        expect(instructions).toContain('`get_all_tags` remotely');
      }
      expect(
        Boolean(plan.files['skills/cthutool-cli/references/installation.md']),
      ).toBe(local);
      for (const name of obsidianCoachSkills) {
        const skill = plan.skills.find((entry) => entry.name === name);
        expect(Boolean(skill)).toBe(local);
        if (skill) {
          expect(plan.files[`skills/${name}/SKILL.md`]).toBeDefined();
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
      expect(!!plan.stdioBindings.obsidian).toBe(local);
      expect(!!plan.files['mcp/obsidian/server.mjs']).toBe(local);
      expect(plan.mcpBindings.obsidian).toBeUndefined();
      await buildToolkitPackage(plan, source);
      if (!local) {
        const members = unzipSync(await readFile(plan.artifact));
        expect(
          Object.keys(members).some((file) => file.includes('obsidian/')),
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
            entry.config?.serverName === 'obsidian',
        );
        expect(entry.config).toMatchObject({
          transport: 'stdio',
          serverName: 'obsidian',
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
      const binding = JSON.parse(config).mcpServers.obsidian;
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
        expect(code.mcpServers.obsidian).toEqual(binding);
      }
    }
    await json(chcConfigPath(home), {});
    const noKeys = await planToolkitTarget(
      release,
      'chatgpt-desktop',
      paths,
      async () => undefined,
    );
    for (const key of ['obsidian.vaultPath', 'mcp.obsidian.remote.apiKey'])
      expect(
        noKeys.skipped.some((item) =>
          item.reason.includes(`chc config set ${key}`),
        ),
      ).toBe(true);
    expect(
      (
        await planTarget(release, 'chatgpt-web', paths, async () => {
          throw new Error('unexpected key access');
        })
      ).bindings,
    ).not.toContain('obsidian');
  });
  test('distribution summarizes skipped targets and keeps paths and errors available', async () => {
    const fixture = await desktopFixture();
    const release = await readToolkitRelease(fixture);
    const command = createAiToolkitCommand({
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
      expect(summary).toContain('Skipped (5) · No package selected');
      expect(summary).toContain('ChatGPT Web · Antigravity · Hermes');
      expect(summary).not.toContain('artifacts');
      expect(errors.splice(0)).toEqual([
        '→ Reading Cthu AI Toolkit release\n',
        '→ Distributing to ChatGPT Desktop\n',
      ]);

      await runCommand(command, {
        rawArgs: ['distribute', '--dry-run', '--details'],
      });
      const preview = chunks.pop() ?? '';
      expect(preview).toContain(`Preview · ${release.version}`);
      expect(preview).toContain('Skills  anki');
      expect(preview).toContain('MCP  anki');
      expect(preview).toContain('Artifact  ');
      expect(preview).toContain('Destination  ');
      expect(preview).toContain('Files  skills/anki/SKILL.md');
      expect(preview).not.toContain(fixtureAnkiUrl);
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

      await updateAnkiUrl(home);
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
    const failure = 'Run chc config set mcp.anki.url';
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
    const command = createAiToolkitCommand({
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
      expect(table).toMatch(/MCP\s+anki · language-feedback\s*│/);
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
        command: 'ai-toolkit status',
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
    const release = await directRelease();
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
    for (const name of ['learn', 'logseq-tech-learning-learn', 'legacy-skill'])
      expect(agent.skills.map((s) => s.name)).not.toContain(name);
    expect(agent.mcp).toContain('logseq-reading');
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
      (rel, host, dirs) =>
        planTarget(
          rel,
          host,
          dirs,
          async () => undefined,
          async () => undefined,
        ),
    );
    const current = toolkitStatusView(rows, optional).agents[0];
    expect(current.planError).toBeUndefined();
    expect(current.skipped).toContainEqual(
      expect.objectContaining({
        kind: 'skill',
        name: 'coach-english',
        reason: expect.stringContaining('obsidian →'),
      }),
    );
    expect(current.fields.join(' ')).toContain('legacy-skill');
    const summary = formatToolkitStatus(rows, optional, {
      columns: 110,
      color: false,
    });
    expect(summary).toContain('Skipped (');
    expect(summary).toContain('Skills · anki');
    expect(summary).toContain('mcp.obsidian.remote.apiKey');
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
      (rel, target, dirs) =>
        planTarget(
          rel,
          target,
          dirs,
          async () => fixtureObsidianKey,
          async () => 'test-only',
        ),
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
    expect(status).toMatch(/MCP \(Work\)\s+anki-local \u00b7 cthu/);
    expect(status).toMatch(/MCP \(Code\)\s+anki-local \u00b7 cthu/);
    const claude = toolkitStatusView(rows, configured).agents[1];
    expect(claude.mcp).toContain('notion-review');
    expect(claude.codeMcp).not.toContain('notion-review');
    for (const name of ['cthu', 'anki-local', 'obsidian']) {
      expect(claude.mcp).toContain(name);
      expect(claude.codeMcp).toContain(name);
    }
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
        join(import.meta.dir, '../../src/command/ai-toolkit-tui.ts'),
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
          for (let i = 0; i < 128 && !frame().includes('extra-skill-'); i++) {
            await setup.mockMouse.scroll(at.x, at.y, 'down');
            await setup.renderOnce();
          }
          assert.ok(!frame().includes('anki-create-english-card'));
          assert.ok(frame().includes('extra-skill-'));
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
    const command = createAiToolkitCommand({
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
      expect(preview).toHaveLength(6);
      expect(preview[0].skills[1].resources).toEqual(['references/release.md']);
      expect(preview[0].files).toEqual([
        'skills/anki/SKILL.md',
        samplePath,
        markerPath,
        toolkitIconPath,
      ]);
      expect(preview[0].destination).toContain(
        'cthu-ai-toolkit-chatgpt-desktop',
      );
      expect(JSON.stringify(preview)).not.toContain(fixtureAnkiUrl);
      await updateAnkiUrl(home);
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'all', '--dry-run', '--json'],
      });
      const missing = JSON.parse(chunks.pop() ?? '').result;
      expect(missing[0].status).toBe('planned');
      expect(missing[0].bindings).toContain('anki');
      expect(
        missing
          .slice(1)
          .every((row: { status: string }) => row.status === 'planned'),
      ).toBe(true);
      await expect(access(paths.state)).rejects.toThrow();
      await updateAnkiUrl(home, fixtureAnkiUrl);

      await rm(join(validator, 'missing.md'));
      await runCommand(command, {
        rawArgs: ['distribute', '--json'],
      });
      expect(calls).toEqual(
        toolkitTargets.filter((target) => target !== 'hermes'),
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
      expect(calls).toHaveLength(6);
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
      ).toEqual(toolkitTargets.map(() => 'installed'));

      const installedChatGpt = join(paths.state, 'results', 'chatgpt-web.json');
      const previousChatGpt = await readFile(installedChatGpt);
      await json(join(fixture, sampleDeclaration), {
        targets: enabledTargets('chatgpt-desktop'),
      });
      for (const options of [[], ['--dry-run']]) {
        await runCommand(command, {
          rawArgs: [
            'distribute',
            '--target',
            'chatgpt-web',
            '--json',
            ...options,
          ],
        });
        expect(JSON.parse(chunks.pop() ?? '').result[0].status).toBe('skipped');
      }
      expect(calls).toHaveLength(6);
      expect(await readFile(installedChatGpt)).toEqual(previousChatGpt);
    } finally {
      output.mockRestore();
      process.exitCode = oldExitCode;
    }
  });

  test('Claude preview, distribution, and status show Work and Code', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const command = createAiToolkitCommand({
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
    expect(release.mcp.map(({ name }) => name)).toEqual(['anki', 'notion']);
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
        ...(hasAnki ? ['anki'] : []),
        ...(['hermes', 'claude-3p'].includes(target) ? ['notion'] : []),
        ...(hasCard ? ['language-feedback'] : []),
      ]);
      expect(plan.hooks.map(({ name }) => name)).toEqual(
        hasCoach ? ['language-coach'] : [],
      );
      expect(Object.keys(plan.files)).toEqual([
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
    expect(selectToolkitTargets('chatgpt')).toEqual(['chatgpt-web']);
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
    const command = createAiToolkitCommand({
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

  test('DeepSeek provider respects all packaged skill invocation policies and preserves manual access', async () => {
    const release = await readToolkitRelease(source);
    const plan = await planTarget(
      release,
      'deepseek-harness',
      paths,
      async () => fixtureObsidianKey,
      async () => 'tech-key',
    );
    await buildToolkitPackage(plan, source);
    const provider = await import(
      pathToFileURL(join(plan.directory, 'provider.mjs')).href
    );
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
        '为什么 ChatGPT Desktop 里的 Cthu AI Toolkit English coach 在中文也触发了？',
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
                '<send_user_message_question_reply>[{"question":"Review the Toolkit hook in ChatGPT Desktop","answer":"已确认"}]',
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
        expect(
          hook['cthu-ai-toolkit-language-coach'].PreInvocation[0].command,
        ).toBe(
          `node "./${coachDirectory}/antigravity.mjs" card cthu-ai-toolkit_feedback`,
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
      'Cthu AI Toolkit language feedback',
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
    const unsupported = await readToolkitRelease(fixture);
    await expect(
      planToolkitTarget(unsupported, 'chatgpt-web', paths),
    ).rejects.toThrow('chatgpt-web binding adapter is unavailable for anki');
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

  test('builds a separate ChatGPT Web plugin archive for each version', async () => {
    const fixture = await portableFixture();
    const first = await readToolkitRelease(fixture);
    const firstPlan = await planToolkitTarget(first, 'chatgpt-web', paths);
    expect((await installToolkitTarget(firstPlan, fixture, paths)).status).toBe(
      'pending_publication',
    );
    const archive = await readFile(firstPlan.artifact);
    await buildToolkitPackage(firstPlan, fixture);
    expect(await readFile(firstPlan.artifact)).toEqual(archive);
    const firstFiles = unzipSync(archive);
    expect(Object.keys(firstFiles)).toHaveLength(4);
    expect(
      Object.keys(firstFiles).some((path) => path.includes('/skills/anki/')),
    ).toBe(false);
    const manifest = JSON.parse(
      strFromU8(firstFiles[`${firstPlan.pluginId}/plugin.json`]),
    );
    expect(manifest.name).toBe('cthu-ai-toolkit-chatgpt');
    expect(manifest.extensions['com.openai'].interface).toMatchObject({
      displayName: 'Cthu AI Toolkit',
      logo: `./${toolkitIconPath}`,
      composerIcon: `./${toolkitIconPath}`,
    });
    expect(
      Buffer.from(firstFiles[`${firstPlan.pluginId}/${toolkitIconPath}`]),
    ).toEqual(await readFile(join(source, toolkitIconPath)));
    const desktop = await planToolkitTarget(first, 'chatgpt-desktop', paths);
    expect(desktop.pluginId).toBe('cthu-ai-toolkit-chatgpt-desktop');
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

  test('packages Anki on local hosts using their MCP formats', async () => {
    const fixture = await fixtureSource();
    const release = await readToolkitRelease(fixture);
    const antigravity = await planToolkitTarget(release, 'antigravity', paths);
    await buildToolkitPackage(antigravity, fixture);
    expect(
      JSON.parse(
        await readFile(join(antigravity.directory, 'mcp_config.json'), 'utf8'),
      ),
    ).toEqual({
      mcpServers: {
        anki: {
          serverUrl: fixtureAnkiUrl,
          enabledTools: antigravity.mcpBindings.anki.enabledTools,
        },
        feedback: {
          command: 'node',
          args: [`\${PLUGIN_ROOT}/${feedbackDirectory}/server.mjs`],
          tools: { cthu_language_feedback_present: { eager: true } },
        },
      },
    });
    for (const [target, manifest, root] of [
      ['hermes', 'mcp.json', `\${PLUGIN_ROOT}`],
      ['claude-3p', '.mcp.json', `\${CLAUDE_PLUGIN_ROOT}`],
    ] as const) {
      const plan = await planToolkitTarget(release, target, paths);
      const files = await buildToolkitPackage(plan, fixture);
      expect(files).toContain(toolkitMcpBridgeFile);
      expect(files).toContain(manifest);
      const config = await readFile(join(plan.directory, manifest), 'utf8');
      expect(config).not.toContain(fixtureAnkiUrl);
      expect(JSON.parse(config).mcpServers.anki).toMatchObject({
        type: 'stdio',
        command: 'node',
        args: [`${root}/${toolkitMcpBridgeFile}`],
        env: {
          CTHU_TOOLKIT_ANKI_TOOLS: JSON.stringify(
            plan.mcpBindings.anki.enabledTools,
          ),
        },
      });
      if (target === 'claude-3p') {
        expect(JSON.parse(config).mcpServers.notion).toEqual({
          type: 'http',
          url: 'https://mcp.notion.com/mcp',
          oauth: true,
        });
        const codeMcp = JSON.parse(
          await readFile(
            join(claudeCodePluginDirectory(plan), '.mcp.json'),
            'utf8',
          ),
        );
        expect(codeMcp.mcpServers.notion).toBeUndefined();
      } else {
        expect(JSON.parse(config).mcpServers.notion).toEqual({
          type: 'streamable-http',
          url: 'https://mcp.notion.com/mcp',
        });
      }
    }

    const dsh = await planToolkitTarget(release, 'deepseek-harness', paths);
    await buildToolkitPackage(dsh, fixture);
    const patch = await readFile(
      join(dsh.directory, 'cordis.patch.yml'),
      'utf8',
    );
    expect(patch).not.toContain(fixtureAnkiUrl);
    expect(patch).not.toContain(paths.state);
    const rows: { id: string }[] = parseYaml(patch)[0].insert;
    expect(
      rows.find(({ id }) => id === 'cthu-ai-toolkit-language-coach'),
    ).toMatchObject({
      name: 'cthu-ai-toolkit/hooks/language-coach',
      config: { card: true },
    });
    const dshManifest = JSON.parse(
      await readFile(join(dsh.directory, 'package.json'), 'utf8'),
    );
    expect(dshManifest).toMatchObject({
      name: 'cthu-ai-toolkit',
      dependencies: { 'dsh-mcp-apps': '0.3.1' },
      exports: {
        './hooks/language-coach': './hooks/language-coach/deepseek-harness.mjs',
      },
    });
    expect(dshManifest.files).toContain('dsh-mcp-apps.yml');
    expect(dshManifest.files).toContain(`${feedbackDirectory}/v1.html`);
    expect(
      await readFile(join(dsh.directory, feedbackDirectory, 'v1.html')),
    ).toEqual(await readFile(join(source, feedbackDirectory, 'v1.html')));
    expect(
      rows.find(({ id }) => id === 'cthu-ai-toolkit-mcp-anki'),
    ).toMatchObject({
      name: '@deepseek-ai/dsh-mcp-client',
      config: {
        serverName: 'anki',
        transport: 'stdio',
        command: 'node',
        args: [
          '--input-type=module',
          '--eval',
          await readFile(join(source, 'mcp/cthu/bridge.mjs'), 'utf8'),
        ],
        env: {
          CTHU_TOOLKIT_ANKI_TOOLS: JSON.stringify(
            dsh.mcpBindings.anki.enabledTools,
          ),
        },
      },
    });

    await updateAnkiUrl(home);
    for (const target of toolkitTargets.filter(
      (target) => target !== 'chatgpt-web',
    ))
      expect(
        (await planToolkitTarget(release, target, paths)).mcpBindings.anki.url,
      ).toBe('https://anki.shadowsnexus.com/mcp');
    expect(
      (await planToolkitTarget(release, 'chatgpt-web', paths)).bindings,
    ).toEqual([]);
  });

  test('the local Anki bridge filters discovery and rejects non-allowlisted calls', async () => {
    await updateAnkiUrl(home);
    const preload = join(home, 'mcp-fixture.mjs');
    await writeFile(
      preload,
      `
      globalThis.fetch = async (url, init) => {
        const { id, method, params } = JSON.parse(init.body);
        if (url !== 'https://anki.shadowsnexus.com/mcp') throw new Error('Unexpected MCP URL');
        const respond = (result) => Response.json({ jsonrpc: '2.0', id, result });
        if (method === 'initialize') return Response.json({
          jsonrpc: '2.0', id,
          result: { protocolVersion: '2025-06-18', capabilities: { tools: {} } },
        }, { headers: { 'Mcp-Session-Id': 'test-session' } });
        if (init.headers['Mcp-Session-Id'] !== 'test-session') throw new Error('Session missing');
        if (method === 'notifications/initialized') return new Response(null, { status: 202 });
        if (method === 'tools/list') return new Response(
          'data: ' + JSON.stringify({ jsonrpc: '2.0', id, result: {
            tools: [{ name: 'get_sync_status' }, { name: 'delete_notes' }],
          } }) + '\\n\\n',
          { headers: { 'Content-Type': 'text/event-stream' } },
        );
        if (method === 'tools/call' && params.name === 'get_sync_status')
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
          CTHU_TOOLKIT_ANKI_TOOLS: '["get_sync_status"]',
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
        { name: 'get_sync_status' },
      ]);
      expect(
        (await call('tools/call', { name: 'delete_notes' })).error.message,
      ).toContain('outside the Cthu AI Toolkit allowlist');
      expect(
        (await call('tools/call', { name: 'get_sync_status' })).result
          .content[0].text,
      ).toBe('{"required":0}');
    } finally {
      child.stdin.end();
      lines.close();
      await exited;
    }
  });

  test('the Anki bridge delegates OAuth on HTTP 401 and retains the allowlist', async () => {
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
        if (!args.includes('mcp-remote@0.1.44') || !args.includes(${JSON.stringify(fixtureAnkiUrl)}))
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
              ? { tools: [{ name: 'get_sync_status' }, { name: 'delete_notes' }] }
              : params.name === 'get_sync_status'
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
          CTHU_TOOLKIT_ANKI_TOOLS: '["get_sync_status"]',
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
        { name: 'get_sync_status' },
      ]);
      expect(
        (await call('tools/call', { name: 'delete_notes' })).error.message,
      ).toContain('outside the Cthu AI Toolkit allowlist');
      expect(
        (await call('tools/call', { name: 'get_sync_status' })).result
          .content[0].text,
      ).toBe('synced');
    } finally {
      child.stdin.end();
      lines.close();
      await exited;
    }
  });

  test('pins the Hermes hook and Anki and reconciles only Toolkit profile entries', async () => {
    process.env.HERMES_HOME = join(home, 'Hermes profile');
    const fixture = await fixtureSource();
    await cp(
      join(directFixtures, 'mcp/obsidian-remote'),
      join(fixture, 'mcp/obsidian-remote'),
      {
        recursive: true,
      },
    );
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
    const legacyCommand = `node '${installedHooks}'/language-coach/hermes.mjs`;
    await mkdir(profile, { recursive: true });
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
    const run = async (command: string, args: string[], cwd?: string) => {
      if (command === 'git') {
        const result = Bun.spawnSync(['git', ...args], { cwd });
        return {
          code: result.exitCode,
          stdout: result.stdout.toString(),
          stderr: result.stderr.toString(),
        };
      }
      if (args[1] === 'install') {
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
      toolkitMcpBridgeFile,
      'plugin.json',
      'skills/anki/SKILL.md',
    ]);
    expect(
      await readFile(join(plan.artifact, 'mcp.json'), 'utf8'),
    ).not.toContain(fixtureAnkiUrl);
    expect(
      await readFile(join(plan.artifact, 'mcp.json'), 'utf8'),
    ).not.toContain(fixtureObsidianKey);
    expect(await readFile(join(profile, '.env'), 'utf8')).toContain(
      `${hermesBearerKeyEnv('obsidian-remote')}=${fixtureObsidianKey}`,
    );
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
    plan.mcpBindings['obsidian-remote'].apiKey = 'rotated-hermes-key';
    await installToolkitTarget(plan, fixture, paths, run);
    expect(installedRevisions).toHaveLength(1);
    expect(await readFile(join(profile, '.env'), 'utf8')).toContain(
      `${hermesBearerKeyEnv('obsidian-remote')}=rotated-hermes-key`,
    );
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
      accountPluginId: 'private-toolkit',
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
    const command = createAiToolkitCommand({
      source: () => fixture,
      paths: () => paths,
      install: installToolkitTarget,
    });
    const chunks: string[] = [];
    const output = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    const args = {
      rawArgs: ['distribute', '--target', 'chatgpt-web', '--json'],
    };
    try {
      await runCommand(command, args);
      expect(
        JSON.parse(chunks.pop() ?? '').result[0].chatgptUpdate,
      ).toBeUndefined();
      await json(receiptPath, receipt);
      await runCommand(command, args);
    } finally {
      output.mockRestore();
    }
    const report = JSON.parse(chunks.pop() ?? '').result[0];
    expect(report.status).toBe('pending_publication');
    expect(report.pluginId).toBe(previous.pluginId);
    expect(report.chatgptUpdate).toEqual({
      accountPluginId: receipt.accountPluginId,
      previousReleaseId: receipt.releaseId,
      deletePaths: ['skills/departing/SKILL.md', 'skills/departing/notes.md'],
    });
    const humanOutput = spyOn(processOutput.stdout, 'write').mockImplementation(
      (chunk) => chunks.push(chunk),
    );
    try {
      await runCommand(command, {
        rawArgs: ['distribute', '--target', 'chatgpt-web'],
      });
      const human = chunks.pop() ?? '';
      expect(human).toContain('Awaiting publication');
      expect(human).toContain('Artifact  ');
      expect(human).toContain('Verify and remove  skills/departing/SKILL.md');
    } finally {
      humanOutput.mockRestore();
    }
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
      `${prefix}${toolkitIconPath}`,
      `${prefix}plugin.json`,
      `${prefix}${samplePath}`,
      `${prefix}${markerPath}`,
    ]);
  });

  test('installs only the ChatGPT Desktop toolkit and refreshes its URL at the same version', async () => {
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
    const release = await directRelease();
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
    expect(new Set(plan.mcpBindings.anki.enabledTools)).toEqual(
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
    const nextUrl = 'https://next-anki.example.invalid/mcp';
    await updateAnkiUrl(home, nextUrl);
    const next = await planToolkitTarget(
      release,
      'chatgpt-desktop',
      paths,
      async () => 'rotated-desktop-key',
    );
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
        'cthu-ai-toolkit-chatgpt-desktop@personal': {
          enabled: true,
          mcp_servers: {
            anki: { enabled_tools: plan.mcpBindings.anki.enabledTools },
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
      displayName: 'Cthu AI Toolkit',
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
    expect(runtimeMcp.anki).toEqual({ url: nextUrl });
    expect(runtimeMcp['obsidian-remote']).toEqual({
      url: 'https://obsidian-mcp.shadowsnexus.com/mcp/',
      http_headers: { Authorization: 'Bearer rotated-desktop-key' },
    });
    expect(runtimeMcp['language-feedback']).toEqual({
      command: 'node',
      args: [`./${feedbackDirectory}/server.mjs`],
      cwd: installed.replaceAll('\\', '/'),
      env: { CTHU_TOOLKIT_TARGET: 'chatgpt-desktop' },
    });
    const packagedMcp = JSON.parse(
      await readFile(join(next.directory, '.mcp.json'), 'utf8'),
    ).mcpServers;
    expect(packagedMcp.anki).toEqual({ url: nextUrl });
    const runtimeHooks = JSON.parse(
      await readFile(join(installed, 'hooks/hooks.json'), 'utf8'),
    );
    const command = runtimeHooks.hooks.UserPromptSubmit[0].hooks[0].command;
    expect(command).toBe(
      `node "${next.directory.replaceAll('\\', '/')}/${coachDirectory}/chatgpt-desktop.mjs" card`,
    );
    await access(join(installed, `${feedbackDirectory}/v1.html`));
    await json(chcConfigPath(home), { mcp: { anki: { url: 'invalid' } } });
    await expect(
      planToolkitTarget(release, 'chatgpt-desktop', paths),
    ).rejects.toThrow('chc config set mcp.anki.remote.url');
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
      await cp(
        join(directFixtures, 'mcp/obsidian-remote'),
        join(fixture, 'mcp/obsidian-remote'),
        {
          recursive: true,
        },
      );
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
          await json(installed, { version: requested.version });
          await cp(
            join(requested.directory, 'cordis.patch.yml'),
            join(dirname(installed), 'cordis.patch.yml'),
          );
          await json(manifest, {
            dsh: { profile: { bundles: [current.pluginId] } },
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
        ).toEqual({
          status: 'installed',
        });
        expect(waited).toBe(true);
        requested = current;
        expect(
          await installToolkitTarget(current, fixture, paths, run),
        ).toEqual({
          status: 'installed',
        });
        expect(
          await installToolkitTarget(current, fixture, paths, run),
        ).toEqual({
          status: 'installed',
        });
        current.mcpBindings['obsidian-remote'].apiKey = 'rotated-dsh-key';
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
        ).toContain('rotated-dsh-key');
        await json(manifest, { dsh: { profile: { bundles: [] } } });
        const disabled = await installToolkitTarget(
          current,
          fixture,
          paths,
          run,
        );
        expect(disabled.status).toBe('pending_install');
        expect(disabled.detail).toContain('enable Cthu AI Toolkit');
        expect(adds).toEqual(
          [older, current, current].map(({ artifact }) => [
            'plugin',
            '--profile',
            'desktop',
            'add',
            `file:./${basename(artifact)}`,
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
    await cp(
      join(directFixtures, 'mcp/obsidian-remote'),
      join(fixture, 'mcp/obsidian-remote'),
      {
        recursive: true,
      },
    );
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
    const nextUrl = 'https://next-anki.example.invalid/mcp';
    await updateAnkiUrl(home, nextUrl);
    const next = await planToolkitTarget(
      release,
      'antigravity',
      paths,
      async () => 'rotated-antigravity-key',
    );
    await installToolkitTarget(next, fixture, paths, agy);
    expect(
      JSON.parse(
        await readFile(join(next.destination, 'mcp_config.json'), 'utf8'),
      ).mcpServers.anki.serverUrl,
    ).toBe(nextUrl);
    expect(
      JSON.parse(
        await readFile(join(next.destination, 'mcp_config.json'), 'utf8'),
      ).mcpServers['obsidian-remote'].headers.Authorization,
    ).toBe('Bearer rotated-antigravity-key');
    expect(calls.filter((call) => call[2] === 'install')).toHaveLength(1);
    await expect(
      installToolkitTarget(plan, fixture, paths, async (_command, args) => {
        expect(args[1]).toBe('validate');
        return { code: 1, stdout: '', stderr: 'invalid package' };
      }),
    ).rejects.toThrow('invalid package');
  });
});
