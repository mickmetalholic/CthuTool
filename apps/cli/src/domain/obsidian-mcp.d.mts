export const defaultObsidianUrl: string;
export type ObsidianLocalSettings = {
  legacyVault?: string;
  url: string;
  configuredUrl: boolean;
};
export function normalizeObsidianUrl(value: unknown): string;
export function obsidianLocalSettings(config: unknown): ObsidianLocalSettings;
export function validateObsidianApiKey(value: unknown): string;
export function readObsidianCredential(
  home: string,
  settings: ObsidianLocalSettings,
  statusOnly: true,
): Promise<true | undefined>;
export function readObsidianCredential(
  home: string,
  settings: ObsidianLocalSettings,
  statusOnly?: false,
): Promise<string | undefined>;
export function storeObsidianCredential(
  home: string,
  settings: Pick<ObsidianLocalSettings, 'url'>,
  key: string,
): Promise<void>;
export function checkObsidianConnection(
  settings: Pick<ObsidianLocalSettings, 'url'>,
  apiKey: string,
  signal?: AbortSignal,
): Promise<void>;
