import { homedir } from 'node:os';
import { readCompletionProfile } from '../infra/shell-completion-profile';
import { readBearerCredential } from './bearer-mcp.mjs';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  ankiUrlSetup,
  chcConfigPath,
  defaultAnkiLocalUrl,
  defaultAnkiRemoteUrl,
  obsidianRemoteApiKey,
  obsidianRemoteUrlKey,
  obsidianVaultKey,
  readAnkiLocalUrl,
  readAnkiUrl,
  readConfig,
  readDevice,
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
  obsidianRemoteSettings,
  readObsidianCredential,
} from './obsidian-mcp.mjs';
import { locateVault } from './obsidian-vault';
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
  'dotfiles.device': 'chc config set dotfiles.device <page-id>',
  [notionTokenKey]: `Set ${notionTokenEnv} in your environment`,
  [ankiLocalUrlKey]: `chc config set ${ankiLocalUrlKey} <url>`,
  [ankiUrlKey]: ankiUrlSetup,
  [reading.localKey]: `chc config set ${reading.localKey} <path|remote>`,
  [reading.urlKey]: `chc config set ${reading.urlKey} <url>`,
  [reading.apiKey]: `chc config set ${reading.apiKey}`,
  [techLearning.localKey]: `chc config set ${techLearning.localKey} <path|remote>`,
  [techLearning.urlKey]: `chc config set ${techLearning.urlKey} <url>`,
  [techLearning.apiKey]: `chc config set ${techLearning.apiKey}`,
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
    keys: ['dotfiles.device'],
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
    keys: [obsidianVaultKey, obsidianRemoteUrlKey, obsidianRemoteApiKey],
  },
];
export const configKeys = configCategories.flatMap((category) => category.keys);
export const settableConfigKeys = configKeys.filter(
  (key) => key !== notionTokenKey,
);
export const configLabels: Record<ConfigKey, string> = {
  [reading.localKey]: `${reading.label} local graph`,
  [reading.urlKey]: `${reading.label} direct URL (legacy)`,
  [reading.apiKey]: `${reading.label} direct key (legacy)`,
  [techLearning.localKey]: `${techLearning.label} local graph`,
  [techLearning.urlKey]: `${techLearning.label} direct URL (legacy)`,
  [techLearning.apiKey]: `${techLearning.label} direct key (legacy)`,
  [cliSourceKey]: 'CHC source',
  'completion.powershell': 'PowerShell completion',
  'completion.zsh': 'zsh completion',
  'dotfiles.device': 'Notion device',
  [notionTokenKey]: 'Notion API token',
  [ankiLocalUrlKey]: 'Local Anki URL',
  [ankiUrlKey]: 'Direct Anki URL (legacy)',
  [obsidianRemoteUrlKey]: 'Direct Obsidian URL (legacy)',
  [obsidianRemoteApiKey]: 'Direct Obsidian key (legacy)',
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
  obsidianRemoteApiKey,
]);

export function hasObsidianAccess(entries: Iterable<ConfigEntry>) {
  for (const entry of entries)
    if (
      (entry.key === obsidianVaultKey &&
        !!entry.value &&
        entry.source !== 'Unavailable') ||
      (obsidianCredentialKeys.has(entry.key) && entry.source === 'Saved')
    )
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
      keys: ['dotfiles.device'],
      async read() {
        return {
          'dotfiles.device': saved(await readDevice(home), chcConfigPath(home)),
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
        const v = await locateVault(home, await readObsidianVault(home));
        return {
          [obsidianVaultKey]: v.root
            ? v.saved
              ? saved(v.root, chcConfigPath(home))
              : { source: 'System', value: v.root }
            : v.reason === 'No local Vault detected'
              ? saved(undefined)
              : unavailable(v.reason ?? 'Vault unavailable'),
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
