import {
  NotionClient,
  NotionError,
  rememberSecret,
} from '../../infra/dotfiles/notion-http';
import { readSources } from '../../infra/dotfiles/source';
import type { DotfilesSystem } from '../../infra/dotfiles/system';

export const notionTokenEnv = 'NOTION_TOKEN';

export function requireNotionToken(system: DotfilesSystem): string {
  const token = (system.environment ?? process.env)[notionTokenEnv]?.trim();
  if (!token)
    throw new NotionError(
      'notion_auth_required',
      'Notion Token missing. Set NOTION_TOKEN in your environment and run the command again.',
    );
  return rememberSecret(token);
}

export async function verifyNotionAccess(
  system: DotfilesSystem,
  source: string,
  token: string,
): Promise<NotionClient> {
  const client = new NotionClient(
    token,
    await readSources(source),
    system.fetch,
  );
  await client.verify();
  return client;
}
