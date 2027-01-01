import { expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { configureCodexToolkitMcpPolicy } from '../../src/infra/codex-toolkit-mcp-policy';

const dir = join(import.meta.dir, '../../../../cthuagent/mcp/cthu');
const gateway = parse(await readFile(join(dir, 'mcp.yaml'), 'utf8'));

// Isolate both HTTP transports in the child. No Anki collection or gateway is contacted.
const preload = `
import {appendFileSync} from 'node:fs';
let selected=false;
globalThis.fetch = async (url, {body}) => {
  const {id,method,params}=JSON.parse(body);
  const ok = result => Response.json({jsonrpc:'2.0',id,result});
  appendFileSync(process.env.TRACE,(params?.name ?? method)+'\\n');
  if (url.startsWith('http://127.0.0.1:')) {
    if(['offline','full'].includes(process.env.MODE)) throw Object.assign(new Error('offline'),{cause:{code:'ECONNREFUSED'}});
    if(method==='collection.get'){
      const session=selected && process.env.MODE==='changed'?'other':'session';
      selected=true;
      return ok({session,profile:'test'});
    }
    if(method==='collection.sync') return ok({operationId:'sync'});
    if(method==='operations.get') return ok({method:'collection.sync',session:'session',state:'succeeded',result:{collectionComplete:true}});
    if(params.session!=='session') throw new Error('Missing session');
    if(method==='tags.add' && process.env.MODE==='uncertain') throw new Error('Timeout');
    if(method==='decks.list')return ok([{name:'Demo'}]);
    if(method==='noteTypes.list')return ok([{name:'Basic'}]);
    if(method==='noteTypes.get')return ok({fields:[{name:'Front'}]});
    if(method==='notes.create')return ok({noteId:'42'});
    if(method==='notes.search'||method==='cards.search')return ok({ids:['42']});
    if(method==='notes.getMany')return ok({items:[{result:{id:'42',noteType:{name:'Basic'},fields:{Front:'one'},cardIds:['9'],tags:[]}}]});
    if(method==='cards.getMany')return ok({items:[{result:{id:'9',noteId:'42',deck:{name:'Demo'},scheduling:{queue:'suspended'}}}]});
    if(method==='tags.list')return ok(['one']);
    return ok({method});
  }
  if(url!==process.env.CTHU_TOOLKIT_GATEWAY_URL) throw new Error('Unexpected URL');
  if(method==='initialize') return ok({protocolVersion:'2025-06-18',capabilities:{tools:{}}});
  if(method==='notifications/initialized') return new Response(null,{status:202});
  if(method==='tools/list') return ok({tools:[...JSON.parse(process.env.CTHU_TOOLKIT_GATEWAY_TOOLS),'anki_delete_notes','obsidian_delete_note'].map(name=>({name,inputSchema:{type:'object'}}))});
  if(method!=='tools/call') throw new Error('Unexpected method');
  const result = params.name==='anki_get_sync_status'? {required:process.env.MODE==='full'?2:0}
    : params.name==='anki_sync'?{collection:{outcome:'merged'}}:{name:params.name};
  return ok({content:[{type:'text',text:JSON.stringify(result)}]});
};`;

type Call = (
  name: string,
  args: Record<string, unknown>,
  error?: boolean,
) => Promise<{
  content: { text: string }[];
  structuredContent?: { result?: unknown };
  _meta: Record<string, unknown>;
}>;
async function fixture(
  mode: string,
  run: (call: Call, trace: () => Promise<string[]>) => Promise<void>,
) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cthu-stdio-')));
  const trace = join(root, 'trace');
  const mock = join(root, 'mock.mjs');
  await Promise.all(
    ['.obsidian', 'pages', 'journals'].map((p) => mkdir(join(root, p))),
  );
  await writeFile(join(root, 'Demo.md'), 'original');
  await writeFile(mock, preload);
  await writeFile(trace, '');
  const child = spawn(
    'node',
    ['--import', pathToFileURL(mock).href, join(dir, 'server.mjs')],
    {
      windowsHide: true,
      env: {
        ...process.env,
        TRACE: trace,
        MODE: mode,
        CTHU_TOOLKIT_ANKI_LOCAL_URL: 'http://127.0.0.1:8765/api/v1',
        CTHU_TOOLKIT_OBSIDIAN_VAULT: root,
        CTHU_LOGSEQ_READING: root,
        CTHU_LOGSEQ_TECH_LEARNING: join(root, 'absent'),
        CTHU_TOOLKIT_GATEWAY_URL: gateway.url,
        CTHU_TOOLKIT_GATEWAY_TOOLS: JSON.stringify(gateway.enabledTools),
      },
    },
  );
  const lines = createInterface({ input: child.stdout })[
    Symbol.asyncIterator
  ]();
  let id = 0;
  const send = async (method: string, params: unknown = {}) => {
    child.stdin.write(
      JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) + '\n',
    );
    const response = JSON.parse((await lines.next()).value);
    expect(response.id).toBe(id);
    return response.result;
  };
  try {
    expect((await send('initialize')).serverInfo.name).toBe('cthu');
    const tools = (await send('tools/list')).tools;
    expect(tools).toEqual(
      JSON.parse(await readFile(join(dir, 'tools.json'), 'utf8')),
    );
    expect(tools.map((tool: { name: string }) => tool.name)).toEqual(
      gateway.enabledTools,
    );
    expect(tools).toHaveLength(38);
    expect(await readFile(trace, 'utf8')).toBe('');
    await run(
      async (name, args, error = false) => {
        const reply = await send('tools/call', { name, arguments: args });
        const text = reply.content[0].text;
        if (Boolean(reply.isError) !== error) throw new Error(text);
        return reply;
      },
      async () => (await readFile(trace, 'utf8')).split('\n').filter(Boolean),
    );
  } finally {
    child.stdin.end();
    child.kill();
    await rm(root, { recursive: true, force: true, maxRetries: 3 });
  }
}

test('one public schema, local version checks and independent graph routes', async () => {
  await fixture('local', async (call, trace) => {
    await call('cthu_begin', { service: 'anki' }, true);
    await call('anki_delete_notes', { notes: [1] }, true);
    await call('anki_add_note', { fields: {} }, true);
    await call(
      'obsidian_vault_read',
      { path: 'Demo.md', operation_id: 'old' },
      true,
    );
    const args = { path: 'Demo.md' };
    const read = async () =>
      JSON.parse((await call('obsidian_vault_read', args)).content[0].text);
    const edit = {
      ...args,
      content: 'updated',
      ifMatch: (await read()).version,
    };
    await call('obsidian_vault_write', edit);
    expect(
      (await call('obsidian_vault_write', edit, true)).content[0].text,
    ).toContain('conflict');
    await call('obsidian_vault_read', { path: 'missing.md' }, true);
    expect((await read()).content).toBe('updated');
    expect(
      JSON.parse((await call('obsidian_vault_list', {})).content[0].text),
    ).toContain('Demo.md');
    expect(
      (await call('obsidian_search_simple', { query: 'updated' })).content[0]
        .text,
    ).toContain('Demo.md');
    const path = 'pages/One.md';
    const before = await call('logseq-reading_read_note', { path });
    const version = JSON.parse(before.content[0].text).version;
    await call('logseq-reading_write_note', {
      path,
      version,
      markdown: 'one',
      dry_run: true,
    });
    await call('logseq-reading_write_note', {
      path,
      version,
      markdown: 'one',
      dry_run: false,
    });
    await call(
      'logseq-reading_write_note',
      { path, version, markdown: 'two', dry_run: false },
      true,
    );
    expect(
      (
        await call('logseq-reading_search_graph', {
          method: 'bm25',
          query: 'one',
        })
      ).content[0].text,
    ).toContain('One.md');
    expect(await trace()).toEqual([]);
    expect(
      (await call('logseq-tech-learning_list_notes', {}))._meta['cthu/source'],
    ).toBe('remote');
    expect(
      (await call('logseq-reading_list_notes', {})).structuredContent?.result,
    ).toEqual([path]);
    expect(await trace()).toEqual([
      'initialize',
      'notifications/initialized',
      'logseq-tech-learning_list_notes',
    ]);
  });
});
test('gateway-only operations start on the gateway and keep the vault pinned', async () => {
  await fixture('local', async (call, trace) => {
    await call('obsidian_vault_get_document_map', { path: 'x.md' });
    await call('obsidian_vault_read', {
      path: 'x.md',
      targetType: 'heading',
      target: ['Header'],
    });
    await call('obsidian_vault_patch', {
      path: 'x.md',
      operation: 'replace',
      targetType: 'heading',
      target: ['Header'],
      content: 'text',
      ifMatch: 'v',
    });
    await call('obsidian_search_query', { query: {} });
    await call('obsidian_tag_list', {});
    await call('logseq-reading_search_graph', {
      method: 'semantic',
      query: 'books',
    });
    expect((await trace()).slice(2)).toEqual([
      'obsidian_vault_get_document_map',
      'obsidian_vault_read',
      'obsidian_vault_patch',
      'obsidian_search_query',
      'obsidian_tag_list',
      'logseq-reading_search_graph',
    ]);
  });
});
test('all 19 Anki names accept gateway arguments against AnkiConnect v1 and sync each write', async () => {
  await fixture('local', async (call, trace) => {
    const run = async (method: string, args: Record<string, unknown> = {}) =>
      (await call('anki_' + method, args)).structuredContent;
    expect(await run('get_sync_status')).toMatchObject({ required: 1 });
    expect(await trace()).toEqual(['collection.get']);
    expect(await run('sync')).toMatchObject({ status: 'completed' });
    expect(await run('get_api_version')).toEqual({ result: 1 });
    expect(await run('get_deck_names')).toEqual({ result: ['Demo'] });
    expect(await run('get_model_names')).toEqual({ result: ['Basic'] });
    expect(await run('get_model_field_names', { model_name: 'Basic' })).toEqual(
      { result: ['Front'] },
    );
    for (const kind of ['notes', 'cards'])
      expect(await run('find_' + kind, { query: 'one' })).toEqual({
        result: [42],
      });
    const notes = { notes: [42] },
      cards = { cards: [9] },
      fields = { Front: 'one' };
    expect(await run('get_notes_info', notes)).toMatchObject({
      result: [{ noteId: 42, fields: { Front: { value: 'one' } } }],
    });
    expect(await run('get_cards_info', cards)).toMatchObject({
      result: [{ cardId: 9, note: 42 }],
    });
    expect(await run('cards_to_notes', cards)).toEqual({ result: [42] });
    expect(await run('are_suspended', cards)).toEqual({ result: [true] });
    expect(await run('are_due', cards)).toEqual({ result: [false] });
    expect(await run('get_all_tags')).toEqual({ result: ['one'] });
    expect(
      await run('add_note', { deck_name: 'Demo', model_name: 'Basic', fields }),
    ).toEqual({ result: 42 });
    await run('update_note_fields', { note_id: 42, fields });
    for (const method of ['add_tags', 'remove_tags'])
      await run(method, { ...notes, tags: 'a b' });
    await run('change_deck', { ...cards, deck: 'Demo' });
    expect((await trace()).slice(-20)).toEqual(
      [
        'notes.create',
        'notes.update',
        'tags.add',
        'tags.remove',
        'cards.move',
      ].flatMap((m) => [
        m,
        'collection.sync',
        'operations.get',
        'collection.get',
      ]),
    );
    expect(await trace()).not.toContain('initialize');
  });
});
test('a collection change during sync blocks local calls without a gateway retry', async () => {
  await fixture('changed', async (call, trace) => {
    await call('anki_get_sync_status', {});
    expect((await call('anki_sync', {}, true)).content[0].text).toContain(
      'changed collections',
    );
    await call('anki_get_deck_names', {}, true);
    expect(await trace()).not.toContain('initialize');
  });
});
test('uncertain local write blocks replay until same-session reconciliation', async () => {
  await fixture('uncertain', async (call, trace) => {
    const args = { notes: [42], tags: 'tag' };
    await call('anki_add_tags', args, true);
    await call('anki_add_tags', args, true);
    await call('anki_get_all_tags', {});
    await call('anki_sync', {});
    expect(await trace()).toEqual([
      'collection.get',
      'collection.sync',
      'operations.get',
      'collection.get',
      'tags.add',
      'tags.list',
      'collection.sync',
      'operations.get',
      'collection.get',
    ]);
  });
});
test('offline Anki forwards the original call and immediate sync, without exposing extra tools', async () => {
  await fixture('offline', async (call, trace) => {
    await call('anki_get_sync_status', {});
    await call('anki_delete_notes', {}, true);
    await call('anki_add_tags', { notes: [42], tags: 'one' });
    expect(await trace()).toEqual([
      'collection.get',
      'initialize',
      'notifications/initialized',
      'anki_get_sync_status',
      'anki_add_tags',
      'anki_get_sync_status',
      'anki_sync',
    ]);
  });
});
test('full sync requires a user decision', async () => {
  await fixture('full', async (call, trace) => {
    await call('anki_get_sync_status', {});
    await call('anki_add_tags', { notes: [42], tags: 'one' }, true);
    await call('anki_sync', {}, true);
    expect(await trace()).not.toContain('anki_sync');
    expect(await trace()).not.toContain('anki_add_tags');
  });
});
test('only the full 0.4.0 dispatcher policy migrates automatically', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cthu-policy-'));
  const config = join(root, 'config.toml');
  const header = '[plugins."cthuagent@personal".mcp_servers."cthu"]\r\n';
  const migrate = () =>
    configureCodexToolkitMcpPolicy(config, 'cthuagent@personal', {
      cthu: { ...gateway, localEnv: {} },
    });
  try {
    await writeFile(
      config,
      header +
        'enabled_tools = ["cthu_begin","cthu_read","cthu_write","cthu_sync"]\r\n',
    );
    await migrate();
    await migrate();
    expect(await readFile(config, 'utf8')).toBe(
      header +
        'enabled_tools = ' +
        JSON.stringify(gateway.enabledTools) +
        '\r\n',
    );
    for (const setting of [
      'enabled_tools = ["cthu_read"]',
      'disabled_tools = ["cthu_write"]',
    ]) {
      await writeFile(config, header + setting);
      await expect(migrate()).rejects.toThrow('Review');
      expect(await readFile(config, 'utf8')).toBe(header + setting);
    }
    const custom =
      header +
      'enabled_tools = ["anki_get_deck_names"]\r\ndisabled_tools = ["anki_add_note"]';
    await writeFile(config, custom);
    await migrate();
    expect(await readFile(config, 'utf8')).toBe(custom);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
