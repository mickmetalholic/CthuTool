import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isMap, parseDocument } from 'yaml';
import {
  type ToolkitPaths,
  type ToolkitRelease,
  type ToolkitTarget,
  toolkitId,
  toolkitRecord,
} from '../domain/cthuagent';
import { dshNotionStatus } from './cthuagent-dsh';
import { readToolkitRecord, toolkitMissing } from './cthuagent-files';

// Inspect only the local binding. OAuth tokens and sessions belong to the host.
export async function inspectNotionMcp(
  release: ToolkitRelease,
  target: ToolkitTarget,
  paths: ToolkitPaths,
) {
  const server = release.mcp.find((entry) => entry.name === 'notion');
  if (!server?.targets.includes(target))
    return release.skills.some(
      (skill) => skill.name === 'notion' && skill.targets.includes(target),
    )
      ? 'Agent-managed'
      : undefined;
  try {
    if (target === 'deepseek-harness') return await dshNotionStatus(paths);
    if (target === 'hermes') {
      const home = process.env.HERMES_HOME || join(paths.home, '.hermes');
      const doc = parseDocument(
        await readFile(join(home, 'config.yaml'), 'utf8'),
      );
      if (doc.errors.length || (doc.contents && !isMap(doc.contents)))
        return 'Unreadable config';
      const servers = doc.get('mcp_servers', true);
      if (servers === undefined) return 'Missing';
      if (!isMap(servers)) return 'Unreadable config';
      const entry = servers.get('notion', true);
      if (entry === undefined) return 'Missing';
      if (
        !isMap(entry) ||
        entry.get('url') !== server.url ||
        entry.get('auth') !== 'oauth'
      )
        return 'Config mismatch';
      return entry.get('enabled') === false ? 'Disabled' : 'Configured (OAuth)';
    }
    if (target === 'claude-3p') {
      if (!paths.claudeRoot) return 'Unavailable';
      const file = await readToolkitRecord(
        join(paths.claudeRoot, toolkitId, '.mcp.json'),
      );
      if (!file) return 'Missing';
      const servers = toolkitRecord(file.mcpServers);
      if (!servers) return 'Unreadable config';
      if (!Object.hasOwn(servers, 'notion')) return 'Missing';
      const entry = toolkitRecord(servers.notion);
      return entry?.type === 'http' &&
        entry.url === server.url &&
        entry.oauth === true
        ? 'Configured (OAuth)'
        : 'Config mismatch';
    }
    return 'Unavailable';
  } catch (error) {
    return toolkitMissing(error) ? 'Missing' : 'Unreadable config';
  }
}
