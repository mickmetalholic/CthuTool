export const defaultObsidianRemoteUrl: string;
export type ObsidianRemoteSettings = {
  url: string;
  remote: true;
  configuredUrl: boolean;
};
export function normalizeObsidianRemoteUrl(value: unknown): string;
export function obsidianRemoteSettings(config: unknown): ObsidianRemoteSettings;
export function validateObsidianApiKey(value: unknown): string;
export function readObsidianCredential(
  home: string,
  settings: { url: string },
  statusOnly: true,
): Promise<true | undefined>;
export function readObsidianCredential(
  home: string,
  settings: { url: string },
  statusOnly?: false,
): Promise<string | undefined>;
export function storeObsidianCredential(
  home: string,
  settings: { url: string; remote?: boolean },
  key: string,
): Promise<void>;
export function checkObsidianConnection(
  settings: { url: string; remote?: boolean },
  apiKey: string,
  signal?: AbortSignal,
): Promise<void>;
