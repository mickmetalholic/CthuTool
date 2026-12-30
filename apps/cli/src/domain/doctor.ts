import { join } from 'node:path';
import {
  NotionApi,
  NotionError,
  redactSecrets,
} from '../infra/dotfiles/notion-http';
import { installedSource } from '../infra/dotfiles/source';
import {
  createDotfilesSystem,
  type DotfilesSystem,
} from '../infra/dotfiles/system';
import {
  type ConfigEntry,
  type ConfigKey,
  cliSourceKey,
  configHints,
  configKeys,
  configLabels,
  groupConfigEntries,
  notionTokenKey,
  readChcConfig,
} from './chc-config';
import {
  ankiLocalUrlKey,
  chcConfigPath,
  obsidianVaultKey,
  readConfig,
} from './chc-config-store';
import {
  readToolkitRelease,
  toolkitTargetLabels,
  toolkitTargets,
} from './cthuagent';
import { probeGateway, probeLocalAnki } from './doctor-mcp';
import { diagnoseToolkit } from './doctor-toolkit';
import {
  localAnkiTools,
  probeLocalGraph,
  probePanel,
  type ReadCheck,
  toolDetail,
} from './doctor-tools';
import { requireNotionToken } from './dotfiles/auth';

import { templateProfile } from './dotfiles/configuration';
import { deviceCatalog } from './dotfiles/live';
import { inventory } from './dotfiles/software';
import { type LogseqServer, logseqLocation, logseqServers } from './logseq-mcp';
import {
  createSelfUpdateDeps,
  getCliRuntimeRoot,
  planSelfUpdate,
  redactSelfUpdateText,
} from './self-update-manager';

export type DoctorStatus = 'ok' | 'update' | 'warning' | 'error' | 'skipped';
export type DoctorGroup =
  | 'CHC'
  | 'Configuration'
  | 'Connections'
  | 'CthuAgent'
  | 'Dotfiles';

type ConfigMetadata = { category?: string; key?: ConfigKey };

export type DoctorCheck = ConfigMetadata & {
  id: string;
  group: DoctorGroup;
  name: string;
  status: DoctorStatus;
  message: string;
  detail?: string;
  tools?: string[];
  verified?: string;
  action?: string;
};

export const doctorGroups: DoctorGroup[] = [
  'CHC',
  'Configuration',
  'Connections',
  'CthuAgent',
  'Dotfiles',
];

export function summarizeDoctor(checks: readonly DoctorCheck[]) {
  const summary = { ok: 0, update: 0, warning: 0, error: 0, skipped: 0 };
  for (const check of checks) summary[check.status]++;
  return summary;
}

function finding(
  group: DoctorGroup,
  id: string,
  name: string,
  status: DoctorStatus,
  message: string,
  action?: string,
  detail?: string,
): DoctorCheck {
  return {
    group,
    id,
    name,
    status,
    message,
    ...(action ? { action } : {}),
    ...(detail ? { detail } : {}),
  };
}

function configFinding(entry: ConfigEntry) {
  const { key, configure } = entry;
  const group = 'Configuration';
  const name = configLabels[key];
  if (entry.source === 'Unavailable')
    return finding(
      group,
      key,
      name,
      'error',
      'Could not read setting',
      configure,
      key === notionTokenKey ? 'Credential state unavailable.' : entry.issue,
    );
  if (entry.source === 'Unset')
    return finding(
      group,
      key,
      name,
      key === obsidianVaultKey ? 'skipped' : 'warning',
      'Not configured',
      configure,
    );
  if (typeof entry.value === 'boolean')
    return finding(
      group,
      key,
      name,
      entry.value ? 'ok' : 'skipped',
      entry.value ? 'Enabled' : 'Disabled in shell profile',
      entry.value ? undefined : configure,
      'Checked the managed shell profile block. Restart the shell to load changes.',
    );
  const message =
    entry.source === 'Default'
      ? 'Default'
      : key === 'dotfiles.device'
        ? String(entry.value)
        : 'Configured';
  return finding(
    group,
    key,
    name,
    'ok',
    message,
    undefined,
    `Source: ${entry.source} · Configuration only.`,
  );
}

export function doctorConfiguration(entries: readonly ConfigEntry[]) {
  const checks: DoctorCheck[] = [];
  for (const { label: category, entries: settings } of groupConfigEntries(
    entries,
  )) {
    for (const entry of settings) {
      const check = configFinding(entry);
      checks.push({ ...check, category, key: entry.key });
    }
  }
  return checks;
}

function skippedConnection(
  id: string,
  name: string,
  offline: boolean,
  message = 'Configuration unavailable',
) {
  return offline
    ? finding(
        'Connections',
        id,
        name,
        'skipped',
        'Offline mode',
        undefined,
        'Run chc doctor without --offline to check this service.',
      )
    : finding(
        'Connections',
        id,
        name,
        'warning',
        message,
        'Open chc config to check the connection settings.',
      );
}

function diagnosticSystem(system: DotfilesSystem): DotfilesSystem {
  return {
    ...system,
    run: (command, args, options) =>
      system.run(command, args, {
        ...options,
        timeoutMs: 10_000,
        env: {
          ...(options?.env ?? system.environment ?? process.env),
          GIT_TERMINAL_PROMPT: '0',
          GCM_INTERACTIVE: 'never',
        },
      }),
  };
}

async function diagnoseUpdate(system: DotfilesSystem, offline: boolean) {
  if (offline)
    return finding('CHC', 'chc.update', 'Update', 'skipped', 'Offline mode');
  try {
    const deps = createSelfUpdateDeps();
    const plan = await planSelfUpdate(
      {},
      {
        ...deps,
        run: async (command, args, options) => ({
          command,
          args,
          cwd: options?.cwd,
          ...(await system.run(command, [...args], { cwd: options?.cwd })),
        }),
      },
    );
    if (plan.status === 'blocked')
      return finding(
        'CHC',
        'chc.update',
        'Update',
        'warning',
        plan.block?.message ?? 'Update blocked',
        plan.block?.hint ?? 'chc update --check',
      );
    if (plan.status === 'update_available')
      return finding(
        'CHC',
        'chc.update',
        'Update',
        'update',
        plan.before && plan.target
          ? `${plan.before.shortCommit} → ${plan.target.shortCommit}`
          : 'Update available',
        'chc update',
      );
    if (plan.status === 'install_required')
      return finding(
        'CHC',
        'chc.update',
        'Update',
        'warning',
        'Installation required',
        'chc update',
      );
    return finding(
      'CHC',
      'chc.update',
      'Update',
      'ok',
      'Up to date',
      undefined,
      'Checked the active source against its configured update target.',
    );
  } catch {
    return finding(
      'CHC',
      'chc.update',
      'Update',
      'warning',
      'Could not check remote update',
      'chc update --check',
    );
  }
}

// A working fallback keeps the integration usable. Never promote a failed endpoint.
function readFinding(
  id: string,
  name: string,
  check: ReadCheck,
  action: string,
  prefix = 'MCP',
) {
  const count = `${check.tools.length} ${check.tools.length === 1 ? 'tool' : 'tools'}`;
  const summary =
    check.issue ?? `${prefix} · ${check.verified} succeeded · ${count}`;
  return {
    ...finding(
      'Connections',
      id,
      name,
      check.issue ? 'warning' : 'ok',
      summary,
      check.issue ? action : undefined,
      toolDetail(check),
    ),
    tools: check.tools,
    ...(check.verified ? { verified: check.verified } : {}),
  };
}

async function diagnoseGateway(
  url: string,
  enabled: string[],
  offline: boolean,
  system: DotfilesSystem,
) {
  const id = 'cthu',
    name = 'Cthu MCP Gateway';
  if (offline) return skippedConnection(id, name, true);
  const result = await probeGateway(url, system.fetch, enabled);
  if (typeof result === 'object')
    return readFinding(id, name, result, 'Check the Portal tool policy.');
  if (result === 'oauth_required')
    return finding(
      'Connections',
      id,
      name,
      'warning',
      'OAuth required · endpoint reachable',
      'Authorize cthu in your AI tool.',
      'Tool inventory has not been verified.',
    );
  return finding(
    'Connections',
    id,
    name,
    'error',
    result === 'incompatible'
      ? 'Gateway tool inventory mismatch'
      : 'Gateway connection failed',
    'Check DNS, access and the Portal tool policy.',
  );
}
async function diagnoseAnki(
  root: string,
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
) {
  const local = entries.get(ankiLocalUrlKey);
  const localUrl = typeof local?.value === 'string' ? local.value : undefined;
  const localTask =
    !offline && localUrl
      ? probeLocalAnki(localUrl, system.fetch)
      : Promise.resolve(undefined);
  const bridgeTask =
    !offline && localUrl
      ? localAnkiTools(root, system).catch(() => undefined)
      : Promise.resolve(undefined);
  const [localResult, bridge] = await Promise.all([localTask, bridgeTask]);
  function makeLocal(localResult: Awaited<typeof localTask>): DoctorCheck {
    const id = 'anki.local';
    const label = 'Local Anki';
    if (localResult === undefined) return skippedConnection(id, label, offline);
    if (!bridge)
      return finding(
        'Connections',
        id,
        label,
        'warning',
        'Local MCP bridge unavailable',
        'Check the CthuAgent anki-local stdio server.',
      );
    if (localResult === 'connected')
      return readFinding(
        id,
        label,
        {
          tools: bridge,
          verified: 'decks.list',
          evidence:
            'AnkiConnect v1 · collection.get → decks.list (active session). No sync or card changes.',
        },
        'Check Anki Desktop.',
        'AnkiConnect',
      );
    if (localResult === 'offline')
      return {
        ...finding(
          'Connections',
          id,
          label,
          'warning',
          'Anki Desktop offline',
          'Start Anki Desktop.',
          `Local bridge loaded · ${bridge.join(', ')}\nAnkiConnect could not read the collection.`,
        ),
        tools: bridge,
      };
    return {
      ...finding(
        'Connections',
        id,
        label,
        'warning',
        localResult === 'unsupported'
          ? 'AnkiConnect v1 unavailable'
          : 'Active collection or deck list unavailable',
        'Check the AnkiConnect add-on and chc config get mcp.anki.local.url.',
        `Local bridge loaded · ${bridge.join(', ')}`,
      ),
      tools: bridge,
    };
  }
  return [makeLocal(localResult)];
}
function diagnoseVault(entries: Map<ConfigKey, ConfigEntry>) {
  const entry = entries.get(obsidianVaultKey);
  return finding(
    'Connections',
    'obsidian',
    'Obsidian Local',
    entry?.source === 'Unavailable'
      ? 'warning'
      : entry?.value
        ? 'ok'
        : 'skipped',
    entry?.issue ??
      (entry?.value
        ? 'Local Markdown Vault readable'
        : 'No local Vault selected'),
    entry?.value ? undefined : configHints[obsidianVaultKey],
  );
}
function localGraphEndpoint(server: LogseqServer) {
  return {
    id: `logseq.${server.profile}.local`,
    name: `${server.label} · Local`,
  };
}

async function diagnoseLocalLogseq(server: LogseqServer, home: string) {
  const { id, name } = localGraphEndpoint(server);
  let root: string | undefined;
  try {
    const config = await readConfig(chcConfigPath(home));
    const location = await logseqLocation(server, config, home);
    root = location.root;
    if (location.setting === 'remote')
      return finding(
        'Connections',
        id,
        name,
        'skipped',
        'Local graph explicitly disabled',
        undefined,
        `${server.localKey} = remote`,
      );
    if (!root)
      return finding(
        'Connections',
        id,
        name,
        'warning',
        'No local graph found',
        configHints[server.localKey],
      );
    return readFinding(
      id,
      name,
      await probeLocalGraph(server, root),
      configHints[server.localKey],
      'Selected · Local Markdown',
    );
  } catch {
    return finding(
      'Connections',
      id,
      name,
      'warning',
      'Local graph unavailable · use cthu',
      configHints[server.localKey],
    );
  }
}

async function diagnosePanel(
  root: string,
  id: string,
  name: string,
  system: DotfilesSystem,
) {
  try {
    return readFinding(
      id,
      name,
      await probePanel(root, id, system),
      'Check the bundled MCP server and UI resource.',
      'Local stdio',
    );
  } catch {
    return finding(
      'Connections',
      id,
      name,
      'warning',
      'Bundled MCP cannot load its UI',
      'chc agent status --details',
      'Check stdio initialization, tools/list and resources/read.',
    );
  }
}

export async function diagnoseNotion(
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
) {
  if (offline) return skippedConnection('notion', 'Notion API', true);
  if (entries.get(notionTokenKey)?.source !== 'Environment')
    return finding(
      'Connections',
      'notion',
      'Notion API',
      'warning',
      'NOTION_TOKEN not available',
      configHints[notionTokenKey],
    );
  try {
    const signal = AbortSignal.timeout(12_000);
    const api = new NotionApi(requireNotionToken(system), (input, options) =>
      system.fetch(input, {
        ...options,
        signal: options?.signal
          ? AbortSignal.any([signal, options.signal])
          : signal,
      }),
    );
    const identity = await api.identity();
    if (!identity?.id) throw new Error('Missing Notion identity');
    return {
      ...finding('Connections', 'notion', 'Notion API', 'ok', 'Connected'),
      verified: 'GET users/me',
    };
  } catch (error) {
    const message =
      error instanceof NotionError
        ? error.code === 'notion_auth_required'
          ? 'Token rejected'
          : error.code === 'notion_permission'
            ? 'API access denied'
            : 'Notion request failed'
        : 'Could not verify Notion access';
    return finding(
      'Connections',
      'notion',
      'Notion API',
      'warning',
      message,
      'chc config get notion.token',
    );
  }
}

async function diagnoseDotfiles(
  offline: boolean,
  system: DotfilesSystem,
  onCheck?: (check: DoctorCheck) => void,
) {
  const checks: DoctorCheck[] = [];
  const add = (check: DoctorCheck) => {
    checks.push(check);
    onCheck?.(check);
  };
  try {
    const profile = await templateProfile(system, installedSource());
    add(
      finding('Dotfiles', 'dotfiles.profile', 'Git templates', 'ok', profile),
    );
  } catch {
    add(
      finding(
        'Dotfiles',
        'dotfiles.profile',
        'Git templates',
        'warning',
        'Template profile unavailable',
        'chc dotfiles diff --only config',
      ),
    );
  }
  try {
    const prerequisites = await Promise.all(
      ['git', 'chezmoi', 'mise'].map(async (command) => ({
        command,
        available: !!(await system.which(command)),
      })),
    );
    const missing = (
      await Promise.all(
        prerequisites.map(async ({ command, available }) => {
          if (!available) return command;
          try {
            const probe = await system.run(command, ['--version']);
            return probe.code === 0 && probe.stdout.trim()
              ? undefined
              : command;
          } catch {
            return command;
          }
        }),
      )
    ).filter(Boolean);
    add(
      finding(
        'Dotfiles',
        'dotfiles.prerequisites',
        'Prerequisites',
        missing.length ? 'warning' : 'ok',
        missing.length
          ? `Missing or failed: ${missing.join(', ')}`
          : 'git · chezmoi · mise',
        missing.length
          ? 'Install prerequisites before applying: git, chezmoi, mise.'
          : undefined,
        'Executed --version for each discovered prerequisite. A successful exit and version output are required.',
      ),
    );
    const identity = await system
      .run('git', ['var', 'GIT_AUTHOR_IDENT'])
      .then((result) => result.code === 0 && !!result.stdout.trim())
      .catch(() => false);
    add(
      finding(
        'Dotfiles',
        'dotfiles.git-identity',
        'Git identity',
        identity ? 'ok' : 'warning',
        identity
          ? 'Git author identity verified'
          : 'Git author identity unavailable',
        identity ? undefined : 'Configure git user.name and user.email.',
        'Verified with git var GIT_AUTHOR_IDENT. Name and email are hidden.',
      ),
    );
  } catch {
    add(
      finding(
        'Dotfiles',
        'dotfiles.prerequisites',
        'Prerequisites',
        'warning',
        'Prerequisite check failed',
        'chc dotfiles diff --only config',
      ),
    );
  }
  if (offline) {
    add(
      finding(
        'Dotfiles',
        'dotfiles.software',
        'Dev Tools',
        'skipped',
        'Offline mode',
      ),
    );
  } else {
    try {
      const { device, tools } = await deviceCatalog(system, installedSource());
      const rows = await inventory(
        system,
        tools.filter((t) => t.selected),
      );
      const pending = rows.filter((row) => row.status !== 'ready');
      add(
        finding(
          'Dotfiles',
          'dotfiles.software',
          'Dev Tools',
          pending.length ? 'warning' : 'ok',
          device.name +
            ' · ' +
            (rows.length - pending.length) +
            '/' +
            rows.length +
            ' ready',
          pending.length ? 'chc dotfiles diff --only tools' : undefined,
          pending.map((row) => `${row.name} · ${row.status}`).join('\n'),
        ),
      );
    } catch (error) {
      add(
        finding(
          'Dotfiles',
          'dotfiles.software',
          'Dev Tools',
          'warning',
          error instanceof Error
            ? redactSecrets(error.message)
            : 'Dev Tools unavailable',
          'chc config set dotfiles.device',
        ),
      );
    }
  }
  return checks;
}

export type DoctorPending = ConfigMetadata & {
  id: string;
  group: DoctorGroup;
  name: string;
  status: 'pending';
  message: string;
};
export type DoctorProgress = { items: (DoctorCheck | DoctorPending)[] };

export async function runDoctor(
  {
    offline = false,
    onProgress,
  }: {
    offline?: boolean;
    onProgress?: (progress: DoctorProgress) => void;
  } = {},
  machine = createDotfilesSystem(),
) {
  const items = new Map<string, DoctorCheck | DoctorPending>();
  const itemKey = (group: DoctorGroup, id: string) => `${group}:${id}`;
  const pending = (group: DoctorGroup, id: string, name: string) =>
    items.set(itemKey(group, id), {
      group,
      id,
      name,
      status: 'pending',
      message: 'Checking…',
    });
  const notify = () => onProgress?.({ items: [...items.values()] });
  const toolkitRoot = join(getCliRuntimeRoot(), 'cthuagent');
  const toolkitRelease = await readToolkitRelease(toolkitRoot).catch(
    () => undefined,
  );
  const portal = toolkitRelease?.mcp.find((s) => s.name === 'cthu' && s.url);
  const panelNames = new Set(
    toolkitRelease?.mcp
      .filter((server) => server.entry && server.tool)
      .map((server) => server.name),
  );
  for (const hook of toolkitRelease?.hooks ?? [])
    for (const companion of Object.values(hook.targets))
      if (companion && companion !== 'markdown') panelNames.add(companion);
  const panelsToCheck = [...panelNames].map((id) => ({
    id,
    name: id
      .split('-')
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' '),
  }));

  pending('CHC', 'chc.installation', 'Installation');
  pending('CHC', 'chc.runtime', 'Node.js');
  pending('CHC', 'chc.update', 'Update');
  const system = diagnosticSystem(machine);
  const settings = await readChcConfig(configKeys);
  const entries = new Map<ConfigKey, ConfigEntry>(
    settings.map((entry) => [entry.key, entry]),
  );
  for (const [id, name] of [
    ['anki.local', 'Local Anki'],
    ['cthu', 'Cthu MCP Gateway'],
    ['obsidian', 'Obsidian Local'],
    ...logseqServers.map((server) => {
      const { id, name } = localGraphEndpoint(server);
      return [id, name];
    }),
    ['notion', 'Notion API'],
  ])
    pending('Connections', id, name);
  for (const { id, name } of panelsToCheck) pending('Connections', id, name);
  pending('CthuAgent', 'toolkit.release', 'Source release');
  for (const target of toolkitTargets) {
    if (target === 'claude-3p') {
      pending('CthuAgent', `toolkit.${target}.work`, 'Claude Desktop (Work)');
      pending('CthuAgent', `toolkit.${target}.code`, 'Claude Desktop (Code)');
    } else
      pending('CthuAgent', `toolkit.${target}`, toolkitTargetLabels[target]);
  }
  for (const [id, name] of [
    ['dotfiles.profile', 'Git templates'],
    ['dotfiles.prerequisites', 'Prerequisites'],
    ['dotfiles.git-identity', 'Git identity'],
    ['dotfiles.software', 'Dev Tools'],
  ])
    pending('Dotfiles', id, name);
  const sensitive = [
    entries.get(ankiLocalUrlKey)?.value,
    entries.get(obsidianVaultKey)?.value,
    ...logseqServers.flatMap((server) => [
      entries.get(server.localKey)?.value === 'remote'
        ? undefined
        : entries.get(server.localKey)?.value,
    ]),
    process.env.NOTION_TOKEN,
  ].filter((value): value is string => typeof value === 'string' && !!value);
  const redact = (value: string) =>
    sensitive.reduce(
      (text, secret) => text.replaceAll(secret, '[configured value]'),
      redactSecrets(redactSelfUpdateText(value)),
    );
  const clean = ({
    message,
    detail,
    action,
    tools,
    ...check
  }: DoctorCheck): DoctorCheck => ({
    ...(tools ? { tools: tools.map(redact) } : {}),
    ...check,
    message: redact(message),
    ...(detail ? { detail: redact(detail) } : {}),
    ...(action ? { action: redact(action) } : {}),
  });
  const publish = (checks: DoctorCheck[]) => {
    for (const check of checks)
      items.set(itemKey(check.group, check.id), clean(check));
    notify();
  };
  const track = async <T extends DoctorCheck | DoctorCheck[]>(
    task: Promise<T>,
  ): Promise<T> => {
    const result = await task;
    publish(Array.isArray(result) ? result : [result]);
    return result;
  };

  const configuration = doctorConfiguration(settings);
  publish(configuration);
  const installed = entries.get(cliSourceKey)?.installationStatus;
  const bundleReadable =
    installed?.bundlePresent &&
    (await system
      .run(process.execPath, ['--check', installed.bundlePath])
      .then((result) => result.code === 0)
      .catch(() => false));
  const installation = !installed
    ? finding(
        'CHC',
        'chc.installation',
        'Installation',
        'error',
        'Active installation could not be read',
        'chc config get chc.source',
      )
    : finding(
        'CHC',
        'chc.installation',
        'Installation',
        bundleReadable ? 'ok' : 'error',
        `${installed.version} · ${installed.sourceKind}${installed.bundlePresent ? (bundleReadable ? '' : ' · Bundle syntax invalid') : ' · Bundle missing'}`,
        bundleReadable ? undefined : 'chc update',
        `Node --check: ${bundleReadable ? 'passed' : 'failed'} · ${installed.installDir}${installed.commit ? ` · ${installed.commit.slice(0, 12)}` : ''}${installed.dirty ? ' · Dirty checkout' : ''}`,
      );
  publish([
    installation,
    finding('CHC', 'chc.runtime', 'Node.js', 'ok', process.version),
  ]);

  const [update, anki, vaultChecks, logseq, panels, notion, toolkit, dotfiles] =
    await Promise.all([
      track(diagnoseUpdate(system, offline)),
      track(diagnoseAnki(toolkitRoot, entries, offline, system)),
      track(
        Promise.all([
          diagnoseVault(entries),
          portal?.url
            ? diagnoseGateway(portal.url, portal.enabledTools, offline, system)
            : finding(
                'Connections',
                'cthu',
                'Cthu MCP Gateway',
                'error',
                'Gateway declaration unavailable',
              ),
        ]),
      ),
      Promise.all(
        logseqServers.map((server) =>
          track(
            diagnoseLocalLogseq(server, system.home).then((check) => [
              check.status === 'error'
                ? {
                    ...check,
                    status: 'warning' as const,
                    message: 'Local graph unavailable · use cthu',
                  }
                : check,
            ]),
          ),
        ),
      ),
      Promise.all(
        panelsToCheck.map(({ id, name }) =>
          track(diagnosePanel(toolkitRoot, id, name, system)),
        ),
      ),
      track(diagnoseNotion(entries, offline, system)),
      track(
        (async () => {
          try {
            const release = toolkitRelease;
            if (!release) throw new Error('Release unavailable');
            const source = finding(
              'CthuAgent',
              'toolkit.release',
              'Source release',
              'ok',
              release.version,
              undefined,
              `${release.skills.length} skills · ${release.mcp.length} MCP definitions · ${release.hooks.length} hooks\nMCP: ${release.mcp.map((server) => server.name).join(', ')}\nSkills: ${release.skills.map((skill) => skill.name).join(', ')}`,
            );
            publish([source]);
            return [
              source,
              ...(await diagnoseToolkit(release, system, undefined, (check) =>
                publish([check]),
              )),
            ];
          } catch {
            for (const [key, item] of items)
              if (item.group === 'CthuAgent' && item.status === 'pending')
                items.delete(key);
            return [
              finding(
                'CthuAgent',
                'toolkit.release',
                'Source release',
                'error',
                'Release could not be read',
                'chc agent status --details',
              ),
            ];
          }
        })(),
      ),
      track(diagnoseDotfiles(offline, system, (check) => publish([check]))),
    ]);

  const checks = [
    installation,
    finding('CHC', 'chc.runtime', 'Node.js', 'ok', process.version),
    update,
    ...configuration,
    ...anki,
    ...vaultChecks,
    ...logseq.flat(),
    ...panels,
    notion,
    ...toolkit,
    ...dotfiles,
  ];
  return checks.map(clean);
}
