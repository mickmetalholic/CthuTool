import { join } from 'node:path';
import { NotionError, redactSecrets } from '../infra/dotfiles/notion-http';
import { loadSnapshot, resolveSource } from '../infra/dotfiles/source';
import {
  createDotfilesSystem,
  type DotfilesSystem,
} from '../infra/dotfiles/system';
import {
  readToolkitRelease,
  toolkitTargetLabels,
  toolkitTargets,
} from './ai-toolkit';
import { readBearerCredential } from './bearer-mcp.mjs';
import {
  type ConfigEntry,
  type ConfigKey,
  cliSourceKey,
  completionKeys,
  configHints,
  configKeys,
  configLabels,
  hasObsidianCredential,
  notionTokenKey,
  obsidianCredentialKeys,
  readChcConfig,
} from './chc-config';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  chcConfigPath,
  obsidianApiKey,
  obsidianRemoteApiKey,
  obsidianRemoteUrlKey,
  obsidianUrlKey,
  readConfig,
} from './chc-config-store';
import { probeLocalAnki, probeRemoteAnki } from './doctor-mcp';
import { diagnoseToolkit } from './doctor-toolkit';
import { requireNotionToken, verifyNotionAccess } from './dotfiles/auth';
import { diagnose } from './dotfiles/environment';
import {
  assertCompatibleHost,
  type PlanEntry,
  resolvePlan,
} from './dotfiles/model';
import {
  checkLogseqConnection,
  type LogseqServer,
  localGraph,
  logseqServers,
  logseqSettings,
} from './logseq-mcp';
import {
  checkObsidianConnection,
  obsidianLocalSettings,
  obsidianRemoteSettings,
  readObsidianCredential,
} from './obsidian-mcp.mjs';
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
  | 'AI Toolkit'
  | 'Dotfiles'
  | 'Shell';

export type DoctorCheck = {
  id: string;
  group: DoctorGroup;
  name: string;
  status: DoctorStatus;
  message: string;
  detail?: string;
  action?: string;
};

export const doctorGroups: DoctorGroup[] = [
  'CHC',
  'Configuration',
  'Connections',
  'AI Toolkit',
  'Dotfiles',
  'Shell',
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

function configFinding(
  key: ConfigKey,
  entries: Map<ConfigKey, ConfigEntry>,
  group: DoctorGroup = 'Configuration',
) {
  const entry = entries.get(key);
  const name = configLabels[key];
  if (!entry || entry.source === 'Unavailable')
    return finding(
      group,
      key,
      name,
      'error',
      'Could not read setting',
      configHints[key],
      entry?.issue,
    );
  if (
    entry.source === 'Unset' &&
    logseqServers.some((server) => server.apiKey === key)
  )
    return finding(
      group,
      key,
      name,
      'skipped',
      'Optional MCP not configured',
      configHints[key],
    );
  if (entry.source === 'Unset')
    return finding(
      group,
      key,
      name,
      obsidianCredentialKeys.has(key) ? 'skipped' : 'warning',
      'Not configured',
      obsidianCredentialKeys.has(key) ? undefined : configHints[key],
    );
  if (typeof entry.value === 'boolean')
    return finding(
      group,
      key,
      name,
      'ok',
      entry.value ? 'Enabled' : 'Disabled',
    );
  const message =
    entry.source === 'Default'
      ? 'Default value'
      : key === 'dotfiles.host'
        ? String(entry.value)
        : 'Configured';
  return finding(group, key, name, 'ok', message);
}

function skippedConnection(
  id: string,
  name: string,
  offline: boolean,
  message = 'Configuration unavailable',
) {
  return finding(
    'Connections',
    id,
    name,
    'skipped',
    offline ? 'Offline mode' : message,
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
    return finding('CHC', 'chc.update', 'Update', 'ok', 'Up to date');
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

async function diagnoseAnki(
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
  onCheck?: (check: DoctorCheck) => void,
) {
  const local = entries.get(ankiLocalUrlKey);
  const remote = entries.get(ankiUrlKey);
  const localUrl = typeof local?.value === 'string' ? local.value : undefined;
  const remoteUrl =
    typeof remote?.value === 'string' ? remote.value : undefined;
  const localTask =
    !offline && localUrl
      ? probeLocalAnki(localUrl, system.fetch)
      : Promise.resolve(undefined);
  const remoteTask =
    !offline && remoteUrl
      ? probeRemoteAnki(remoteUrl, system.fetch)
      : Promise.resolve(undefined);
  let remoteConnected = false;
  const makeLocal = (localResult: Awaited<typeof localTask>) =>
    localResult === undefined
      ? skippedConnection('anki.local', 'Local Anki', offline)
      : localResult === 'connected'
        ? finding(
            'Connections',
            'anki.local',
            'Local Anki',
            'ok',
            'AnkiConnect v1 available',
          )
        : localResult === 'offline'
          ? finding(
              'Connections',
              'anki.local',
              'Local Anki',
              remoteConnected ? 'skipped' : 'warning',
              'Anki Desktop offline',
              remoteConnected ? undefined : 'Start Anki Desktop.',
            )
          : finding(
              'Connections',
              'anki.local',
              'Local Anki',
              'warning',
              localResult === 'unsupported'
                ? 'AnkiConnect v1 unavailable'
                : 'Local connection failed',
              'Check the AnkiConnect add-on and chc config get mcp.anki.local.url.',
            );
  const makeRemote = (remoteResult: Awaited<typeof remoteTask>) =>
    remoteResult === undefined
      ? skippedConnection('anki.remote', 'Remote Anki', offline)
      : remoteResult === 'connected'
        ? finding(
            'Connections',
            'anki.remote',
            'Remote Anki',
            'ok',
            'MCP connected · sync tools available',
          )
        : remoteResult === 'oauth_required'
          ? finding(
              'Connections',
              'anki.remote',
              'Remote Anki',
              'warning',
              'OAuth authorization required',
              'Authorize the Anki MCP in your AI tool.',
              'Server is reachable; host OAuth credentials are not verified.',
            )
          : finding(
              'Connections',
              'anki.remote',
              'Remote Anki',
              'warning',
              remoteResult === 'auth_required'
                ? 'Authentication required'
                : remoteResult === 'incompatible'
                  ? 'Expected Anki tools unavailable'
                  : 'Remote connection failed',
              'Check the remote MCP and chc config get mcp.anki.remote.url.',
            );
  const [localResult, remoteResult] = await Promise.all([
    localTask.then((result) => {
      onCheck?.(makeLocal(result));
      return result;
    }),
    remoteTask.then((result) => {
      remoteConnected = result === 'connected';
      onCheck?.(makeRemote(result));
      return result;
    }),
  ]);
  const checks = [makeLocal(localResult), makeRemote(remoteResult)];
  onCheck?.(checks[0]);
  if (
    !offline &&
    localResult !== 'connected' &&
    remoteResult !== 'connected' &&
    remoteResult !== 'oauth_required' &&
    remoteResult !== 'auth_required'
  )
    checks.push(
      finding(
        'Connections',
        'anki.availability',
        'Anki availability',
        'error',
        'No working Anki connection',
        'Start local Anki or restore the remote MCP.',
      ),
    );
  return checks;
}

async function diagnoseObsidian(
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
  remote = false,
) {
  const id = remote ? 'obsidian.remote' : 'obsidian';
  const label = remote ? 'Obsidian Remote' : 'Obsidian';
  const apiKey = remote ? obsidianRemoteApiKey : obsidianApiKey;
  if (offline) return skippedConnection(id, label, true);
  if (entries.get(apiKey)?.source !== 'Saved')
    return skippedConnection(id, label, false, 'API key not available');
  try {
    const config = await readConfig(chcConfigPath(system.home));
    const settings = remote
      ? obsidianRemoteSettings(config)
      : obsidianLocalSettings(config);
    const key = await readObsidianCredential(system.home, settings);
    if (!key)
      return skippedConnection(id, label, false, 'API key not available');
    await checkObsidianConnection(settings, key, AbortSignal.timeout(10_000));
    return finding('Connections', id, label, 'ok', 'MCP authenticated');
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes('rejected the API key')
        ? 'API key rejected'
        : 'MCP connection failed';
    return finding(
      'Connections',
      id,
      label,
      'warning',
      message,
      message === 'API key rejected'
        ? configHints[apiKey]
        : remote
          ? 'Check the remote Obsidian MCP URL and service.'
          : 'Open Obsidian and check Local REST API with MCP.',
    );
  }
}

async function diagnoseLogseq(
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
  server: LogseqServer,
) {
  const id = `logseq.${server.profile}`;
  try {
    const root = await localGraph(
      server,
      await readConfig(chcConfigPath(system.home)),
      system.home,
    );
    if (root)
      return finding(
        'Connections',
        id,
        server.label,
        'ok',
        `Local Markdown · ${root}`,
      );
  } catch {
    return finding(
      'Connections',
      id,
      server.label,
      'error',
      'Local graph unavailable or ambiguous',
      configHints[server.localKey],
    );
  }
  if (offline) return skippedConnection(id, server.label, true);
  if (entries.get(server.apiKey)?.source !== 'Saved')
    return skippedConnection(id, server.label, false, 'API key not available');
  try {
    const settings = logseqSettings(
      server,
      await readConfig(chcConfigPath(system.home)),
    );
    const key = await readBearerCredential(system.home, settings);
    if (!key)
      return skippedConnection(
        id,
        server.label,
        false,
        'API key not available',
      );
    const tools = await checkLogseqConnection(
      server,
      settings.url,
      key,
      AbortSignal.timeout(10_000),
    );
    return finding(
      'Connections',
      id,
      server.label,
      'ok',
      `MCP authenticated · ${tools.length} tools`,
    );
  } catch (error) {
    const rejected =
      error instanceof Error && error.message.includes('rejected the API key');
    return finding(
      'Connections',
      id,
      server.label,
      'warning',
      rejected ? 'API key rejected' : 'MCP handshake or tool discovery failed',
      rejected
        ? configHints[server.apiKey]
        : `Check ${server.urlKey} and the Logseq MCP service.`,
    );
  }
}

async function diagnoseNotion(
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
) {
  if (offline) return skippedConnection('notion', 'Notion', true);
  if (entries.get(notionTokenKey)?.source !== 'Environment')
    return skippedConnection(
      'notion',
      'Notion',
      false,
      'NOTION_TOKEN not available',
    );
  try {
    const { source } = await resolveSource(system);
    const signal = AbortSignal.timeout(12_000);
    await verifyNotionAccess(
      {
        ...system,
        fetch: (input, options) =>
          system.fetch(input, {
            ...options,
            signal: options?.signal
              ? AbortSignal.any([signal, options.signal])
              : signal,
          }),
      },
      source,
      requireNotionToken(system),
    );
    return finding(
      'Connections',
      'notion',
      'Notion',
      'ok',
      'Token and data source permissions verified',
    );
  } catch (error) {
    const message =
      error instanceof NotionError
        ? error.code === 'notion_auth_required'
          ? 'Token rejected'
          : error.code === 'notion_permission'
            ? 'Data source access denied'
            : 'Notion request failed'
        : 'Could not verify Notion access';
    return finding(
      'Connections',
      'notion',
      'Notion',
      'warning',
      message,
      'chc dotfiles notion auth',
    );
  }
}

async function diagnoseDotfiles(
  entries: Map<ConfigKey, ConfigEntry>,
  offline: boolean,
  system: DotfilesSystem,
  onCheck?: (check: DoctorCheck) => void,
) {
  const checks = [
    configFinding('dotfiles.source', entries, 'Dotfiles'),
    configFinding('dotfiles.host', entries, 'Dotfiles'),
  ];
  for (const check of checks) onCheck?.(check);
  const add = (check: DoctorCheck) => {
    checks.push(check);
    onCheck?.(check);
  };
  let planEntries: PlanEntry[] = [];
  let snapshotReady = false;
  try {
    const { source, binding } = await resolveSource(system);
    const { catalog } = await loadSnapshot(source);
    if (binding.host) {
      assertCompatibleHost(catalog, binding.host, system);
      planEntries = resolvePlan(catalog, binding.host).entries;
    }
    add(
      finding(
        'Dotfiles',
        'dotfiles.snapshot',
        'Published snapshot',
        'ok',
        'Valid',
      ),
    );
    snapshotReady = true;
  } catch {
    add(
      finding(
        'Dotfiles',
        'dotfiles.snapshot',
        'Published snapshot',
        'warning',
        'Source, snapshot or host is invalid',
        'chc dotfiles env doctor',
      ),
    );
  }
  try {
    const health = await diagnose(offline ? [] : planEntries, system);
    const missing = health.prerequisites
      .filter(({ available }) => !available)
      .map(({ command }) => command);
    add(
      finding(
        'Dotfiles',
        'dotfiles.prerequisites',
        'Prerequisites',
        missing.length ? 'warning' : 'ok',
        missing.length
          ? `Missing ${missing.join(', ')}`
          : 'git · chezmoi · mise',
        missing.length ? 'chc dotfiles init' : undefined,
      ),
    );
    const identity = !!(health.gitIdentity.name && health.gitIdentity.email);
    add(
      finding(
        'Dotfiles',
        'dotfiles.git-identity',
        'Git identity',
        identity ? 'ok' : 'warning',
        identity ? 'Name and email configured' : 'Name or email missing',
        identity ? undefined : 'Configure git user.name and user.email.',
      ),
    );
    if (offline || !snapshotReady || !planEntries.length) {
      add(
        finding(
          'Dotfiles',
          'dotfiles.software',
          'Software health',
          'skipped',
          offline ? 'Offline mode' : 'No bound software plan',
        ),
      );
    } else {
      const failed = health.results.filter(({ checks }) =>
        checks.some(({ status }) => status === 'missing'),
      );
      const manual = health.results.filter(({ checks }) =>
        checks.some(({ status }) => status === 'manual'),
      );
      const status = health.blockingFailures
        ? 'error'
        : failed.length
          ? 'warning'
          : 'ok';
      add(
        finding(
          'Dotfiles',
          'dotfiles.software',
          'Software health',
          status,
          `${health.results.length - failed.length - manual.filter((row) => !failed.includes(row)).length} verified · ${failed.length} missing · ${manual.length} manual`,
          failed.length || manual.length
            ? 'chc dotfiles env doctor'
            : undefined,
          failed.length
            ? `Missing: ${failed.map(({ id }) => id).join(', ')}`
            : undefined,
        ),
      );
    }
  } catch {
    add(
      finding(
        'Dotfiles',
        'dotfiles.software',
        'Software health',
        'warning',
        'Health check failed',
        'chc dotfiles env doctor',
      ),
    );
  }
  return checks;
}

export type DoctorPending = {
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
  pending('CHC', 'chc.installation', 'Installation');
  pending('CHC', 'chc.runtime', 'Node.js');
  pending('CHC', 'chc.update', 'Update');
  const configChecks = [
    ankiLocalUrlKey,
    ankiUrlKey,
    obsidianUrlKey,
    obsidianApiKey,
    obsidianRemoteUrlKey,
    obsidianRemoteApiKey,
    ...logseqServers.flatMap((server) => [
      server.localKey,
      server.urlKey,
      server.apiKey,
    ]),
    notionTokenKey,
  ] as const;
  for (const key of configChecks)
    pending('Configuration', key, configLabels[key]);
  pending('Configuration', 'obsidian.configuration', 'Obsidian MCP');
  for (const [id, name] of [
    ['anki.local', 'Local Anki'],
    ['anki.remote', 'Remote Anki'],
    ['obsidian', 'Obsidian'],
    ['obsidian.remote', 'Obsidian Remote'],
    ...logseqServers.map((server) => [
      `logseq.${server.profile}`,
      server.label,
    ]),
    ['notion', 'Notion'],
  ])
    pending('Connections', id, name);
  pending('AI Toolkit', 'toolkit.release', 'Source release');
  for (const target of toolkitTargets) {
    if (target === 'claude-3p') {
      pending('AI Toolkit', `toolkit.${target}.work`, 'Claude Desktop (Work)');
      pending('AI Toolkit', `toolkit.${target}.code`, 'Claude Desktop (Code)');
    } else
      pending('AI Toolkit', `toolkit.${target}`, toolkitTargetLabels[target]);
  }
  for (const [id, name] of [
    ['dotfiles.source', 'CthuTool checkout'],
    ['dotfiles.host', 'Published host'],
    ['dotfiles.snapshot', 'Published snapshot'],
    ['dotfiles.prerequisites', 'Prerequisites'],
    ['dotfiles.git-identity', 'Git identity'],
    ['dotfiles.software', 'Software health'],
  ])
    pending('Dotfiles', id, name);
  for (const key of completionKeys) pending('Shell', key, configLabels[key]);
  notify();
  let clean = (check: DoctorCheck) => check;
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
  const system = diagnosticSystem(machine);
  const entries = new Map<ConfigKey, ConfigEntry>(
    (await readChcConfig(configKeys)).map((entry) => [entry.key, entry]),
  );
  const sensitive = [
    entries.get(ankiUrlKey)?.value,
    entries.get(ankiLocalUrlKey)?.value,
    entries.get(obsidianUrlKey)?.value,
    entries.get(obsidianRemoteUrlKey)?.value,
    ...logseqServers.map((server) => entries.get(server.urlKey)?.value),
    process.env.NOTION_TOKEN,
  ].filter((value): value is string => typeof value === 'string' && !!value);
  const redact = (value: string) =>
    sensitive.reduce(
      (text, secret) => text.replaceAll(secret, '[configured value]'),
      redactSecrets(redactSelfUpdateText(value)),
    );
  clean = ({ message, detail, action, ...check }) => ({
    ...check,
    message: redact(message),
    ...(detail ? { detail: redact(detail) } : {}),
    ...(action ? { action: redact(action) } : {}),
  });
  const installed = entries.get(cliSourceKey)?.installationStatus;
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
        installed.bundlePresent ? 'ok' : 'error',
        `${installed.version} · ${installed.sourceKind}${installed.bundlePresent ? '' : ' · Bundle missing'}`,
        installed.bundlePresent ? undefined : 'chc update',
        `${installed.installDir}${installed.commit ? ` · ${installed.commit.slice(0, 12)}` : ''}${installed.dirty ? ' · Dirty checkout' : ''}`,
      );
  const obsidianConfigured = hasObsidianCredential(entries.values());
  const configuration = [
    ...configChecks.map((key) => configFinding(key, entries)),
    finding(
      'Configuration',
      'obsidian.configuration',
      'Obsidian MCP',
      obsidianConfigured ? 'ok' : 'warning',
      obsidianConfigured
        ? 'At least one endpoint configured'
        : 'Configure at least one endpoint',
      obsidianConfigured
        ? undefined
        : `${configHints[obsidianApiKey]} or ${configHints[obsidianRemoteApiKey]}`,
    ),
  ];
  const shell = completionKeys.map((key) =>
    configFinding(key, entries, 'Shell'),
  );
  publish([
    installation,
    finding('CHC', 'chc.runtime', 'Node.js', 'ok', process.version),
    ...configuration,
    ...shell,
  ]);
  const [
    update,
    anki,
    obsidian,
    obsidianRemote,
    logseq,
    notion,
    toolkit,
    dotfiles,
  ] = await Promise.all([
    track(diagnoseUpdate(system, offline)),
    track(diagnoseAnki(entries, offline, system, (check) => publish([check]))),
    track(diagnoseObsidian(entries, offline, system)),
    track(diagnoseObsidian(entries, offline, system, true)),
    Promise.all(
      logseqServers.map((server) =>
        track(diagnoseLogseq(entries, offline, system, server)),
      ),
    ),
    track(diagnoseNotion(entries, offline, system)),
    track(
      (async () => {
        try {
          const release = await readToolkitRelease(
            join(getCliRuntimeRoot(), 'ai-toolkit'),
          );
          const source = finding(
            'AI Toolkit',
            'toolkit.release',
            'Source release',
            'ok',
            release.version,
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
            if (item.group === 'AI Toolkit' && item.status === 'pending')
              items.delete(key);
          return [
            finding(
              'AI Toolkit',
              'toolkit.release',
              'Source release',
              'error',
              'Release could not be read',
              'chc ai-toolkit status --details',
            ),
          ];
        }
      })(),
    ),
    track(
      diagnoseDotfiles(entries, offline, system, (check) => publish([check])),
    ),
  ]);
  const checks = [
    installation,
    finding('CHC', 'chc.runtime', 'Node.js', 'ok', process.version),
    update,
    ...configuration,
    ...anki,
    obsidian,
    obsidianRemote,
    ...logseq,
    notion,
    ...toolkit,
    ...dotfiles,
    ...shell,
  ];
  return checks.map(clean);
}
