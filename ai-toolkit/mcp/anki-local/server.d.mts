type LocalArguments = Record<string, unknown>;

export function createLocalAnki(options?: {
  fetchFn?: (url: string, options: RequestInit) => Promise<Response>;
  endpoint?: string;
  pollDelay?: number;
  pollLimit?: number;
}): {
  (name: 'anki_local_begin', args?: LocalArguments): Promise<{
    status: string;
    operation_id?: string;
    profile?: string;
    detail?: string;
  }>;
  (name: string, args?: LocalArguments): Promise<unknown>;
};
