import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isMap, parseDocument } from 'yaml';
import type { ToolkitPlan } from '../domain/ai-toolkit';
import { hermesBearerKeyEnv } from '../domain/ai-toolkit-package';
import { toolkitMissing, writeToolkitFile } from './ai-toolkit-files';

export async function configureHermesToolkitCredential(plan: ToolkitPlan) {
  const credentials = Object.entries(plan.mcpBindings)
    .filter(([, binding]) => binding.auth === 'bearer' && binding.apiKey)
    .map(
      ([name, binding]) => [hermesBearerKeyEnv(name), binding.apiKey!] as const,
    );
  if (!credentials.length) return;

  const expectedPath = join(dirname(dirname(plan.destination)), '.env');
  let path = expectedPath;
  let original = '';
  try {
    path = await realpath(expectedPath);
    original = await readFile(path, 'utf8');
  } catch (error) {
    if (!toolkitMissing(error)) throw error;
  }
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const lines = original.split(/\r?\n/);
  const settings = credentials.map(
    ([key]) => new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`),
  );
  const assignments = credentials.map(([key, value]) => `${key}=${value}`);
  if (
    settings.every((setting, index) => {
      const matches = lines.filter((line) => setting.test(line));
      return matches.length === 1 && matches[0] === assignments[index];
    })
  )
    return;
  const retained = lines.filter(
    (line) => !settings.some((setting) => setting.test(line)),
  );
  if (retained.at(-1) === '') retained.pop();
  await writeToolkitFile(
    path,
    [...retained, ...assignments, ''].join(eol),
    0o600,
  );
}

export async function configureHermesToolkitMcp(
  plan: ToolkitPlan,
  replaceExisting: ReadonlySet<string> = new Set(),
) {
  const servers = Object.entries(plan.mcpBindings).filter(
    ([, binding]) => binding.auth === 'oauth',
  );
  if (!servers.length) return [];

  const expectedPath = join(dirname(dirname(plan.destination)), 'config.yaml');
  let configPath = expectedPath;
  let original = '';
  let mode = 0o600;
  try {
    configPath = await realpath(expectedPath);
    original = await readFile(configPath, 'utf8');
    mode = (await stat(configPath)).mode & 0o777;
  } catch (error) {
    if (!toolkitMissing(error)) throw error;
  }

  const document = parseDocument(original);
  const root = document.get('mcp_servers', true);
  if (
    document.errors.length ||
    (document.contents && !isMap(document.contents)) ||
    (root !== undefined && !isMap(root))
  )
    throw new Error(`Review the Hermes MCP configuration: ${configPath}`);

  const conflicts = servers.flatMap(([name, binding]) => {
    const current = document.getIn(['mcp_servers', name], true);
    if (current === undefined || replaceExisting.has(name)) return [];
    return isMap(current) &&
      current.get('url') === binding.url &&
      current.get('auth') === 'oauth'
      ? []
      : [name];
  });
  if (conflicts.length) return conflicts;

  let changed = false;
  for (const [name, binding] of servers) {
    if (document.hasIn(['mcp_servers', name]) && !replaceExisting.has(name))
      continue;
    if (!document.has('mcp_servers'))
      document.set('mcp_servers', document.createNode({}));
    document.setIn(['mcp_servers', name], {
      url: binding.url,
      auth: 'oauth',
    });
    changed = true;
  }
  if (changed) {
    const next = document.toString({ lineWidth: 0 });
    await writeToolkitFile(
      configPath,
      original.includes('\r\n') ? next.replaceAll('\n', '\r\n') : next,
      mode,
    );
  }
  return [];
}
