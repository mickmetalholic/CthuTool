import { NotionError, rememberSecret } from '../../infra/dotfiles/notion-http';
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
