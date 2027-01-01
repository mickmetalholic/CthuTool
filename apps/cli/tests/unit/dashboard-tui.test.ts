import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { configDashboard } from '../../src/command/config-tui';
import { distributionDashboard } from '../../src/command/cthuagent-distribute-tui';
import { doctorDashboard } from '../../src/command/doctor-tui';
import { diffPreview } from '../../src/command/file-diff';
import { localToolkitTargets } from '../../src/domain/cthuagent';

test('doctor, config and distribution dashboards support mouse selection and Escape', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cthu-dashboard-test-'));
  try {
    const entry = join(root, 'dashboard.mjs');
    const editorEntry = join(root, 'config-editor.mjs');
    const built = await Bun.build({
      entrypoints: [
        join(import.meta.dir, '../../src/command/dashboard-tui.ts'),
      ],
      target: 'node',
    });
    expect(built.success).toBe(true);
    await writeFile(entry, await built.outputs[0].text());
    const editorBuild = await Bun.build({
      entrypoints: [join(import.meta.dir, '../../src/command/config-tui.ts')],
      target: 'node',
    });
    expect(editorBuild.success).toBe(true);
    await writeFile(editorEntry, await editorBuild.outputs[0].text());
    const reviewPatch = diffPreview(
      '--- a/service.toml\n+++ b/service.toml\n@@ -1,2 +1,2 @@\n [service]\n-port = 1000\n+port = 2000\n@@ -98 +98 @@\n-old_name\n+new_name\n',
    );
    const views = [
      doctorDashboard([
        {
          id: 'mcp.logseq.reading.localPath',
          key: 'mcp.logseq.reading.localPath',
          category: 'Logseq',
          group: 'Configuration',
          name: 'Reading local path',
          status: 'warning',
          message: 'Not configured',
        },
        {
          id: 'env.ANYSUB_TOKEN',
          group: 'Environment Variables',
          name: 'ANYSUB_TOKEN',
          status: 'ok',
          message: 'User and process match',
        },
        {
          id: 'cthu.local',
          group: 'Connections',
          name: 'Cthu MCP Local',
          status: 'ok',
          message: '38 tools',
        },
        {
          id: 'anki.local',
          parentId: 'cthu.local',
          group: 'Connections',
          name: 'Anki',
          status: 'warning',
          message: 'Authentication required',
          action: 'Authorize Anki',
        },
      ]),
      configDashboard([
        {
          key:
            process.platform === 'win32'
              ? 'completion.powershell'
              : 'completion.zsh',
          value: true,
          source: 'System',
          configure: 'chc config set completion',
        },
        {
          key: 'dotfiles.device',
          value: 'windows-desktop',
          source: 'Saved',
          configure: 'chc config set dotfiles.device',
        },
        {
          key: 'obsidian.vaultPath',
          value:
            'C:/Users/example/Documents/長い名前のフォルダ/a very long project directory/worktrees/repository checkout',
          source: 'Saved',
          configure: 'chc config set obsidian.vaultPath',
        },
        {
          key: 'notion.token',
          value: 'Configured',
          source: 'Environment',
          readOnly: true,
          configure: 'Set NOTION_TOKEN in your environment',
        },
        {
          key: 'mcp.anki.local.url',
          value: 'http://127.0.0.1:8765/api/v1',
          source: 'Default',
          configure: 'chc config set mcp.anki.local.url',
        },
        {
          key: 'obsidian.vaultPath',
          value: 'C:/Notes',
          source: 'Default',
          configure: 'chc config set obsidian.vaultPath',
        },
        {
          key: 'mcp.logseq.reading.localPath',
          value: 'C:/OneDrive/应用/logseq/reading',
          source: 'Default',
          configure: 'chc config set mcp.logseq.reading.localPath',
        },
      ]),
      distributionDashboard(
        localToolkitTargets,
        [],
        { target: 'claude-3p', message: 'Waiting for administrator approval' },
        '0.2.21',
        { dryRun: false, details: false, done: false },
      ),
      distributionDashboard(
        localToolkitTargets,
        [
          {
            target: 'claude-3p',
            status: 'failed',
            version: '0.2.21',
            surfaces: {
              desktop: { status: 'failed', detail: 'Approval declined' },
              code: { status: 'installed' },
            },
          },
        ],
        { message: 'Done' },
        '0.2.21',
        { dryRun: false, details: false, done: true },
      ),
      reviewPatch,
    ];
    // Resolve the executable first so Windows command shims don't truncate the renderer script.
    const node = spawnSync('node', ['-p', 'process.execPath'], {
      encoding: 'utf8',
    }).stdout.trim();
    const result = spawnSync(
      node,
      [
        '--experimental-ffi',
        '--disable-warning=ExperimentalWarning',
        '--input-type=module',
        '-e',
        `
      import assert from 'node:assert/strict';
      import { readFileSync } from 'node:fs';
      import { pathToFileURL } from 'node:url';
      import * as ui from '@opentui/core';
      import { createTestRenderer } from '@opentui/core/testing';
      const { mountDashboard } = await import(pathToFileURL(process.argv[1]).href);
      const { promptConfigValue } = await import(pathToFileURL(process.argv[2]).href);
      const [doctor, config, progress, finished, reviewPatch] = JSON.parse(readFileSync(0, 'utf8'));
      const setup = await createTestRenderer({ width: 100, height: 30, backgroundColor: ui.RGBA.defaultBackground() });
      const frame = () => setup.captureCharFrame();
      const check = (text) => assert.ok(frame().includes(text), frame());
      const checkWrapped = (text) => {
        const content = frame().split('\\n').map(line => line.split('│').at(-2) ?? '').join('').replace(/\\s/g, '');
        assert.ok(content.includes(text.replace(/\\s/g, '')), frame());
      };
      const checkBackground = () => {
        const fills = setup.captureSpans().lines.flatMap(line => line.spans).filter(span => span.bg.intent !== 'default' && span.bg.a !== 0);
        assert.deepEqual(fills.map(span => [span.text, span.bg.toInts()]), []);
      };
      const checkSourceColor = (source, index) => {
        const spans = setup.captureSpans().lines.flatMap(line => line.spans);
        assert.ok(spans.some(span => span.text.includes(source) && span.fg.intent === 'indexed' && span.fg.slot === index), source + ' must use its source color. ' + frame());
      };
      const click = async (text) => {
        const lines = frame().split('\\n');
        const y = lines.findIndex(line => line.includes(text));
        assert.ok(y >= 0, text + '\\n' + frame());
        await setup.mockMouse.click(lines[y].indexOf(text) + 1, y);
        await setup.renderOnce();
      };
      const arrow = async (direction) => {
        await setup.mockInput.pressArrow(direction);
        await setup.renderOnce();
      };
      let action, value, choose = false, longCurrent = false;
      const mounted = mountDashboard(ui, setup.renderer, doctor, async (a, row) => {
        action = [a.id, row.id];
        if(['toggle','review','previous','next','edit','target'].includes(a.id))return;
value=await promptConfigValue(ui,setup.renderer,choose
          ? { title: 'Edit completion', description: 'From: previous checkout\\nTo: new checkout', current: 'true', choices: [{value:'true', label:'Enabled with a long source description and branch name that wraps to another line · end-of-choice'}, {value:'false', label:'Disabled'}] }
          : {title: 'Edit local URL', current: longCurrent ? 'https://example.invalid/' + 'segment/'.repeat(9) + 'tail-of-configuration-value' : 'http://127.0.0.1:8765/api/v1', usePlaceholder: true});
      });
      try {
        await setup.renderOnce();
        check('↑↓ Groups');
        await arrow('down');
        check('Logseq');
        check('Reading local path');
        check('mcp.logseq.reading.localPath');
        check('Unset');
        await arrow('down');
        check('ANYSUB_TOKEN');
        await arrow('right');
        check('User and process match');
        await arrow('left');
        await arrow('down');
        check('Cthu MCP Local');
        check('↳ Anki');
        assert.ok(!frame().includes('Authorize Anki'));
        await arrow('right');
        await arrow('down');
        check('Authorize Anki');
        await arrow('left');
        assert.ok(!frame().includes('Authorize Anki'));
        checkBackground();
        mounted.update({...config,shortcuts:{space:{id:'toggle',label:'Toggle'},a:{id:'review',label:'Review'}},hint:'Space Toggle   A Review'});
        await setup.renderOnce();
        await arrow('down');
        await arrow('right');
        await setup.mockInput.typeText(' ');
        await new Promise(resolve=>setTimeout(resolve,20));
        assert.equal(action?.[0],'toggle');
        await setup.mockInput.typeText('a');
        await new Promise(resolve=>setTimeout(resolve,20));
        assert.equal(action?.[0],'review');
        await arrow('left');
        await arrow('up');
        mounted.update(config);
        await setup.renderOnce();
        await arrow('down');
        checkSourceColor('System', 6);
        await arrow('down');
        setup.renderer.resize(80, 24);
        await setup.renderOnce();
        check('windows-desktop');
        checkSourceColor('Saved', 2);

        await arrow('down');
        check('Notion API token'); check('Configured'); check('Environment');
        checkSourceColor('Environment', 6);
        assert.ok(!frame().includes('[ Edit ]'));
        await arrow('right');
        check('Read-only');
        assert.ok(!frame().includes('[ Edit ]'));
        await arrow('left');
        // Other configuration groups may appear between Notion and Anki.
        for (let step = 0; step < 10 && !frame().includes('Local Anki URL'); step++)
          await arrow('down');
        check('Local Anki URL'); check('Default');
        checkSourceColor('Default', 8);
        assert.ok(!frame().includes('mcp.anki.local.url'));
        assert.ok(!frame().includes('[ Edit ]'));
        await setup.mockInput.pressEnter();
        await setup.renderOnce();
        check('↑↓ Items');
        check('mcp.anki.local.url'); check('[ Edit ]');
await arrow('down'); check('mcp.anki.local.url'); await arrow('up'); check('http://127.0.0.1:8765/api/v1');
        await arrow('left');
        check('↑↓ Groups');
        assert.ok(!frame().includes('mcp.anki.local.url') && !frame().includes('[ Edit ]'));
        await arrow('down');
        await arrow('up');
        await setup.mockInput.pressTab();
        await setup.renderOnce();
        check('↑↓ Items');
        setup.renderer.resize(80, 36);
        await setup.renderOnce();
        await click('Obsidian');
        check('↑↓ Groups');
        await arrow('up');
        check('Logseq Reading local graph');
        checkSourceColor('Default', 8);
        checkSourceColor('OneDrive', 8);
        checkWrapped('C:/OneDrive/应用/logseq/reading');
        await arrow('up');
        check('Local Anki URL');
        await arrow('right');
        check('↑↓ Items');
        setup.renderer.resize(80, 24);
        await setup.renderOnce();
        check('Local Anki URL'); check('http://127.0.0.1:8765/api/v1'); check('Esc Exit');
        checkBackground();
        setup.renderer.resize(64, 16);
        await setup.renderOnce();
        check('Esc Exit'); check('[ Edit ]');
        checkBackground();
        setup.renderer.resize(80, 24);
        await setup.renderOnce();
        await setup.mockInput.pressEnter();
        await new Promise(resolve => setTimeout(resolve, 10));
        assert.deepEqual(action, ['set', 'mcp.anki.local.url']);
        await setup.renderOnce();
        check('Edit local URL'); check('http://127.0.0.1:8765/api/v1');
        checkBackground();
        await setup.mockInput.pressEscape();
        await new Promise(resolve => setTimeout(resolve, 120));
        assert.equal(value, undefined);
        await setup.renderOnce();
        longCurrent = true;
        await click('[ Edit ]');
        await setup.renderOnce();
        check('tail-of-configuration-value');
        await setup.mockInput.pressEscape();
        await new Promise(resolve => setTimeout(resolve, 120));
        longCurrent = false;
        await setup.renderOnce();
        await click('[ Edit ]');
        await setup.mockInput.typeText('https://other.invalid/mcp');
        await setup.mockInput.pressEnter();
        await new Promise(resolve => setTimeout(resolve, 10));
        assert.equal(value, 'https://other.invalid/mcp');
        choose = true;
        await setup.renderOnce();
        await click('[ Edit ]');
        await setup.renderOnce();
        check('Enabled'); check('Disabled');
        check('end-of-choice');
        check('From: previous checkout'); check('To: new checkout');
        await click('Disabled');
        await click('[ Save ]');
        await new Promise(resolve => setTimeout(resolve, 10));
        assert.equal(value, 'false');
        mounted.update(progress, 'claude-3p');
        await setup.renderOnce();
        await click('◉ Claude Desktop');
        check('Waiting for administrator approval');
        checkBackground();
        await setup.mockInput.pressEscape();
        await new Promise(resolve=>setTimeout(resolve,100));
        assert.equal(setup.renderer.isDestroyed, false);
        let skipped = false;
        mounted.update({...progress,skipWait:()=>{skipped=true;}});
        await setup.renderOnce();
        check('Esc Skip wait');
        await setup.mockInput.pressEscape();
        await new Promise(resolve=>setTimeout(resolve,100));
        assert.equal(skipped,true);
        assert.equal(setup.renderer.isDestroyed,false);
        mounted.update(finished);
        await setup.renderOnce();
        check('Approval declined'); check('Code'); check('Installed');
        const configFile={id:'config',label:'Config',rows:[{id:'settings',label:'service.toml',value:'Manual merge',actions:[{id:'edit',label:'M Edit'}],lines:[],arrows:{left:{id:'previous',label:'Prev'},right:{id:'next',label:'Next'}},diff:reviewPatch}]};
        const show=(view)=>mounted.update({title:'Dotfiles',diffNavigation:true,shortcuts:{m:{id:'edit',label:'M Edit'}},sections:[{...configFile,rows:[{...configFile.rows[0],diff:{...reviewPatch,mode:view}}]}]});
        setup.renderer.resize(140,34);
        show('auto');
        await arrow('right');
        await setup.renderOnce();
        check('Local');check('Repository');check('port = 1000');check('port = 2000');check('2 hunks');
        assert.ok(frame().split('\\n').some(l=>l.includes('1000')&&l.includes('2000')),frame());
        await arrow('right');
        await new Promise(resolve=>setTimeout(resolve,20));
        assert.equal(action?.[0],'next');
        await arrow('left');
        await new Promise(resolve=>setTimeout(resolve,20));
        assert.equal(action?.[0],'previous');
        check('M Edit');
        await setup.mockInput.typeText('m');
        await new Promise(resolve=>setTimeout(resolve,20));
        assert.equal(action?.[0],'edit');
        setup.renderer.resize(140,50);
        mounted.update({title:'Dotfiles',diffNavigation:true,shortcuts:{t:{id:'target',label:'T Target'}},sections:[{...configFile,rows:[{...configFile.rows[0],diff:{...reviewPatch,to:'Draft'},secondDiff:{...reviewPatch,from:'Repository',to:'Draft'}}]}]});
        await setup.renderOnce();
        check('Local'); check('Repository');
        assert.equal(frame().split('Draft').length-1,2);
        await setup.mockInput.typeText('t');
        await new Promise(resolve=>setTimeout(resolve,20));
        assert.equal(action?.[0],'target');
        show('unified');
        await setup.renderOnce();
        check('unified');check('1000');check('2000');
        assert.ok(!frame().split('\\n').some(l=>l.includes('1000')&&l.includes('2000')),frame());
        setup.renderer.resize(80,28);
        show('split');
        await setup.renderOnce();
        check('unified');check('1000');check('2000');
        await setup.mockInput.pressTab();
        await setup.renderOnce();
        assert.ok(!frame().includes('1000'));
        await setup.mockInput.pressEscape();
        await setup.renderer.closed;
      } finally {
        mounted.unmount();
        setup.renderer.destroy();
        await setup.renderer.closed;
      }
    `,
        entry,
        editorEntry,
      ],
      {
        cwd: join(import.meta.dir, '../..'),
        input: JSON.stringify(views),
        encoding: 'utf8',
        timeout: 15000,
      },
    );
    expect(result.status, result.stderr || result.stdout).toBe(0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
