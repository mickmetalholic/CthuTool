import { homedir, hostname } from 'node:os';
import { resolveAgentPaths } from '../infra/agent-paths';
import { getAutostartStatus } from '../infra/agent-platform';
import {
  readNativeAgentSettings,
  resolveSelfUseConfigPath,
  validateExactOrigin,
} from '../infra/agent-self-use';
import { installedSource, readBinding } from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import { createObsidianAgentsDataPaths } from '../infra/obsidian-agents-paths';
import {
  ankiUrlKey,
  ankiUrlSetup,
  chcConfigPath,
  readAnkiUrl,
} from './chc-config-store';
import { readObsidianAgentsConfig } from './obsidian-agents-config';

const agentSettings = 'chc config agent settings';
const dotfilesBind = 'chc config dotfiles bind --source <checkout> --host <id>';

export const configHints = {
  'dotfiles.source': dotfilesBind,
  'dotfiles.host': dotfilesBind,
  'obsidian.vaults': 'chc config obsidian setup --vault <path>',
  'agent.deployment-origin': agentSettings,
  'agent.device-name': agentSettings,
  'agent.connection-enabled': agentSettings,
  'agent.browser-executable-path': agentSettings,
  'agent.autostart': 'chc config set agent.autostart <true|false>',
  [ankiUrlKey]: ankiUrlSetup,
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

function readAgentConfig() {
  const paths = resolveAgentPaths();
  const location = resolveSelfUseConfigPath(paths);
  const settings = readNativeAgentSettings(paths);
  const origin = settings?.deploymentOrigin;
  let deployment = saved(origin, location);
  if (origin) {
    try {
      deployment.value = validateExactOrigin(origin);
    } catch {
      deployment = { ...unavailable('Invalid deployment Origin'), location };
    }
  }
  return {
    'agent.deployment-origin': deployment,
    'agent.device-name':
      settings?.deviceName === undefined
        ? { value: hostname(), source: 'Default' as const }
        : saved(settings.deviceName, location),
    'agent.connection-enabled':
      settings?.connectionEnabled === undefined
        ? { value: true, source: 'Default' as const }
        : saved(settings.connectionEnabled, location),
    'agent.browser-executable-path': saved(
      settings?.browserExecutablePath,
      location,
    ),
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
      keys: [
        'agent.deployment-origin',
        'agent.device-name',
        'agent.connection-enabled',
        'agent.browser-executable-path',
      ],
      read: readAgentConfig,
    },
    {
      keys: ['agent.autostart'],
      async read() {
        const result = await getAutostartStatus(resolveAgentPaths());
        return {
          'agent.autostart': result.supported
            ? { value: result.enabled, source: 'System' }
            : unavailable('Unsupported on this platform'),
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
