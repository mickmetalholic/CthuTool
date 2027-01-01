import { homedir } from 'node:os';
import { readCompletionProfile } from '../infra/shell-completion-profile';
import {
  ankiLocalUrlKey,
  chcConfigPath,
  defaultAnkiLocalUrl,
  obsidianVaultKey,
  readAnkiLocalUrl,
  readConfig,
  readDevice,
  readObsidianVault,
  readSubtitleUrl,
  subtitleDefaults,
  subtitleUrlKeys,
} from './chc-config-store';
import {
  type CliSourceInventory,
  createCliSourceManagerDeps,
  discoverCliSources,
} from './cli-source-manager';
import { notionTokenEnv } from './dotfiles/auth';
import { localSetting, logseqLocation, logseqServers } from './logseq-mcp';
import { locateVault } from './obsidian-vault';
import {
  type CliInstallationStatus,
  getCliInstallationStatus,
  redactSelfUpdateText,
} from './self-update-manager';

export const cliSourceKey = 'chc.source';
export const anysubTokenKey = 'anysub.token';
export const anysubTokenEnv = 'ANYSUB_TOKEN';
export const notionTokenKey = 'notion.token';
export const environmentSettings = [
  [notionTokenKey, notionTokenEnv],
  [anysubTokenKey, anysubTokenEnv],
] as const;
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
  [anysubTokenKey]: `Set ${anysubTokenEnv} in your environment`,
  'anysub.url': 'chc config set anysub.url <origin>',
  [notionTokenKey]: `Set ${notionTokenEnv} in your environment`,
  [ankiLocalUrlKey]: `chc config set ${ankiLocalUrlKey} <url>`,
  [reading.localKey]: `chc config set ${reading.localKey} <path|remote>`,
  [techLearning.localKey]: `chc config set ${techLearning.localKey} <path|remote>`,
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
  { label: 'Anysub', keys: [anysubTokenKey, 'anysub.url'] },
  { label: 'Anki', keys: [ankiLocalUrlKey] },
  {
    label: 'Logseq',
    keys: logseqServers.map((server) => server.localKey),
  },
  {
    label: 'Obsidian',
    keys: [obsidianVaultKey],
  },
];
export const configKeys = configCategories.flatMap((category) => category.keys);
// Keep legacy mcp.* keys, but allow filtering by application as well.
function applicationKey(key: ConfigKey) {
  return key.replace(/^mcp\./, '');
}
export const configFilters = [
  ...new Set(
    configKeys.flatMap((key) => [
      key.split('.')[0],
      applicationKey(key).split('.')[0],
    ]),
  ),
];
export function filterConfigKeys(filter: string) {
  const prefix = `${filter}.`;
  return configKeys.filter(
    (key) => key.startsWith(prefix) || applicationKey(key).startsWith(prefix),
  );
}

export const settableConfigKeys: readonly ConfigKey[] = configKeys.filter(
  (key) => !environmentSettings.some(([setting]) => setting === key),
);
export const configLabels: Record<ConfigKey, string> = {
  [reading.localKey]: `${reading.label} local graph`,
  [techLearning.localKey]: `${techLearning.label} local graph`,
  [cliSourceKey]: 'CHC source',
  'completion.powershell': 'PowerShell completion',
  'completion.zsh': 'zsh completion',
  'dotfiles.device': 'Notion device',
  [notionTokenKey]: 'Notion API token',
  [anysubTokenKey]: 'Anysub API token',
  'anysub.url': 'Anysub URL',
  [ankiLocalUrlKey]: 'Local Anki URL',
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
    ...environmentSettings.map<Provider>(([key, env]) => ({
      keys: [key],
      read() {
        const configured = Boolean(process.env[env]?.trim());
        return {
          [key]: {
            value: configured ? 'Configured' : null,
            source: configured ? 'Environment' : 'Unset',
            location: env,
            readOnly: true,
          },
        };
      },
    })),
    ...subtitleUrlKeys.map<Provider>((key) => ({
      keys: [key],
      async read() {
        const url = await readSubtitleUrl(home, key);
        return {
          [key]: url
            ? saved(url, chcConfigPath(home))
            : { source: 'Default', value: subtitleDefaults[key] },
        };
      },
    })),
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
