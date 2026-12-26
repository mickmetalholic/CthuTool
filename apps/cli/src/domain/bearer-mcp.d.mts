export type BearerCredential = {
  url: string;
  service: string;
  legacyId?: string;
};
export function validateBearerKey(value: unknown): string;
export function readBearerCredential(
  home: string,
  settings: BearerCredential,
  statusOnly: true,
): Promise<true | undefined>;
export function readBearerCredential(
  home: string,
  settings: BearerCredential,
  statusOnly?: false,
): Promise<string | undefined>;
export function removeBearerCredential(
  home: string,
  settings: BearerCredential,
): Promise<void>;
export function storeBearerCredential(
  home: string,
  settings: BearerCredential,
  key: string,
): Promise<void>;
export function checkBearerMcp(
  settings: { url: string; command: string; label: string; listTools: true },
  key: string,
  signal?: AbortSignal,
): Promise<string[]>;
export function checkBearerMcp(
  settings: { url: string; command: string; label: string; listTools?: false },
  key: string,
  signal?: AbortSignal,
): Promise<void>;
export function checkBearerMcp(
  settings: {
    url: string;
    command: string;
    label: string;
    listTools?: boolean;
  },
  key: string,
  signal: AbortSignal,
  inspect: (
    tools: string[],
    call: (name: string, args: Record<string, unknown>) => Promise<unknown>,
  ) => Promise<void>,
): Promise<string[]>;
