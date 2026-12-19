import { join } from 'node:path';
import { NotionError, redactSecrets } from '../infra/dotfiles/notion-http';
import { loadSnapshot, resolveSource } from '../infra/dotfiles/source';
import {
  createDotfilesSystem,
  type DotfilesSystem,
} from '../infra/dotfiles/system';
import { readToolkitRelease } from './ai-toolkit';
import {
  type ConfigEntry,
  type ConfigKey,
  cliSourceKey,
  completionKeys,
  configHints,
  configKeys,
  configLabels,
  notionTokenKey,
  readChcConfig,
} from './chc-config';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  chcConfigPath,
  obsidianApiKey,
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
  checkObsidianConnection,
  obsidianLocalSettings,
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
  if (entry.source === 'Unset')
    return finding(
      group,
      key,
      name,
      'warning',
      'Not configured',
      configHints[key],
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
) {
  const local = entries.get(ankiLocalUrlKey);
  const remote = entries.get(ankiUrlKey);
  const localUrl = typeof local?.value === 'string' ? local.value : undefined;
  const remoteUrl =
    typeof remote?.value === 'string' ? remote.value : undefined;
  const [localResult, remoteResult] = await Promise.all([
    !offline && localUrl ? probeLocalAnki(localUrl, system.fetch) : undefined,
    !offline && remoteUrl
      ? probeRemoteAnki(remoteUrl, system.fetch)
      : undefined,
  ]);
  const localCheck =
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
              remoteResult === 'connected' ? 'skipped' : 'warning',
              'Anki Desktop offline',
              remoteResult === 'connected' ? undefined : 'Start Anki Desktop.',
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
  const remoteCheck =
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
  const checks = [localCheck, remoteCheck];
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
) {
  if (offline) return skippedConnection('obsidian', 'Obsidian', true);
  if (entries.get(obsidianApiKey)?.source !== 'Saved')
    return skippedConnection(
      'obsidian',
      'Obsidian',
      false,
      'API key not available',
    );
  try {
    const settings = obsidianLocalSettings(
      await readConfig(chcConfigPath(system.home)),
    );
    const key = await readObsidianCredential(system.home, settings);
    if (!key)
      return skippedConnection(
        'obsidian',
        'Obsidian',
        false,
        'API key not available',
      );
    await checkObsidianConnection(settings, key, AbortSignal.timeout(10_000));
    return finding(
      'Connections',
      'obsidian',
      'Obsidian',
      'ok',
      'MCP authenticated',
    );
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes('rejected the API key')
        ? 'API key rejected'
        : 'MCP connection failed';
    return finding(
      'Connections',
      'obsidian',
      'Obsidian',
      'warning',
      message,
      message === 'API key rejected'
        ? configHints[obsidianApiKey]
        : 'Open Obsidian and check Local REST API with MCP.',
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
) {
  const checks = [
    configFinding('dotfiles.source', entries, 'Dotfiles'),
    configFinding('dotfiles.host', entries, 'Dotfiles'),
  ];
  let planEntries: PlanEntry[] = [];
  let snapshotReady = false;
  try {
    const { source, binding } = await resolveSource(system);
    const { catalog } = await loadSnapshot(source);
    if (binding.host) {
      assertCompatibleHost(catalog, binding.host, system);
      planEntries = resolvePlan(catalog, binding.host).entries;
    }
    checks.push(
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
    checks.push(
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
    checks.push(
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
    checks.push(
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
      checks.push(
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
      checks.push(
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
    checks.push(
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

export async function runDoctor(
  { offline = false }: { offline?: boolean } = {},
  machine = createDotfilesSystem(),
) {
  const system = diagnosticSystem(machine);
  const entries = new Map<ConfigKey, ConfigEntry>(
    (await readChcConfig(configKeys)).map((entry) => [entry.key, entry]),
  );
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
  const [update, anki, obsidian, notion, toolkit, dotfiles] = await Promise.all(
    [
      diagnoseUpdate(system, offline),
      diagnoseAnki(entries, offline, system),
      diagnoseObsidian(entries, offline, system),
      diagnoseNotion(entries, offline, system),
      (async () => {
        try {
          const release = await readToolkitRelease(
            join(getCliRuntimeRoot(), 'ai-toolkit'),
          );
          return [
            finding(
              'AI Toolkit',
              'toolkit.release',
              'Source release',
              'ok',
              release.version,
            ),
            ...(await diagnoseToolkit(release, system)),
          ];
        } catch {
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
      diagnoseDotfiles(entries, offline, system),
    ],
  );
  const checks = [
    installation,
    finding('CHC', 'chc.runtime', 'Node.js', 'ok', process.version),
    update,
    ...(
      [
        ankiLocalUrlKey,
        ankiUrlKey,
        obsidianUrlKey,
        obsidianApiKey,
        notionTokenKey,
      ] as const
    ).map((key) => configFinding(key, entries)),
    ...anki,
    obsidian,
    notion,
    ...toolkit,
    ...dotfiles,
    ...completionKeys.map((key) => configFinding(key, entries, 'Shell')),
  ];
  const sensitive = [
    entries.get(ankiUrlKey)?.value,
    entries.get(ankiLocalUrlKey)?.value,
    entries.get(obsidianUrlKey)?.value,
    process.env.NOTION_TOKEN,
  ].filter((value): value is string => typeof value === 'string' && !!value);
  const redact = (value: string) =>
    sensitive.reduce(
      (text, secret) => text.replaceAll(secret, '[configured value]'),
      redactSecrets(redactSelfUpdateText(value)),
    );
  return checks.map(({ message, detail, action, ...check }) => ({
    ...check,
    message: redact(message),
    ...(detail ? { detail: redact(detail) } : {}),
    ...(action ? { action: redact(action) } : {}),
  }));
}
