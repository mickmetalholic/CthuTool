import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isMap, parseDocument } from 'yaml';
import type { ToolkitPlan } from '../domain/ai-toolkit';
import { hermesBearerKeyEnv } from '../domain/ai-toolkit-package';
import { logseqServers } from '../domain/logseq-mcp';
import { toolkitMissing, writeToolkitFile } from './ai-toolkit-files';

export async function configureHermesToolkitCredential(plan: ToolkitPlan) {
  const credentials = Object.entries(plan.mcpBindings).flatMap(
    ([name, binding]) =>
      binding.auth === 'bearer' && binding.apiKey
        ? [[hermesBearerKeyEnv(name), binding.apiKey] as const]
        : [],
  );
  const assignments = new Map(credentials);
  const managed = new Set(assignments.keys());
  for (const server of logseqServers)
    managed.add(hermesBearerKeyEnv(server.name));
  if (plan.mcpBindings.obsidian || plan.mcpBindings['obsidian-remote']) {
    managed.add(hermesBearerKeyEnv('obsidian'));
    managed.add(hermesBearerKeyEnv('obsidian-remote'));
  }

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
  const settings = [...managed].map((key) => ({
    key,
    pattern: new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`),
  }));
  if (
    settings.every(({ key, pattern }) => {
      const matches = lines.filter((line) => pattern.test(line));
      return assignments.has(key)
        ? matches.length === 1 &&
            matches[0] === `${key}=${assignments.get(key)}`
        : matches.length === 0;
    })
  )
    return;
  const retained = lines.filter(
    (line) => !settings.some(({ pattern }) => pattern.test(line)),
  );
  if (retained.at(-1) === '') retained.pop();
  await writeToolkitFile(
    path,
    [
      ...retained,
      ...credentials.map(([key, value]) => `${key}=${value}`),
      '',
    ].join(eol),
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
