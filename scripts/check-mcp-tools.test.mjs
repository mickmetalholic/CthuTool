import assert from 'node:assert/strict';
import test from 'node:test';
import { compareTools, portalTools } from './check-mcp-tools.mjs';

const groups = ['anki', 'obsidian', 'logseq-reading', 'logseq-tech-learning'];
const expected = groups.map((id) => id + '_read');
function portal() {
  return {
    servers: groups.map((server_id) => ({
      server_id,
      default_disabled: true,
      updated_tools: [
        { name: 'read', enabled: true, portal_enabled: true },
        { name: 'write', enabled: true, portal_enabled: false },
        { name: 'delete', enabled: false, portal_enabled: true },
      ],
    })),
  };
}

test('matches exact server prefixes and requires both enable flags', () => {
  const data = portal();
  data.servers.reverse();
  compareTools(expected, portalTools(data), 'Portal');
  data.servers[0].updated_tools[0].portal_enabled = false;
  data.servers[1].updated_tools[1].portal_enabled = true;
  assert.throws(
    () => compareTools(expected, portalTools(data), 'Portal'),
    /Missing \[logseq-tech-learning_read\].*Extra \[logseq-reading_write\]/,
  );
});

test('rejects missing, unexpected or repeated servers and permissive defaults', () => {
  for (const change of [
    (servers) => servers.pop(),
    (servers) => servers.push(servers[0]),
    (servers) => {
      servers[0].server_id = 'other';
    },
    (servers) => {
      servers[0].default_disabled = false;
    },
    (servers) => {
      delete servers[1].default_disabled;
    },
    (servers) => servers[0].updated_tools.push(servers[0].updated_tools[0]),
  ]) {
    const data = portal();
    change(data.servers);
    assert.throws(() => portalTools(data));
  }
});

test('rejects empty, duplicate and malformed inventories on either side', () => {
  for (const invalid of [
    [],
    [...expected, expected[0]],
    ['anki read'],
    [null],
  ]) {
    assert.throws(() => compareTools(expected, invalid, 'gateway'));
    assert.throws(() => compareTools(invalid, expected, 'gateway'));
  }
});
