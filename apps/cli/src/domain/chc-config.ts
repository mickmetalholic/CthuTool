import { homedir } from 'node:os';
import { installedSource, readBinding } from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import {
  ankiUrlKey,
  ankiUrlSetup,
  chcConfigPath,
  obsidianApiKey,
  obsidianUrlKey,
  readAnkiUrl,
  readConfig,
} from './chc-config-store';
import {
  obsidianLocalSettings,
  readObsidianCredential,
} from './obsidian-mcp.mjs';

export const configHints = {
  'dotfiles.source': 'chc config set dotfiles.source <checkout>',
  'dotfiles.host': 'chc config set dotfiles.host <id>',
  [ankiUrlKey]: ankiUrlSetup,
  [obsidianUrlKey]: `chc config set ${obsidianUrlKey} <url>`,
  [obsidianApiKey]: `chc config set ${obsidianApiKey}`,
} as const;
export type ConfigKey = keyof typeof configHints;
export const configKeys = Object.keys(configHints) as ConfigKey[];
export const configLabels: Record<ConfigKey, string> = {
  'dotfiles.source': 'CthuTool checkout',
  'dotfiles.host': 'Published host',
  [ankiUrlKey]: 'Anki MCP URL',
  [obsidianUrlKey]: 'Local Obsidian MCP URL',
  [obsidianApiKey]: 'Obsidian Local REST API key',
};

type ConfigValue = string | boolean;
type ConfigState = {
  value: ConfigValue | null;
  source: 'Saved' | 'Default' | 'System' | 'Unset' | 'Unavailable';
  location?: string;
  issue?: string;
};
export type ConfigEntry = ConfigState & { key: ConfigKey; configure: string };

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
): Promise<ConfigEntry[]> {
  const home = homedir();
  const providers: Provider[] = [
    {
      keys: ['dotfiles.source', 'dotfiles.host'],
      async read() {
        const binding = await readBinding(createDotfilesSystem(home));
        return {
          'dotfiles.source': binding.source
            ? saved(binding.source, binding.configFile)
            : { value: installedSource(), source: 'Default' },
          'dotfiles.host': saved(binding.host, binding.configFile),
        };
      },
    },
    {
      keys: [ankiUrlKey],
      async read() {
        return {
          [ankiUrlKey]: saved(await readAnkiUrl(home), chcConfigPath(home)),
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
