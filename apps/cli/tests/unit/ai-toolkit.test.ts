import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { createHash } from 'node:crypto';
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
import { dirname, join } from 'node:path';
import { runCommand } from 'citty';
import { strFromU8, unzipSync } from 'fflate';
import { parse as parseToml } from 'smol-toml';
import { createAiToolkitCommand } from '../../src/command/ai-toolkit.command';
import { formatToolkitStatus } from '../../src/command/ai-toolkit-output';
import {
  chatgptToolkitArchivePath,
  planToolkitTarget,
  readToolkitRelease,
  selectToolkitTargets,
  type ToolkitPaths,
  toolkitIconPath,
  toolkitTargets,
} from '../../src/domain/ai-toolkit';
import { buildToolkitPackage } from '../../src/domain/ai-toolkit-package';
import {
  chcConfigPath,
  updateAnkiUrl,
} from '../../src/domain/chc-config-store';
import { installToolkitTarget } from '../../src/infra/ai-toolkit-installers';
import { processOutput } from '../../src/runtime/output';
import { displayWidth } from '../../src/runtime/terminal-text';

const source = join(import.meta.dir, '../../../../ai-toolkit');
const samplePath = 'skills/sample-skill/SKILL.md';
const markerPath = 'skills/sample-skill/references/release.md';
const sampleDeclaration = 'skills/sample-skill/distribution.yaml';
const mcpDeclaration = 'mcp/anki/distribution.yaml';
const fixtureAnkiUrl = 'https://anki.example.invalid/mcp';

let home: string;
let paths: ToolkitPaths;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'cthu-toolkit-test-'));
  paths = {
    home,
    state: join(home, 'state'),
    claudeRoot: join(home, 'Claude', 'org-plugins'),
    dshProfile: 'desktop',
  };
  await updateAnkiUrl(home, fixtureAnkiUrl);
});
afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});

async function json(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value));
}

async function fixtureSource() {
  const fixture = join(home, 'toolkit');
  await cp(source, fixture, { recursive: true });
  return fixture;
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
  const root = await fixtureSource();
  await fixtureSkill(root, 'sample-skill', {
    targets: toolkitTargets,
    resources: ['references/release.md'],
  });
  await mkdir(dirname(join(root, markerPath)), { recursive: true });
  await writeFile(join(root, markerPath), 'Fixture release reference');
  return root;
}

describe('Cthu AI Toolkit', () => {
  test('distribution summarizes skipped targets and keeps paths and errors available', async () => {
    const release = await readToolkitRelease(source);
    const command = createAiToolkitCommand({
      source: () => source,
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
      expect(errors).toEqual([]);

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

      await updateAnkiUrl(home);
      await runCommand(command, {
        rawArgs: ['distribute', '--dry-run', '--quiet'],
      });
      expect(chunks).toEqual([]);
      expect(errors.join('')).toContain('chc config set mcp.anki.url');
      expect(process.exitCode).toBe(1);
    } finally {
      output.mockRestore();
      errorOutput.mockRestore();
      process.exitCode = oldExitCode;
    }
  });

  test('status separates current package content from saved results and paths', async () => {
    const release = await readToolkitRelease(source);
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
      source: () => source,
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
      expect(table).toMatch(/ChatGPT Desktop[^\n]*Failed[^\n]*1 skill · 1 MCP/);
      expect(table).toMatch(
        /ChatGPT Web[^\n]*Awaiting publication[^\n]*0\.2\.0[^\n]*No package/,
      );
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
      { release },
      { columns: 30 },
    );
    expect(compact).toContain('Package  No package');
    expect(compact.split('\n').every((line) => displayWidth(line) <= 30)).toBe(
      true,
    );
  });

  test('CLI preview is read only, and a retry affects only the failed target', async () => {
    const fixture = await portableFixture();
    const validator = await fixtureSkill(fixture, 'hermes-check', {
      targets: ['hermes'],
      resources: ['missing.md'],
    });
    await writeFile(join(validator, 'missing.md'), 'Fixture');
    const calls: string[] = [];
    const command = createAiToolkitCommand({
      source: () => fixture,
      paths: () => paths,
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
      expect(missing[0].status).toBe('failed');
      expect(missing[0].detail).toContain('chc config set mcp.anki.url');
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
        JSON.parse(chunks.pop() ?? '').result.map(
          (row: { status: string }) => row.status,
        ),
      ).toEqual(toolkitTargets.map(() => 'installed'));

      const installedChatGpt = join(paths.state, 'results', 'chatgpt-web.json');
      const previousChatGpt = await readFile(installedChatGpt);
      await json(join(fixture, sampleDeclaration), {
        targets: ['chatgpt-desktop'],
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
  test('plans each release without writing and applies target selections', async () => {
    const release = await readToolkitRelease(source);
    for (const target of toolkitTargets) {
      const plan = await planToolkitTarget(release, target, paths);
      const codex = target === 'chatgpt-desktop';
      expect(plan.skills.map((skill) => skill.name)).toEqual(
        codex ? ['anki'] : [],
      );
      expect(plan.bindings).toEqual(codex ? ['anki'] : []);
      expect(Object.keys(plan.files)).toEqual(
        codex ? ['skills/anki/SKILL.md', toolkitIconPath] : [],
      );
    }
    await expect(access(paths.state)).rejects.toThrow();
    expect(selectToolkitTargets('codex')).toEqual(['chatgpt-desktop']);
    expect(selectToolkitTargets('chatgpt')).toEqual(['chatgpt-web']);
    expect(() => selectToolkitTargets(undefined)).toThrow('Use --target');
    const fixture = await fixtureSource();
    await fixtureSkill(fixture, 'zeta-chat', { targets: ['chatgpt-web'] });
    await fixtureSkill(fixture, 'alpha-chat', { targets: ['chatgpt-web'] });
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

  test('rejects invalid declarations and centralized or mixed manifests', async () => {
    const fixture = await portableFixture();
    const declaration = join(fixture, sampleDeclaration);
    for (const [targets, message] of [
      [['unknown'], 'Unknown target: unknown'],
      [
        ['chatgpt-desktop', 'chatgpt-desktop'],
        'duplicate entry: chatgpt-desktop',
      ],
      [['chatgpt-desktop', 'codex'], 'duplicate entry: chatgpt-desktop'],
      [[], 'targets must select at least one target'],
    ] as const) {
      await json(declaration, { targets });
      await expect(readToolkitRelease(fixture)).rejects.toThrow(message);
    }
    await writeFile(declaration, 'targets: [');
    await expect(readToolkitRelease(fixture)).rejects.toThrow(
      'distribution.yaml:',
    );
    await json(declaration, { targets: ['chatgpt-desktop'] });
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
      await json(declaration, { targets: ['chatgpt-desktop'], resources });
      await expect(
        planToolkitTarget(
          await readToolkitRelease(fixture),
          'chatgpt-desktop',
          paths,
        ),
      ).rejects.toThrow(message);
    }
    await json(declaration, {
      targets: ['chatgpt-desktop'],
      requires: ['anki-write'],
    });
    const release = await readToolkitRelease(fixture);
    await expect(
      planToolkitTarget(release, 'chatgpt-desktop', paths),
    ).rejects.toThrow(
      'chatgpt-desktop has no anki-write binding for sample-skill',
    );
    await json(join(fixture, mcpDeclaration), { targets: ['hermes'] });
    const unsupported = await readToolkitRelease(fixture);
    await expect(
      planToolkitTarget(unsupported, 'hermes', paths),
    ).rejects.toThrow('hermes binding adapter is unavailable for anki');
    await rm(join(fixture, mcpDeclaration));
    await json(declaration, { targets: ['chatgpt-desktop'] });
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
      targets: ['chatgpt-web'],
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
      targets: ['chatgpt-desktop'],
    });
    await rm(join(fixture, 'skills/anki/distribution.yaml'));
    await rm(join(fixture, mcpDeclaration));
    await json(join(fixture, 'toolkit.yaml'), {
      version: '0.2.4',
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
    const release = await readToolkitRelease(source);
    const plan = await planToolkitTarget(release, 'chatgpt-desktop', paths);
    expect(new Set(plan.codexBindings.anki.enabledTools)).toEqual(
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
        'cthu-ai-toolkit-chatgpt-desktop@personal': {
          enabled: true,
          mcp_servers: {
            anki: { enabled_tools: plan.codexBindings.anki.enabledTools },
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
    expect(
      JSON.parse(await readFile(join(installed, '.mcp.json'), 'utf8')),
    ).toEqual({
      mcpServers: { anki: { url: nextUrl } },
    });
    expect(
      JSON.parse(await readFile(join(next.directory, '.mcp.json'), 'utf8')),
    ).toEqual({
      mcpServers: { anki: { url: nextUrl } },
    });
    await json(chcConfigPath(home), { mcp: { anki: { url: 'invalid' } } });
    await expect(
      planToolkitTarget(release, 'chatgpt-desktop', paths),
    ).rejects.toThrow('chc config set mcp.anki.url');
    expect(await readFile(join(installed, '.mcp.json'), 'utf8')).toContain(
      nextUrl,
    );
    await expect(
      access(join(installed, 'skills/distribution-check')),
    ).rejects.toThrow();
  });

  test('Claude copies only its plugin and reports pending sync', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'claude-3p', paths);
    const neighbor = join(
      dirname(plan.destination),
      'existing',
      'manifest.json',
    );
    await json(neighbor, { enabled: true });
    expect((await installToolkitTarget(plan, fixture, paths)).status).toBe(
      'pending_sync',
    );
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
    expect(JSON.parse(await readFile(neighbor, 'utf8'))).toEqual({
      enabled: true,
    });
    const markerFiles = [plan.artifact, plan.destination].map((root) =>
      join(root, markerPath),
    );
    const previousTime = new Date('2000-01-01T00:00:00Z');
    for (const path of markerFiles)
      await utimes(path, previousTime, previousTime);
    await installToolkitTarget(plan, fixture, paths);
    for (const path of markerFiles)
      expect((await stat(path)).mtimeMs).toBe(previousTime.getTime());
  });

  test('Antigravity passes native validation, then installs and verifies the version', async () => {
    const fixture = await portableFixture();
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'antigravity', paths);
    const calls: string[][] = [];
    let installed = false;
    const result = await installToolkitTarget(
      plan,
      fixture,
      paths,
      async (command, args) => {
        calls.push([command, ...args]);
        if (args[1] === 'install') installed = true;
        const plugins = installed
          ? [{ name: plan.pluginId, version: plan.version, enabled: true }]
          : [];
        return { code: 0, stderr: '', stdout: JSON.stringify(plugins) };
      },
    );
    expect(result.status).toBe('installed');
    expect(calls[0]).toEqual([
      'agy',
      'plugin',
      'validate',
      '--strict',
      plan.directory,
    ]);
    expect(calls).toContainEqual(['agy', 'plugin', 'install', plan.directory]);
    await expect(
      installToolkitTarget(plan, fixture, paths, async (_command, args) => {
        expect(args[1]).toBe('validate');
        return { code: 1, stdout: '', stderr: 'invalid package' };
      }),
    ).rejects.toThrow('invalid package');
  });
});
