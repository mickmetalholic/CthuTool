import { readFile } from 'node:fs/promises';
import { parse } from 'smol-toml';
import {
  type ToolkitMcpBinding,
  toolkitName,
  toolkitRecord,
} from '../domain/cthuagent';
import { toolkitMissing, writeToolkitFile } from './cthuagent-files';

function serverPolicy(content: string, pluginId: string, server: string) {
  const plugins = toolkitRecord(parse(content).plugins);
  const plugin = toolkitRecord(plugins?.[pluginId]);
  const servers = toolkitRecord(plugin?.mcp_servers);
  return toolkitRecord(servers?.[server]);
}

export async function configureCodexToolkitMcpPolicy(
  configPath: string,
  pluginId: string,
  bindings: Readonly<Record<string, ToolkitMcpBinding>>,
) {
  if (!Object.keys(bindings).length) return;

  let original: string;
  try {
    original = await readFile(configPath, 'utf8');
  } catch (error) {
    if (!toolkitMissing(error)) throw error;
    original = '';
  }
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  let next = original;
  for (const [server, { enabledTools }] of Object.entries(bindings)) {
    if (!enabledTools.length) continue;
    const heading = `[plugins.${JSON.stringify(pluginId)}.mcp_servers.${JSON.stringify(server)}]`;
    const current = serverPolicy(next, pluginId, server);
    const existing = current?.enabled_tools;
    if (existing !== undefined) {
      if (
        !Array.isArray(existing) ||
        existing.some(
          (tool) => typeof tool !== 'string' || !enabledTools.includes(tool),
        )
      ) {
        throw new Error(
          `Review enabled_tools under ${heading} before installing ${toolkitName}`,
        );
      }
      continue;
    }

    const lines = next.split(/\r?\n/);
    const section = lines.findIndex((line) => {
      if (!line.trimStart().startsWith('[') || !line.includes(pluginId))
        return false;
      try {
        const policy = serverPolicy(line, pluginId, server);
        return policy !== undefined && Object.keys(policy).length === 0;
      } catch {
        return false;
      }
    });
    const setting = `enabled_tools = ${JSON.stringify(enabledTools)}`;
    if (section >= 0) {
      lines.splice(section + 1, 0, setting);
      next = lines.join(eol);
    } else {
      const separator = next ? (next.endsWith(eol) ? eol : eol + eol) : '';
      next = `${next}${separator}${heading}${eol}${setting}${eol}`;
    }
    try {
      if (!Array.isArray(serverPolicy(next, pluginId, server)?.enabled_tools))
        throw new Error('The scoped policy was not found');
    } catch (error) {
      throw new Error(
        `Cannot apply the CthuAgent tool allowlist under ${heading}`,
        { cause: error },
      );
    }
  }
  if (next !== original) await writeToolkitFile(configPath, next);
}
