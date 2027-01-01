import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const groups = ['anki', 'obsidian', 'logseq-reading', 'logseq-tech-learning'];

export function portalTools(portal) {
  if (!Array.isArray(portal.servers))
    throw Error('Expected one Portal with servers');
  const seen = new Set();
  const names = [];
  for (const server of portal.servers) {
    const id = server.server_id;
    if (!groups.includes(id) || seen.has(id))
      throw Error('Unexpected or repeated Portal server ID');
    seen.add(id);
    if (server.default_disabled !== true)
      throw Error(`${id} must deny new tools by default`);
    if (!Array.isArray(server.updated_tools))
      throw Error('Invalid Portal tools');
    const listed = new Set();
    for (const tool of server.updated_tools) {
      if (
        typeof tool.name !== 'string' ||
        !/^[a-z0-9_-]+$/.test(tool.name) ||
        listed.has(tool.name)
      )
        throw Error('Invalid or repeated Portal tool');
      listed.add(tool.name);
      if (tool.enabled === true && tool.portal_enabled === true)
        names.push(`${id}_${tool.name}`);
    }
  }
  if (seen.size !== groups.length) throw Error('Missing Portal servers');
  return names;
}

export function compareTools(expected, actual, label) {
  for (const list of [expected, actual]) {
    if (
      !Array.isArray(list) ||
      !list.length ||
      list.some(
        (name) => typeof name !== 'string' || !/^[a-z0-9_-]+$/.test(name),
      )
    )
      throw Error('Invalid tool list');
    if (new Set(list).size !== list.length) throw Error('Duplicate tool name');
  }
  const missing = expected.filter((name) => !actual.includes(name));
  const extra = actual.filter((name) => !expected.includes(name));
  if (missing.length || extra.length)
    throw Error(
      `${label} mismatch. Missing [${missing.join(', ')}]. Extra [${extra.join(', ')}].`,
    );
}

async function main() {
  const { values } = parseArgs({
    options: {
      ops: { type: 'string', default: resolve(root, '../CthuOps') },
      portal: { type: 'string' },
    },
  });
  const spec = parse(
    await readFile(join(root, 'cthuagent/mcp/cthu/mcp.yaml'), 'utf8'),
  );
  const tools = spec.enabledTools;
  const catalog = JSON.parse(
    await readFile(join(root, 'cthuagent/mcp/cthu/tools.json'), 'utf8'),
  );
  compareTools(
    tools,
    catalog.map((tool) => tool.name),
    'Local stdio catalog',
  );
  const deployed = await readFile(
    join(values.ops, 'apps/mcp-gateway/tools.txt'),
    'utf8',
  );
  compareTools(tools, deployed.trimEnd().split(/\r?\n/), 'CthuOps');
  const counts = groups.map(
    (group) => tools.filter((name) => name.startsWith(group + '_')).length,
  );
  if (counts.includes(0) || counts.reduce((a, b) => a + b, 0) !== tools.length)
    throw Error('Missing or unknown tool namespace');
  console.log(`CthuAgent and CthuOps match (${tools.length} tools)`);
  if (!values.portal) {
    console.log(
      'Portal not checked. Supply --portal <file> or --portal - for JSON on stdin.',
    );
    return;
  }
  let input = '';
  if (values.portal === '-') {
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) input += chunk;
  } else input = await readFile(values.portal, 'utf8');
  let names;
  try {
    const data = JSON.parse(input);
    names = portalTools(data.result ?? data);
  } catch {
    throw Error(
      'Invalid Portal export. Check server IDs, tool lists and default-deny settings.',
    );
  }
  compareTools(tools, names, 'Cloudflare Portal');
  console.log(
    'Cloudflare Portal matches. All four servers deny new tools by default.',
  );
}

if (import.meta.main)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
