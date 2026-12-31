import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

export type { components, paths };
export type ClientEvent = components['schemas']['ClientEvent'];
export function createApiClient(
  baseUrl: string,
  fetcher: typeof fetch = fetch,
) {
  return createClient<paths>({ baseUrl, fetch: fetcher, redirect: 'error' });
}
