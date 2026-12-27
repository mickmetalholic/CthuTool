import { afterEach, expect, test } from 'bun:test';
import { execFile, execFileSync } from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { parse } from 'yaml';
import {
  adoptFiles,
  applyTarget,
  editMerge,
  fileChanges,
  fileChoices,
  prepareDraft,
  templateProfile,
} from '../../src/domain/dotfiles/configuration';

import {
  createDotfilesSystem,
  type DotfilesSystem,
} from '../../src/infra/dotfiles/system';

const exec = promisify(execFile);
const node = execFileSync('node', ['-p', 'process.execPath'], {
  encoding: 'utf8',
}).trim();
const root = resolve(import.meta.dir, '../../../..');
const entry = join(root, 'apps/cli/bin/chc.mjs');
const machine = createDotfilesSystem();
// Real chezmoi and CLI subprocesses must agree with the fixture's platform.
const host =
  machine.os === 'windows'
    ? 'windows-desktop'
    : machine.os === 'darwin'
      ? 'darwin-macbook-pro'
      : machine.wsl
        ? 'linux-wsl'
        : 'linux-ubuntu-server';
const dirs: string[] = [];
async function temporary() {
  const p = await mkdtemp(join(tmpdir(), 'chc-config-integration-'));
  dirs.push(p);
  return realpath(p);
}
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});
const env = (home: string) => ({
  ...process.env,
  HOME: home,
  USERPROFILE: home,
  XDG_CONFIG_HOME: join(home, '.config'),
  XDG_DATA_HOME: join(home, '.local/share'),
  XDG_CACHE_HOME: join(home, '.cache'),
  NOTION_TOKEN: '',
});
async function cli(args: string[], home: string) {
  try {
    return {
      code: 0,
      ...(await exec(node, [entry, ...args], {
        env: env(home),
        cwd: home,
      })),
    };
  } catch (e) {
    const r = e as { code: number; stdout: string; stderr: string };
    return r;
  }
}

test('flat commands from another cwd, scoped JSON, old trees and unconfirmed apply fail closed', async () => {
  const home = await temporary();
  const help = await cli(['dotfiles', '--help'], home);
  expect(help.code).toBe(0);
  for (const leaf of ['diff', 'apply', 'add'])
    expect(help.stdout).toContain(leaf);
  const completion = await cli(['__complete', 'dotfiles', ''], home);
  expect(completion.stdout.trim().split(/\r?\n/).sort()).toEqual([
    'add',
    'apply',
    'diff',
  ]);
  for (const args of [
    ['dotfiles', 'notion', 'pull'],
    ['dotfiles', 'config', 'apply'],
    ['dotfiles', 'env', 'setup'],
    ['dotfiles', 'diff', '--source', home],
    ['dotfiles', 'apply', '--only', 'config'],
    ['dotfiles', 'diff', '--only', 'other'],
    ['config', 'set', 'dotfiles.host', host],
    ['config', 'set', 'dotfiles.source', home],
  ]) {
    expect((await cli([...args, '--json'], home)).code).not.toBe(0);
  }
  const noDevice = await cli(
    ['dotfiles', 'diff', '--only', 'tools', '--json'],
    home,
  );
  expect(noDevice.code).not.toBe(0);
  expect(JSON.parse(noDevice.stdout).result.errors.tools).toContain(
    'dotfiles.device',
  );
  const diff = await cli(
    ['dotfiles', 'diff', '--only', 'config', '--json'],
    home,
  );
  const data = JSON.parse(diff.stdout);
  expect(data.result.source).toBe(root);
  expect(data.result.errors.tools).toBeUndefined();
  expect(diff.stdout).not.toContain('NOTION_TOKEN');
  expect(
    await readFile(join(home, '.cthutool/config.json'), 'utf8').catch(
      () => undefined,
    ),
  ).toBeUndefined();
});
const binary = process.env.CHC_TEST_CHEZMOI;
const rendererTest = binary ? test : test.skip;
async function renderer() {
  const home = await temporary();
  const source = await temporary();
  await cp(join(root, 'dotfiles'), join(source, 'dotfiles'), {
    recursive: true,
  });
  for (const f of ['.chezmoiroot', '.chezmoiversion'])
    await cp(join(root, f), join(source, f));
  const configFile = join(home, '.config/chezmoi/chezmoi.toml');
  const calls: string[][] = [];
  const base = createDotfilesSystem();
  const system: DotfilesSystem = {
    ...base,
    home,
    environment: env(home),
    run: async (command, args, options) => {
      if (command === 'powershell.exe' && options?.env) {
        const folder = Object.values(options.env).find(
          (v) => typeof v === 'string' && v.startsWith(join(home, '.cthutool')),
        );
        if (!folder) throw new Error('ACL path escaped isolated home');
        return base.run(command, args, options);
      }
      if (command === 'git') return base.run(command, args, options);
      if (command !== 'chezmoi' && command !== binary)
        throw new Error(`Unexpected side-effect command ${command}`);
      calls.push(args);
      try {
        const pending = exec(
          binary as string,
          [
            ...(!args.includes('--config') ? ['--config', configFile] : []),
            ...(options?.terminal ? ['--no-tty'] : []),
            ...args,
          ],
          { env: env(home) },
        );
        if (options?.terminal && args.includes('apply'))
          pending.child.stdin?.end('a\n');
        const r = await pending;
        return { code: 0, ...r };
      } catch (e) {
        const r = e as { code: number; stdout: string; stderr: string };
        if (r.code !== 0) r.stderr = `${JSON.stringify(args)}: ${r.stderr}`;
        return r;
      }
    },
    which: async (c) =>
      c === 'chezmoi' ? binary : ['git', 'mise'].includes(c) ? c : undefined,
    fetch: async () => {
      throw new Error('Unexpected network');
    },
  };
  return { home, source, system, calls, configFile };
}
rendererTest(
  'all five host templates use target OS/shell/terminal without old identity overrides',
  async () => {
    const { home, source, system } = await renderer();
    const catalog = parse(
      await readFile(
        join(source, 'dotfiles/home/.chezmoidata/hosts.yaml'),
        'utf8',
      ),
    ) as { hosts: Record<string, { os: string; shell: string }> };
    for (const [id, h] of Object.entries(catalog.hosts)) {
      const raw = await system.run('chezmoi', [
        '--source',
        source,
        '--destination',
        home,
        '--override-data',
        JSON.stringify({ local: { host: id }, chezmoi: { os: h.os } }),
        'managed',
        '--include',
        'files,symlinks',
        '--path-style',
        'absolute',
        '--nul-path-separator',
      ]);
      expect(raw.code).toBe(0);
      const targets = raw.stdout.split('\0').filter(Boolean);
      expect(targets.some((t) => t.endsWith('.gitconfig'))).toBe(false);
      expect(targets.some((t) => t.endsWith('.editorconfig'))).toBe(true);
      expect(
        targets.some((t) => t.replaceAll('\\', '/').includes('/.config/mise/')),
      ).toBe(false);
      expect(targets.some((t) => t.endsWith('.zshrc'))).toBe(h.shell === 'zsh');
      expect(targets.some((t) => t.endsWith('.bashrc'))).toBe(
        h.shell === 'bash',
      );
      expect(
        targets.some((t) => t.endsWith('Microsoft.PowerShell_profile.ps1')),
      ).toBe(h.shell === 'pwsh');
      for (const target of targets) {
        const r = await system.run('chezmoi', [
          '--source',
          source,
          '--destination',
          home,
          '--override-data',
          JSON.stringify({ local: { host: id }, chezmoi: { os: h.os } }),
          'cat',
          target,
        ]);
        expect(r.code).toBe(0);
        expect(r.stdout).not.toContain('yuanshenmick@gmail.com');
        for (const [suffix, local] of [
          ['Microsoft.PowerShell_profile.ps1', 'profile.local.ps1'],
          ['.zshrc', '.zshrc.local'],
          ['.bashrc', '.bashrc.local'],
          ['.profile', '.profile.local'],
        ]) {
          if (target.endsWith(suffix)) expect(r.stdout).toContain(local);
        }
      }
    }
  },
);

if (process.platform === 'win32') {
  rendererTest(
    'PowerShell shares Git and SSH helpers, loads optional overrides once and stays quiet in scripts',
    async () => {
      const { home, source, system } = await renderer();
      const dir = join(home, 'Documents/PowerShell');
      await mkdir(dir, { recursive: true });
      const main = join(dir, 'Microsoft.PowerShell_profile.ps1');
      const local = join(dir, 'profile.local.ps1');
      const marker =
        '# >>> cthutool chc completion >>>\n$global:completionCount += 1\n# <<< cthutool chc completion <<<\n';
      await writeFile(main, marker);
      await writeFile(local, '$global:overrideCount += 1\n');
      const files = await fileChanges(system, source, host, true);
      expect(files.some((f) => f.target === local)).toBe(false);
      const row = files.find((f) => f.target === main);
      if (!row) throw new Error('Missing PowerShell profile diff');
      expect(row.repositoryDetail).toContain('-{{- $profile :=');
      expect(row.repositoryDetail).not.toContain('overrideCount');
      await applyTarget(system, source, host, row, 'apply');
      const script = join(home, 'check.ps1');
      await mkdir(join(home, '.ssh'), { recursive: true });
      await writeFile(
        join(home, '.ssh/config'),
        'Host chc-test-one chc-test-two chc-test-* !chc-test-ignore # example\nHost chc-test-one\n',
      );
      await writeFile(
        script,
        [
          '$ErrorActionPreference="Stop"',
          "function mise { '$global:activated = 1' }",
          'function starship { throw "Unexpected Starship initialization" }',
          'function oh-my-posh { throw "Unexpected prompt initialization" }',
          'function fastfetch { throw "Unexpected banner" }',
          'function zoxide { "# stub" }',
          '. (Join-Path $PSScriptRoot "Documents/PowerShell/Microsoft.PowerShell_profile.ps1")',
          'if($global:activated -ne 1 -or $global:completionCount -ne 1){ throw "Profile setup failed" }',
          'if([int]$global:overrideCount -ne [int]$env:EXPECT_OVERRIDE){ throw "Unexpected override count" }',
          'if((Get-Alias gfp).Definition -ne "Remove-StaleLocalBranches-Confirm"){ throw "Missing gfp" }',
          '$sshMatches=(TabExpansion2 "ssh chc-test-" 13).CompletionMatches.CompletionText',
          'if(($sshMatches -join ",") -ne "chc-test-one,chc-test-two"){ throw "SSH host completion failed" }',
          'function git {',
          '  $global:LASTEXITCODE=0',
          '  if($args[0] -eq "for-each-ref"){ "inactive`tgone`t"; "active`tgone`tC:/work"; "current`t`t"; return }',
          '  $global:gitCalls += @($args -join " ")',
          '}',
          'function Read-Host { $global:reply }',
          '$global:gitCalls=@()',
          '$global:reply="n"',
          'gfp',
          'if($gitCalls.Count){ throw "Cancelled deletion ran" }',
          '$global:reply="y"',
          'gfp',
          'if(($gitCalls -join ",") -ne "branch -d -- inactive"){ throw "Unexpected branch selection" }',
        ].join('\n'),
      );
      const check = (override: string) =>
        exec('pwsh', ['-NoProfile', '-NonInteractive', '-File', script], {
          env: { ...env(home), EXPECT_OVERRIDE: override },
        });
      await check('1');
      await rm(local);
      await check('0');
      expect(
        (await fileChanges(system, source, host)).some(
          (f) => f.target === main,
        ),
      ).toBe(false);
    },
  );
}

rendererTest(
  'native adoption validates all paths and backup/Git policy before source mutation',
  async () => {
    const { home, source, system, configFile } = await renderer();
    await exec('git', ['init', source]);
    await mkdir(join(home, '.cthutool/state'), { recursive: true });
    await mkdir(dirname(configFile), { recursive: true });
    await writeFile(configFile, `[data.local]\nhost = "${host}"\n`);
    await expect(adoptFiles(system, source, host, [], true)).rejects.toThrow(
      'Usage',
    );
    const file = join(home, '.example');
    await writeFile(file, 'local');
    for (const excluded of [
      '.gitconfig',
      '.ssh/config',
      '.ssh/id_ed25519',
      '.cthutool/credentials/notion.json',
    ])
      await expect(
        adoptFiles(system, source, host, [file, join(home, excluded)], true),
      ).rejects.toThrow('Sensitive');
    await expect(
      readFile(join(source, 'dotfiles/home/dot_example')),
    ).rejects.toThrow();
    await expect(
      adoptFiles(system, source, host, [file, join(home, '.missing')], true),
    ).rejects.toThrow('does not exist');
    const state = join(home, '.cthutool/state');
    const { rename } = await import('node:fs/promises');
    await rename(state, `${state}-preserved`);
    await writeFile(state, 'not a directory');
    await expect(
      adoptFiles(system, source, host, [file], true),
    ).rejects.toThrow();
    expect(await readFile(file, 'utf8')).toBe('local');
    await expect(
      readFile(join(source, 'dotfiles/home/dot_example')),
    ).rejects.toThrow();
    await rm(state);
    await rename(`${state}-preserved`, state);
    await writeFile(
      configFile,
      `${await readFile(configFile, 'utf8')}\n[git]\nautoCommit = true\n`,
    );
    await expect(
      adoptFiles(system, source, host, [file], true),
    ).rejects.toThrow('git.autoCommit');
    await expect(
      readFile(join(source, 'dotfiles/home/dot_example')),
    ).rejects.toThrow();
  },
);
(process.platform === 'win32' ? test.skip : rendererTest)(
  'real npm bootstrap launcher retains its Node/prefix, SSH origin and active templates across source use and update check',
  async () => {
    const { home } = await renderer();
    const { chmod, stat } = await import('node:fs/promises');
    const primary = join(home, 'Documents/GitHub/CthuTool');
    const alternate = join(home, 'alternate');
    const remote = join(home, 'remote.git');
    const bin = join(home, 'testbin');
    await mkdir(bin);
    await mkdir(primary, { recursive: true });
    for (const f of ['package.json', '.chezmoiroot', '.chezmoiversion'])
      await cp(join(root, f), join(primary, f));
    await cp(join(root, 'dotfiles'), join(primary, 'dotfiles'), {
      recursive: true,
    });
    await mkdir(join(primary, 'apps/cli/bin'), { recursive: true });
    await mkdir(join(primary, 'apps/cli/dist'), { recursive: true });
    await mkdir(join(primary, 'scripts'));
    await cp(
      join(root, 'apps/cli/bin/chc.mjs'),
      join(primary, 'apps/cli/bin/chc.mjs'),
    );
    await cp(
      join(root, 'apps/cli/dist/index.js'),
      join(primary, 'apps/cli/dist/index.js'),
    );
    await cp(
      join(root, 'scripts/install-chc.sh'),
      join(primary, 'scripts/install-chc.sh'),
    );
    const actualGit = execFileSync('which', ['git'], {
      encoding: 'utf8',
    }).trim();
    const isolated = {
      ...env(home),
      GIT_CONFIG_GLOBAL: join(home, 'gitconfig'),
      GIT_CONFIG_NOSYSTEM: '1',
      MISE_SKIP_RESHIM: '1',
      npm_config_offline: 'true',
      npm_config_audit: 'false',
      npm_config_fund: 'false',
      npm_config_update_notifier: 'false',
    };
    async function git(args: string[]) {
      return exec(actualGit, ['-C', primary, ...args], { env: isolated });
    }
    await git(['init', '-b', 'main']);
    await git(['add', '.']);
    await git([
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      'commit',
      '-m',
      'fixture',
    ]);
    await exec(actualGit, ['clone', '--bare', primary, remote], {
      env: isolated,
    });
    await git([
      'remote',
      'add',
      'origin',
      'git@github.com:mickmetalholic/CthuTool.git',
    ]);
    await git(['worktree', 'add', '-b', 'fixture-switch', alternate]);
    const head = (await git(['rev-parse', 'HEAD'])).stdout.trim();
    await exec(
      actualGit,
      ['-C', remote, 'update-ref', 'refs/heads/fixture-switch', head],
      { env: isolated },
    );
    async function executable(name: string, text: string) {
      const path = join(bin, name);
      await writeFile(path, `#!/bin/bash\n${text}\n`);
      await chmod(path, 0o755);
    }
    await executable(
      'git',
      `command="$1"; shift; args=(); for arg in "$@"; do if { [ "$command" = fetch ] || [ "$command" = ls-remote ]; } && { [ "$arg" = git@github.com:mickmetalholic/CthuTool.git ] || [ "$arg" = origin ]; }; then args+=("$FIXTURE_REMOTE"); else args+=("$arg"); fi; done; exec "$FIXTURE_GIT" "$command" "\${args[@]}"`,
    );
    await executable(
      'ssh',
      "printf 'Hi fixture! You have successfully authenticated.\\n' >&2; exit 1",
    );
    await executable('mise', 'exit 0');
    const preload = join(home, 'notion-fixture.mjs');
    await writeFile(
      preload,
      "globalThis.fetch=async(url)=>{if(String(url).startsWith('https://api.notion.com/v1/'))return Response.json({results:[{id:'1'.repeat(32),properties:{Name:{type:'title',title:[{plain_text:'CI'}]},OS:{type:'select',select:{name:'Linux'}},'Dev Tools':{type:'relation',relation:[]}}}],has_more:false});throw new Error('Unexpected network');};",
    );
    const childEnv = {
      ...isolated,
      PATH: `${bin}:${resolve(binary as string, '..')}:${resolve(node, '..')}:${process.env.PATH}`,
      FIXTURE_REMOTE: remote,
      FIXTURE_GIT: actualGit,
      NODE_OPTIONS: `--import=${preload}`,
      NOTION_TOKEN: 'fake-local-bootstrap-token',
    };
    await exec(
      'bash',
      [
        join(root, 'scripts/bootstrap.sh'),
        '--no-interactive',
        '--device',
        '1'.repeat(32),
      ],
      { env: childEnv, timeout: 120000 },
    );
    const launcher = join(home, '.cthutool/bin/chc');
    const run = (args: string[]) =>
      exec(launcher, args, { env: childEnv, cwd: home, timeout: 120000 });
    const status = await run(['source', 'status', '--json']);
    expect(status.stdout).toContain(primary);
    expect(status.stdout).toContain(
      'git@github.com:mickmetalholic/CthuTool.git',
    );
    await run(['source', 'use', alternate, '--json', '--no-interactive']);
    const plan = JSON.parse(
      (await run(['dotfiles', 'diff', '--only', 'config', '--json'])).stdout,
    );
    expect(plan.result.source).toBe(alternate);
    const prefix = join(home, '.cthutool/npm');
    const linked = await realpath(join(prefix, 'lib/node_modules/cthutool'));
    expect(linked).toBe(alternate);
    const checked = await run([
      'source',
      'update',
      '--check',
      '--ref',
      'fixture-switch',
      '--json',
      '--no-interactive',
    ]);
    expect(checked.stdout).toContain(alternate);
    expect(checked.stdout).toContain(
      'git@github.com:mickmetalholic/CthuTool.git',
    );
    expect(await readFile(launcher, 'utf8')).toContain(node);
    expect((await stat(launcher)).uid).toBe(process.getuid?.() ?? 0);
    await expect(
      readFile(join(home, '.cthutool/source/CthuTool/package.json'), 'utf8'),
    ).rejects.toThrow();
  },
);

rendererTest(
  'home application retains bootstrap-selected SSH identity and local host mappings',
  async () => {
    const { home, source, system } = await renderer();
    await mkdir(join(home, '.ssh'), { recursive: true });
    const local =
      'Host github.com\n  IdentityFile ~/.ssh/id_ed25519_cthutool\nHost local-host\n  HostName fixture.invalid\n';
    await writeFile(join(home, '.ssh/config'), local);
    const output = await system.run('chezmoi', [
      '--source',
      source,
      '--destination',
      home,
      '--override-data',
      JSON.stringify({ local: { host } }),
      'cat',
      join(home, '.ssh/config'),
    ]);
    expect(output.code).toBe(0);
    expect(output.stdout.trimEnd()).toBe(local.trimEnd());
  },
);

rendererTest(
  'selective apply verifies targets, leaves unchecked files alone, rejects stale previews and preserves an existing file',
  async () => {
    const { source, system } = await renderer();
    const profile = await templateProfile(system, source, host);
    const rows = await fileChanges(system, source, profile);
    const editor = rows.find((r) => r.name === '.editorconfig');
    const ignore = rows.find((r) => r.name === '.config/git/ignore');
    if (!editor || !ignore) throw new Error('Missing shared configuration');
    await applyTarget(system, source, profile, editor);
    const sourceFile = join(source, 'dotfiles/home/dot_editorconfig');
    const original = await readFile(editor.target, 'utf8');
    await writeFile(sourceFile, `${original}\n# Reviewed change\n`);
    const modified = (await fileChanges(system, source, profile)).find(
      (r) => r.id === editor.id,
    );
    if (!modified) throw new Error('Missing template update');
    expect(modified.status).toBe('modify');
    const backup = await applyTarget(system, source, profile, modified);
    expect(JSON.parse(await readFile(backup as string, 'utf8')).text).toBe(
      original,
    );
    expect(await readFile(editor.target, 'utf8')).toContain('Reviewed change');
    expect(await readFile(editor.target, 'utf8')).toContain('root');
    expect(
      await readFile(ignore.target, 'utf8').catch(() => undefined),
    ).toBeUndefined();
    await mkdir(dirname(ignore.target), { recursive: true });
    await writeFile(ignore.target, 'unreviewed edit');
    await expect(
      applyTarget(system, source, profile, ignore),
    ).rejects.toThrow();
    expect(await readFile(ignore.target, 'utf8')).toBe('unreviewed edit');
    expect(
      (await fileChanges(system, source, profile)).some(
        (r) => r.id === editor.id,
      ),
    ).toBeFalse();
  },
);

rendererTest(
  'resolve local drift only after selecting an explicit direction, and reject stale overwrite',
  async () => {
    const { home, system, source } = await renderer();
    const target = join(home, '.editorconfig');
    const preview = async () => {
      const row = (await fileChanges(system, source, host)).find(
        (r) => r.target === target,
      );
      if (!row) throw new Error('No editorconfig changes');
      return row;
    };
    const initial = await preview();
    await applyTarget(system, source, host, initial);
    const original = await readFile(target, 'utf8');
    await writeFile(target, 'uncommitted local change\n');
    const conflict = await preview();
    expect(conflict.status).toBe('conflict');
    expect(fileChoices(conflict)).toEqual(['merge', 'apply', 'import']);
    await expect(applyTarget(system, source, host, conflict)).rejects.toThrow();
    await writeFile(target, 'changed since review\n');
    await expect(
      applyTarget(system, source, host, conflict, 'apply'),
    ).rejects.toThrow('changed');
    const fresh = await preview();
    const path = await applyTarget(system, source, host, fresh, 'apply');
    expect(JSON.parse(await readFile(path as string, 'utf8')).text).toBe(
      'changed since review\n',
    );
    expect(await readFile(target, 'utf8')).toBe(original);
  },
);
// Exercise an explicitly adopted fragment without shipping global mise settings.
async function rendererWithFragment() {
  const fixture = await renderer();
  const target = join(fixture.home, '.config/mise/conf.d/example.toml');
  const repositoryPath = 'dotfiles/home/dot_config/mise/conf.d/example.toml';
  const path = join(fixture.source, repositoryPath);
  await mkdir(dirname(path), { recursive: true });
  await mkdir(dirname(target), { recursive: true });
  await writeFile(path, '[settings]\nverbose = true\n');
  return { ...fixture, target, repositoryPath, path };
}

rendererTest(
  'manual merge previews a private draft, rejects stale changes and only applies after review',
  async () => {
    const { source, system, target } = await rendererWithFragment();
    const local = '[tools]\r\nnode = "20" # keep\r\n';
    await writeFile(target, local);
    const row = (await fileChanges(system, source, host)).find(
      (f) => f.target === target,
    );
    if (!row) throw new Error('Missing mise preview');
    expect(fileChoices(row).sort()).toEqual(['apply', 'import', 'merge']);
    await expect(
      applyTarget(system, source, host, row, 'merge'),
    ).rejects.toThrow('draft');
    const run = system.run;
    const which = system.which;
    system.which = async (name) =>
      name === 'code' || name === 'code.cmd' ? '/mock-editor' : which(name);
    let right = '';
    const edited = `${local}\r\n[settings]\r\nverbose = true # manual\r\n`;
    let save = false;
    system.run = async (cmd, args, options) => {
      if (cmd !== '/mock-editor' && !options?.env?.CHC_DIFF_EDITOR)
        return run(cmd, args, options);
      expect(args.join(' ')).toContain('--wait --diff');
      const left = options?.env?.CHC_DIFF_LEFT ?? (args.at(-2) as string);
      right = options?.env?.CHC_DIFF_RIGHT ?? (args.at(-1) as string);
      expect(await readFile(left, 'utf8')).toContain('verbose = true');
      expect(await readFile(right, 'utf8')).toBe(row.draft?.content ?? local);
      expect(right).not.toBe(target);
      if (save) await writeFile(right, edited.replaceAll('\r\n', '\n'));
      return { code: 0, stdout: '', stderr: '' };
    };
    expect(await editMerge(system, source, host, row)).toBeUndefined();
    await expect(readFile(right)).rejects.toThrow();
    save = true;
    row.draft = await editMerge(system, source, host, row);
    expect(row.draft?.detail).toContain('+verbose = true # manual');
    expect(row.draft?.detail).not.toContain('-[tools]');
    expect(await readFile(target, 'utf8')).toBe(local);
    await expect(readFile(right)).rejects.toThrow();
    save = false;
    expect(await editMerge(system, source, host, row)).toBe(row.draft);
    await writeFile(target, `${local}# external edit`);
    await expect(
      applyTarget(system, source, host, row, 'merge'),
    ).rejects.toThrow('changed after preview');
    await writeFile(target, local);
    const backup = await applyTarget(system, source, host, row, 'merge');
    expect(JSON.parse(await readFile(backup as string, 'utf8')).text).toBe(
      local,
    );
    expect(await readFile(target, 'utf8')).toBe(edited);
  },
);

rendererTest(
  'saving a plain local change updates only its Git source',
  async () => {
    const { source, home, system } = await renderer();
    await exec('git', ['init', source]);
    const targets = await fileChanges(system, source, host);
    const editor = targets.find((r) => r.name === '.editorconfig');
    if (!editor) throw new Error('Missing editorconfig');
    await applyTarget(system, source, host, editor);
    const local = 'root = true\n# selected local version\n';
    await writeFile(editor.target, local);
    const row = (await fileChanges(system, source, host)).find(
      (r) => r.id === editor.id,
    );
    if (!row) throw new Error('Missing editorconfig drift');
    expect(fileChoices(row)).toContain('import');
    await applyTarget(system, source, host, row, 'import');
    expect(await readFile(join(home, '.editorconfig'), 'utf8')).toBe(local);
    expect(
      await readFile(join(source, 'dotfiles/home/dot_editorconfig'), 'utf8'),
    ).toBe(local);
    expect(
      (await fileChanges(system, source, host)).some((t) => t.id === row.id),
    ).toBe(false);
  },
);

rendererTest(
  'mise supports both directions, backs up the overwritten copy and rejects stale source changes',
  async () => {
    const { home, source, system, target, path, repositoryPath } =
      await rendererWithFragment();
    await exec('git', ['init', source]);
    const original = await readFile(path, 'utf8');
    const preview = async () => {
      const row = (await fileChanges(system, source, host)).find(
        (f) => f.target === target,
      );
      if (!row) throw new Error('Missing mise diff');
      expect(fileChoices(row).sort()).toEqual(['apply', 'import', 'merge']);
      expect(row.repositoryPath).toBe(repositoryPath);
      return row;
    };
    const runtime = join(home, '.config/mise/config.toml');
    const runtimeContent = '[tools]\nnode = "22"\n';
    await writeFile(runtime, runtimeContent);
    const local = '[settings]\nverbose = false\n# {{ literal }}\n';
    await writeFile(target, local);
    const first = await preview();
    const backup = await applyTarget(system, source, host, first, 'apply');
    expect(JSON.parse(await readFile(backup as string, 'utf8')).text).toBe(
      local,
    );
    expect(await readFile(target, 'utf8')).toContain('verbose = true');
    expect(await readFile(target, 'utf8')).not.toContain('[tools]');
    expect(await readFile(path, 'utf8')).toBe(original);
    await writeFile(target, local);
    const incoming = await preview();
    const changed = `# refreshed\n${original}`;
    await writeFile(path, changed);
    await expect(
      applyTarget(system, source, host, incoming, 'import'),
    ).rejects.toThrow('changed after preview');
    expect(await readFile(path, 'utf8')).toBe(changed);
    const saved = await applyTarget(
      system,
      source,
      host,
      await preview(),
      'import',
    );
    expect(JSON.parse(await readFile(saved as string, 'utf8')).text).toBe(
      changed,
    );
    expect(await readFile(target, 'utf8')).toBe(local);
    expect(await readFile(path, 'utf8')).toBe(local);
    expect(await readFile(runtime, 'utf8')).toBe(runtimeContent);
    expect(
      (await fileChanges(system, source, host)).some(
        (f) => f.target === target,
      ),
    ).toBe(false);
  },
);

rendererTest(
  'manual drafts can update the repository alone or both copies and roll back on failure',
  async () => {
    const { home, source, system } = await renderer();
    await exec('git', ['init', source]);
    const target = join(home, '.editorconfig');
    const path = join(source, 'dotfiles/home/dot_editorconfig');
    const local = 'root = false\n';
    await writeFile(target, local);
    const preview = async (
      content: string,
      destination: 'both' | 'repository',
    ) => {
      const row = (await fileChanges(system, source, host, true)).find(
        (r) => r.target === target,
      );
      if (!row) throw new Error('Missing editorconfig');
      expect(row.repositoryDetail).toContain('+root = false');
      row.draft = prepareDraft(
        row,
        local,
        content,
        await readFile(path, 'utf8'),
      );
      row.draft.destination = destination;
      return row;
    };
    const one = 'root = true\n# repository\n';
    await applyTarget(
      system,
      source,
      host,
      await preview(one, 'repository'),
      'merge',
    );
    expect(await readFile(path, 'utf8')).toBe(one);
    expect(await readFile(target, 'utf8')).toBe(local);
    const two = 'root = true\n# both\n';
    const row = await preview(two, 'both');
    const run = system.run;
    system.run = async (cmd, args, opts) =>
      args.includes('cat')
        ? { code: 1, stdout: '', stderr: 'simulated verification failure' }
        : run(cmd, args, opts);
    await expect(
      applyTarget(system, source, host, row, 'merge'),
    ).rejects.toThrow('simulated verification failure');
    expect(await readFile(path, 'utf8')).toBe(one);
    expect(await readFile(target, 'utf8')).toBe(local);
    system.run = run;
    await applyTarget(system, source, host, row, 'merge');
    expect(await readFile(path, 'utf8')).toBe(two);
    expect(await readFile(target, 'utf8')).toBe(two);
  },
);
