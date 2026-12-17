import { homedir } from 'node:os';
import {
  obsidianLocalSettings,
  readObsidianCredential,
} from '../../../../ai-toolkit/mcp/obsidian/bridge.mjs';
import { installedSource, readBinding } from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import { createObsidianAgentsDataPaths } from '../infra/obsidian-agents-paths';
import {
  ankiUrlKey,
  ankiUrlSetup,
  chcConfigPath,
  obsidianApiKey,
  obsidianCaKey,
  obsidianUrlKey,
  obsidianVaultKey,
  readAnkiUrl,
  readConfig,
} from './chc-config-store';
import { readObsidianAgentsConfig } from './obsidian-agents-config';

const dotfilesBind = 'chc config dotfiles bind --source <checkout> --host <id>';

export const configHints = {
  'dotfiles.source': dotfilesBind,
  'dotfiles.host': dotfilesBind,
  'obsidian.vaults': 'chc config obsidian setup --vault <path>',
  [obsidianVaultKey]: `chc config set ${obsidianVaultKey} <path>`,
  [ankiUrlKey]: ankiUrlSetup,
  [obsidianUrlKey]: `chc config set ${obsidianUrlKey} <url>`,
  [obsidianCaKey]: `chc config set ${obsidianCaKey} <path>`,
  [obsidianApiKey]: 'chc config obsidian auth local',
} as const;
export type ConfigKey = keyof typeof configHints;
export const configKeys = Object.keys(configHints) as ConfigKey[];

type VaultConfig = { vaultPath: string; sourcePath: string };
type ConfigValue = string | boolean | readonly VaultConfig[];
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

export async function readEffectiveObsidianSettings(home: string) {
  const location = chcConfigPath(home);
  const settings = obsidianLocalSettings(await readConfig(location));
  if (settings.vault)
    return { ...settings, vaultSource: 'Saved' as const, location };
  const paths = createObsidianAgentsDataPaths({ homeRoot: home });
  const state = await readObsidianAgentsConfig(paths);
  const vault =
    state?.vaults.length === 1 ? state.vaults[0]?.vaultPath : undefined;
  return {
    ...settings,
    vault,
    vaultSource: 'Default' as const,
    location: paths.configPath,
  };
}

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
      keys: ['obsidian.vaults'],
      async read() {
        const paths = createObsidianAgentsDataPaths({ homeRoot: home });
        const state = await readObsidianAgentsConfig(paths);
        return {
          'obsidian.vaults': saved(
            state?.vaults.length
              ? state.vaults.map(({ vaultPath, sourcePath }) => ({
                  vaultPath,
                  sourcePath,
                }))
              : undefined,
            paths.configPath,
          ),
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
      keys: [obsidianVaultKey],
      async read() {
        const settings = await readEffectiveObsidianSettings(home);
        return {
          [obsidianVaultKey]: {
            ...saved(settings.vault, settings.location),
            source: settings.vault ? settings.vaultSource : 'Unset',
          },
        };
      },
    },
    {
      keys: [obsidianUrlKey, obsidianCaKey, obsidianApiKey],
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
          [obsidianCaKey]: saved(settings.caFile, location),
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
