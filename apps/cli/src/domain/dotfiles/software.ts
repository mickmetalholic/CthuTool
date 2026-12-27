import type { DotfilesSystem } from '../../infra/dotfiles/system';
import type { Tool } from './live';

export type Invocation = { command: string; args: string[] };
export type SoftwareChange = {
  kind: 'tools';
  id: string;
  name: string;
  status:
    | 'ready'
    | 'missing'
    | 'manual'
    | 'extra'
    | 'upgrade'
    | 'version'
    | 'blocked';
  checks: string[];
  aliases: string[];
  method: string;
  pkg: string;
  detail: string;
  depends: string[];
  action?: Invocation;
};
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._+-]*$/;
const spec =
  /^(?:node|go|python|bun|uv|pnpm|rust|npm:(?:@[a-z0-9-]+\/)?[a-z0-9_-][a-z0-9._-]*)(?:@[0-9]+(?:\.[0-9]+){0,2}(?:-[a-z0-9.-]+)?)?$/i;
const names = (s: string) => s.toLowerCase().replaceAll(/[^a-z0-9]/g, '');
function checks(tool: Tool) {
  const first = tool.checks[0]?.split(/\s+/)[0];
  return [
    ...new Set(
      [first, ...tool.aliases, ...(first ? [] : [tool.name])].filter(
        (v): v is string => !!v && identifier.test(v),
      ),
    ),
  ];
}
// Remote text is data, never a script, command line or list of arguments.
export function packageCommand(
  tool: Tool,
  upgrade = false,
): Invocation | undefined {
  const { method, pkg } = tool;
  if (!identifier.test(pkg) && !(method === 'mise' && spec.test(pkg))) return;
  if (method === 'winget' && pkg.includes('.'))
    return {
      command: 'winget',
      args: [
        upgrade ? 'upgrade' : 'install',
        '--exact',
        '--id',
        pkg,
        '--source',
        'winget',
        '--disable-interactivity',
      ],
    };
  if (method === 'brew' || method === 'brew-cask')
    return {
      command: 'brew',
      args: [
        upgrade ? 'upgrade' : 'install',
        method === 'brew-cask' ? '--cask' : '--formula',
        '--',
        pkg,
      ],
    };
  if (method === 'apt' && !upgrade)
    return {
      command: 'sudo',
      args: ['-n', 'apt-get', 'install', '-y', '--', pkg],
    };
  if (method === 'mise' && spec.test(pkg))
    return { command: 'mise', args: ['use', '--global', pkg] };
  if (method === 'powershell-gallery' && !upgrade && /^[\w.-]+$/.test(pkg))
    return {
      command: 'pwsh',
      args: [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "$ErrorActionPreference='Stop'; Install-Module -Scope CurrentUser -Repository PSGallery -Force -Name '" +
          pkg +
          "'",
      ],
    };
}
async function query(system: DotfilesSystem, cmd: string, args: string[]) {
  try {
    const r = await system.run(cmd, args, {
      cwd: system.home,
      timeoutMs: 25000,
    });
    if (r.code === 0) return r.stdout;
  } catch {}
}
function json<T>(raw: string | undefined): T | undefined {
  if (!raw) return;
  try {
    return JSON.parse(raw);
  } catch {
    return;
  }
}
export async function inventory(
  system: DotfilesSystem,
  tools: Tool[],
  upgrade = false,
) {
  const windows = system.os === 'windows';
  const [apps, versions, outdated, brewOutdated, modules] = await Promise.all([
    windows
      ? query(system, 'powershell.exe', [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          String.raw`Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object DisplayName | ForEach-Object { $_.DisplayName };Get-AppxPackage | ForEach-Object { $_.Name };Get-ItemProperty 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts','HKLM:\Software\Microsoft\Windows NT\CurrentVersion\Fonts' -ErrorAction SilentlyContinue | ForEach-Object { $_.PSObject.Properties.Name } | Where-Object { $_ -like 'FiraCode Nerd Font *' } | ForEach-Object { 'FiraCode Nerd Font' }`,
        ])
      : undefined,
    tools.some((t) => t.method === 'mise')
      ? query(system, 'mise', ['ls', '--current', '--json'])
      : undefined,
    upgrade && windows
      ? query(system, 'winget', [
          'list',
          '--upgrade-available',
          '--source',
          'winget',
          '--disable-interactivity',
        ])
      : undefined,
    upgrade &&
    !windows &&
    tools.some((t) => t.selected && t.method.startsWith('brew'))
      ? query(system, 'brew', ['outdated', '--quiet'])
      : undefined,
    tools.some((t) => t.method === 'powershell-gallery')
      ? query(system, 'pwsh', [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          'Get-Module -ListAvailable | Select-Object -ExpandProperty Name -Unique',
        ])
      : undefined,
  ]);
  const packages = new Set(apps?.split(/\r?\n/).map(names));
  const moduleNames = new Set(
    modules?.split(/\r?\n/).map((v) => v.trim().toLowerCase()),
  );
  const active =
    json<Record<string, { version: string; installed?: boolean }[]>>(versions);
  const updates = new Set(
    (outdated ?? brewOutdated)
      ?.split(/\r?\n/)
      .flatMap((line) => line.trim().split(/\s+/)),
  );
  const found = new Map<string, Promise<string | undefined>>();
  function locate(name: string) {
    let promise = found.get(name);
    if (!promise) {
      promise = system.which(name);
      found.set(name, promise);
    }
    return promise;
  }
  const claimed = new Set(tools.filter((t) => t.selected).flatMap(checks));
  const changes: SoftwareChange[] = [];
  for (const t of tools) {
    const probes = checks(t);
    if (!t.selected && (!t.method || probes.some((exe) => claimed.has(exe))))
      continue;
    let present = '';
    if (t.method === 'powershell-gallery') {
      if (moduleNames.has(t.pkg.toLowerCase())) present = 'PowerShell module';
    } else
      for (const exe of probes)
        if (await locate(exe)) {
          present = exe;
          break;
        }
    if (
      !present &&
      windows &&
      ((t.method === 'winget' &&
        ([t.name, t.pkg].some((k) => k && packages.has(names(k))) ||
          (t.pkg === 'Microsoft.VisualStudio.BuildTools' &&
            /^Visual Studio Build Tools \d{4}\s*$/im.test(apps ?? '')) ||
          (t.pkg === 'CondaForge.Miniforge3' &&
            /^Miniforge3 \d+\./im.test(apps ?? '')))) ||
        (t.name === 'firacode-nerd-font' && packages.has('firacodenerdfont')))
    )
      present = 'Windows inventory';
    if (
      !present &&
      t.method === 'brew-cask' &&
      identifier.test(t.pkg) &&
      (await locate('brew')) &&
      (
        await query(system, 'brew', ['list', '--cask', '--versions', t.pkg])
      )?.trim()
    )
      present = 'Homebrew';
    const version =
      t.method === 'mise'
        ? t.pkg.match(/@(\d+(?:\.\d+){0,2}(?:-[a-z0-9.-]+)?)$/i)?.[1]
        : undefined;
    const key = version ? t.pkg.slice(0, -version.length - 1) : t.pkg;
    const installed =
      t.method === 'mise'
        ? active?.[key]?.find((v) => v.installed !== false)?.version
        : undefined;
    if (installed) present = `mise ${installed}`;
    if (!t.selected && !present) continue;
    const depends = [
      ...(t.method === 'mise' ? ['mise'] : []),
      ...(t.method === 'bundled' ? [t.pkg] : []),
      ...(t.runtime ? [t.runtime] : []),
    ];
    const row: SoftwareChange = {
      kind: 'tools',
      id: t.id,
      name: t.name,
      checks: t.checks,
      aliases: t.aliases,
      status: 'ready',
      method: t.method,
      pkg: t.pkg,
      depends,
      detail: present,
    };
    const update = !!(
      upgrade &&
      ['winget', 'brew', 'brew-cask'].includes(t.method) &&
      identifier.test(t.pkg) &&
      updates.has(t.pkg)
    );
    if (!t.selected) row.status = 'extra';
    else if (present) {
      if (version && !installed) {
        row.status = 'manual';
        row.detail += ` · Expected ${t.pkg} · verify the active mise runtime.`;
      } else if (
        installed &&
        version &&
        installed !== version &&
        !installed.startsWith(`${version}.`)
      ) {
        row.status = 'version';
        row.detail += ` → ${version}`;
        row.action = packageCommand(t, true);
      } else if (
        upgrade &&
        ((t.method === 'winget' && outdated === undefined) ||
          (t.method.startsWith('brew') && brewOutdated === undefined))
      ) {
        row.status = 'manual';
        row.detail += ' · Upgrade check unavailable.';
      } else if (update) {
        row.status = 'upgrade';
        row.action = packageCommand(t, true);
      }
    } else if (t.method === 'bundled') {
      row.status = 'manual';
      row.detail = `Check ${t.pkg} first. Do not install a duplicate.`;
    } else if (
      !t.method ||
      (t.method === 'powershell-gallery' && modules === undefined) ||
      (!probes.length && !t.pkg) ||
      (!t.checks.length && windows && !apps)
    ) {
      row.status = 'manual';
      row.detail = 'Check platform support and application registration.';
    } else {
      row.action = packageCommand(t);
      row.status = row.action ? 'missing' : 'manual';
      row.detail = probes.length
        ? `Missing: ${probes.join(' / ')}`
        : 'No matching application record';
    }
    changes.push(row);
  }
  const available = new Set(
    changes.filter((c) => c.status === 'ready').map((c) => c.name),
  );
  if (tools.some((t) => t.method === 'mise') && (await locate('mise')))
    available.add('mise');
  for (const row of changes) {
    if (row.status === 'extra' || !row.action) continue;
    const missing = row.depends.filter(
      (dep) =>
        !available.has(dep) &&
        !changes.some((other) => other.name === dep && other.action),
    );
    if (missing.length) {
      row.status = 'blocked';
      row.detail += ` · Check dependencies: ${missing.join(', ')}`;
      row.action = undefined;
    }
  }
  return orderChanges(changes);
}
function orderChanges(rows: SoftwareChange[]) {
  const map = new Map(rows.map((r) => [r.name, r]));
  const sorted: SoftwareChange[] = [];
  const visiting = new Set<string>();
  function visit(row: SoftwareChange) {
    if (visiting.has(row.name))
      throw new Error(`Circular tool dependency: ${row.name}`);
    if (!map.has(row.name)) return;
    visiting.add(row.name);
    for (const dep of row.depends) {
      const item = map.get(dep);
      if (item) visit(item);
    }
    visiting.delete(row.name);
    map.delete(row.name);
    sorted.push(row);
  }
  for (const row of rows) visit(row);
  return sorted;
}
