export const defaultObsidianUrl: string;
export type ObsidianLocalSettings = {
  vault?: string;
  url: string;
  configuredUrl: boolean;
  caFile?: string;
};
export function normalizeObsidianUrl(value: unknown): string;
export function obsidianLocalSettings(config: unknown): ObsidianLocalSettings;
export function validateObsidianApiKey(value: unknown): string;
export function readObsidianCredential(home: string, settings: ObsidianLocalSettings, statusOnly: true): Promise<true | undefined>;
export function storeObsidianCredential(home: string, settings: ObsidianLocalSettings & { vault: string }, key: string): Promise<void>;
export function checkObsidianConnection(settings: ObsidianLocalSettings, apiKey: string): Promise<void>;
