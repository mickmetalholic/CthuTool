import { homedir } from 'node:os';
import { installedSource, readBinding } from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import { readCompletionProfile } from '../infra/shell-completion-profile';
import { readBearerCredential } from './bearer-mcp.mjs';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  ankiUrlSetup,
  chcConfigPath,
  defaultAnkiLocalUrl,
  defaultAnkiRemoteUrl,
  obsidianApiKey,
  obsidianRemoteApiKey,
  obsidianRemoteUrlKey,
  obsidianUrlKey,
  obsidianVaultKey,
  readAnkiLocalUrl,
  readAnkiUrl,
  readConfig,
  readObsidianVault,
} from './chc-config-store';
import {
  type CliSourceInventory,
  createCliSourceManagerDeps,
  discoverCliSources,
} from './cli-source-manager';
import { notionTokenEnv } from './dotfiles/auth';
import {
  localSetting,
  logseqLocation,
  logseqServers,
  logseqSettings,
} from './logseq-mcp';
import {
  obsidianLocalSettings,
  obsidianRemoteSettings,
  readObsidianCredential,
} from './obsidian-mcp.mjs';
import {
  type CliInstallationStatus,
  getCliInstallationStatus,
  redactSelfUpdateText,
} from './self-update-manager';

export const cliSourceKey = 'chc.source';
export const notionTokenKey = 'notion.token';
export const completionShells = {
  'completion.powershell': 'powershell',
  'completion.zsh': 'zsh',
} as const;
export function completionKeyForPlatform(
  platform = process.platform,
): keyof typeof completionShells {
  return platform === 'win32' ? 'completion.powershell' : 'completion.zsh';
}
export const completionKeys = [completionKeyForPlatform()];

const [reading, techLearning] = logseqServers;
export const configHints = {
  [cliSourceKey]: `chc config set ${cliSourceKey} <selector>`,
  'completion.powershell': 'chc config set completion.powershell <true|false>',
  'completion.zsh': 'chc config set completion.zsh <true|false>',
  'dotfiles.source': 'chc config set dotfiles.source <checkout>',
  'dotfiles.host': 'chc config set dotfiles.host <id>',
  [notionTokenKey]: `Set ${notionTokenEnv} in your environment`,
  [ankiLocalUrlKey]: `chc config set ${ankiLocalUrlKey} <url>`,
  [ankiUrlKey]: ankiUrlSetup,
  [reading.localKey]: `chc config set ${reading.localKey} <path|remote>`,
  [reading.urlKey]: `chc config set ${reading.urlKey} <url>`,
  [reading.apiKey]: `chc config set ${reading.apiKey}`,
  [techLearning.localKey]: `chc config set ${techLearning.localKey} <path|remote>`,
  [techLearning.urlKey]: `chc config set ${techLearning.urlKey} <url>`,
  [techLearning.apiKey]: `chc config set ${techLearning.apiKey}`,
  [obsidianUrlKey]: `chc config set ${obsidianUrlKey} <url>`,
  [obsidianApiKey]: `chc config set ${obsidianApiKey}`,
  [obsidianRemoteUrlKey]: `chc config set ${obsidianRemoteUrlKey} <url>`,
  [obsidianRemoteApiKey]: `chc config set ${obsidianRemoteApiKey}`,
  [obsidianVaultKey]: `chc config set ${obsidianVaultKey} <path>`,
} as const;
export type ConfigKey = keyof typeof configHints;
const configCategories: { label: string; keys: readonly ConfigKey[] }[] = [
  { label: 'CHC', keys: [cliSourceKey] },
  { label: 'Shell completion', keys: completionKeys },
  {
    label: 'Dotfiles',
    keys: ['dotfiles.source', 'dotfiles.host'],
  },
  { label: 'Notion', keys: [notionTokenKey] },
  { label: 'Anki', keys: [ankiLocalUrlKey, ankiUrlKey] },
  {
    label: 'Logseq',
    keys: logseqServers.flatMap((server) => [
      server.localKey,
      server.urlKey,
      server.apiKey,
    ]),
  },
  {
    label: 'Obsidian',
    keys: [
      obsidianVaultKey,
      obsidianUrlKey,
      obsidianApiKey,
      obsidianRemoteUrlKey,
      obsidianRemoteApiKey,
    ],
  },
];
export const configKeys = configCategories.flatMap((category) => category.keys);
export const settableConfigKeys = configKeys.filter(
  (key) => key !== notionTokenKey,
);
export const configLabels: Record<ConfigKey, string> = {
  [reading.localKey]: `${reading.label} local graph`,
  [reading.urlKey]: `${reading.label} MCP URL`,
  [reading.apiKey]: `${reading.label} API key`,
  [techLearning.localKey]: `${techLearning.label} local graph`,
  [techLearning.urlKey]: `${techLearning.label} MCP URL`,
  [techLearning.apiKey]: `${techLearning.label} API key`,
  [cliSourceKey]: 'CHC source',
  'completion.powershell': 'PowerShell completion',
  'completion.zsh': 'zsh completion',
  'dotfiles.source': 'CthuTool checkout',
  'dotfiles.host': 'Published host',
  [notionTokenKey]: 'Notion API token',
  [ankiLocalUrlKey]: 'Local Anki URL',
  [ankiUrlKey]: 'Remote Anki MCP URL',
  [obsidianUrlKey]: 'Local Obsidian MCP URL',
  [obsidianApiKey]: 'Obsidian Local REST API key',
  [obsidianRemoteUrlKey]: 'Remote Obsidian MCP URL',
  [obsidianRemoteApiKey]: 'Remote Obsidian API key',
  [obsidianVaultKey]: 'Obsidian Vault directory',
};

type ConfigValue = string | boolean;
type ConfigState = {
  value: ConfigValue | null;
  source:
    | 'Saved'
    | 'Default'
    | 'System'
    | 'Environment'
    | 'Unset'
    | 'Unavailable';
  location?: string;
  issue?: string;
  readOnly?: true;
  sourceInventory?: CliSourceInventory;
  installationStatus?: CliInstallationStatus;
};
export type ConfigEntry = ConfigState & { key: ConfigKey; configure: string };

export function groupConfigEntries(entries: readonly ConfigEntry[]) {
  return configCategories.map(({ label, keys }) => ({
    label,
    entries: entries.filter((entry) => keys.includes(entry.key)),
  }));
}

export const obsidianCredentialKeys = new Set<ConfigKey>([
  obsidianApiKey,
  obsidianRemoteApiKey,
]);

export function hasObsidianCredential(entries: Iterable<ConfigEntry>) {
  for (const entry of entries)
    if (obsidianCredentialKeys.has(entry.key) && entry.source === 'Saved')
      return true;
  return false;
}

const unavailable = (issue: string): ConfigState => ({
  source: 'Unavailable',
  value: null,
  issue,
});

function saved(value: ConfigValue | undefined, location?: string): ConfigState {
  return {
    source: value === undefined ? 'Unset' : 'Saved',
    value: value ?? null,
    location,
  };
}

type Provider = {
  keys: readonly ConfigKey[];
  read: () =>
    | Partial<Record<ConfigKey, ConfigState>>
    | Promise<Partial<Record<ConfigKey, ConfigState>>>;
};

export async function readChcConfig(
  keys: readonly ConfigKey[],
  selectedSource?: string,
): Promise<ConfigEntry[]> {
  const home = homedir();
  const providers: Provider[] = [
    {
      keys: [cliSourceKey],
      async read() {
        const inventory = await discoverCliSources(
          selectedSource
            ? createCliSourceManagerDeps({ runtimeRoot: () => selectedSource })
            : undefined,
        );
        const status = await getCliInstallationStatus({
          installDir: inventory.active.path,
        }).catch(() => undefined);
        const installationStatus = status && {
          ...status,
          repo: redactSelfUpdateText(status.repo),
        };
        return {
          [cliSourceKey]: {
            value: inventory.active.id,
            source: 'System',
            location: inventory.active.path,
            sourceInventory: inventory,
            installationStatus,
          },
        };
      },
    },
    ...completionKeys.map<Provider>((key) => ({
      keys: [key],
      async read() {
        const profile = await readCompletionProfile(completionShells[key]);
        return {
          [key]: {
            value: profile.enabled,
            source: 'System',
            location: profile.path,
          },
        };
      },
    })),
    {
      keys: ['dotfiles.source', 'dotfiles.host'],
      async read() {
        const binding = await readBinding(createDotfilesSystem(home));
        return {
          'dotfiles.source': binding.source
            ? saved(binding.source, binding.configFile)
            : { value: selectedSource ?? installedSource(), source: 'Default' },
          'dotfiles.host': saved(binding.host, binding.configFile),
        };
      },
    },
    {
      keys: [notionTokenKey],
      read() {
        const configured = Boolean(process.env[notionTokenEnv]?.trim());
        return {
          [notionTokenKey]: {
            value: configured ? 'Configured' : null,
            source: configured ? 'Environment' : 'Unset',
            location: notionTokenEnv,
            readOnly: true,
          },
        };
      },
    },
    {
      keys: [ankiLocalUrlKey],
      async read() {
        const url = await readAnkiLocalUrl(home);
        return {
          [ankiLocalUrlKey]: url
            ? saved(url, chcConfigPath(home))
            : { source: 'Default', value: defaultAnkiLocalUrl },
        };
      },
    },
    {
      keys: [ankiUrlKey],
      async read() {
        const url = await readAnkiUrl(home);
        return {
          [ankiUrlKey]: url
            ? saved(url, chcConfigPath(home))
            : { source: 'Default', value: defaultAnkiRemoteUrl },
        };
      },
    },
    {
      keys: [obsidianVaultKey],
      async read() {
        return {
          [obsidianVaultKey]: saved(
            await readObsidianVault(home),
            chcConfigPath(home),
          ),
        };
      },
    },
    ...logseqServers.map(
      (server): Provider => ({
        keys: [server.localKey],
        async read() {
          const location = chcConfigPath(home);
          const path = localSetting(server, await readConfig(location));
          return {
            [server.localKey]: path
              ? saved(path, location)
              : {
                  source: 'Default',
                  value: (await logseqLocation(server, undefined, home))
                    .setting,
                },
          };
        },
      }),
    ),
    ...logseqServers.map(
      (server): Provider => ({
        keys: [server.urlKey, server.apiKey],
        async read() {
          const location = chcConfigPath(home);
          const settings = logseqSettings(server, await readConfig(location));
          const credential = keys.includes(server.apiKey)
            ? await readBearerCredential(home, settings, true)
                .then((present) => saved(present ? 'Configured' : undefined))
                .catch(() =>
                  unavailable('Could not access the system credential store'),
                )
            : saved(undefined);
          return {
            [server.urlKey]: settings.configuredUrl
              ? saved(settings.url, location)
              : { source: 'Default', value: settings.url },
            [server.apiKey]: credential,
          };
        },
      }),
    ),
    {
      keys: [obsidianRemoteUrlKey, obsidianRemoteApiKey],
      async read() {
        const location = chcConfigPath(home);
        const settings = obsidianRemoteSettings(await readConfig(location));
        const credential = keys.includes(obsidianRemoteApiKey)
          ? await readObsidianCredential(home, settings, true)
              .then((configured) =>
                saved(configured ? 'Configured' : undefined),
              )
              .catch(() =>
                unavailable('Could not access the system credential store'),
              )
          : saved(undefined);
        return {
          [obsidianRemoteUrlKey]: settings.configuredUrl
            ? saved(settings.url, location)
            : { source: 'Default', value: settings.url },
          [obsidianRemoteApiKey]: credential,
        };
      },
    },
    {
      keys: [obsidianUrlKey, obsidianApiKey],
      async read() {
        const location = chcConfigPath(home);
        const settings = obsidianLocalSettings(await readConfig(location));
        const credential = keys.includes(obsidianApiKey)
          ? await readObsidianCredential(home, settings, true)
              .then((configured) =>
                saved(configured ? 'Configured' : undefined),
              )
              .catch(() =>
                unavailable('Could not access the system credential store'),
              )
          : saved(undefined);
        return {
          [obsidianUrlKey]: settings.configuredUrl
            ? saved(settings.url, location)
            : { source: 'Default', value: settings.url },
          [obsidianApiKey]: credential,
        };
      },
    },
  ];
  const chunks = await Promise.all(
    providers.map(async (provider) => {
      const selected = provider.keys.filter((key) => keys.includes(key));
      if (!selected.length) return [];
      try {
        const states = await provider.read();
        return selected.map<ConfigEntry>((key) => ({
          key,
          configure: configHints[key],
          ...(states[key] ?? saved(undefined)),
        }));
      } catch {
        return selected.map<ConfigEntry>((key) => ({
          key,
          configure: configHints[key],
          ...unavailable('Could not read this setting'),
        }));
      }
    }),
  );
  return chunks.flat();
}
