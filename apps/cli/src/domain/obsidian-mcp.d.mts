export const defaultObsidianUrl: string;
export const defaultObsidianRemoteUrl: string;
export type ObsidianLocalSettings = {
  legacyVault?: string;
  url: string;
  configuredUrl: boolean;
};
export type ObsidianRemoteSettings = {
  url: string;
  remote: true;
  configuredUrl: boolean;
};
export function normalizeObsidianUrl(value: unknown): string;
export function normalizeObsidianRemoteUrl(value: unknown): string;
export function obsidianLocalSettings(config: unknown): ObsidianLocalSettings;
export function obsidianRemoteSettings(config: unknown): ObsidianRemoteSettings;
export function validateObsidianApiKey(value: unknown): string;
export function readObsidianCredential(
  home: string,
  settings: { url: string; legacyVault?: unknown },
  statusOnly: true,
): Promise<true | undefined>;
export function readObsidianCredential(
  home: string,
  settings: { url: string; legacyVault?: unknown },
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
