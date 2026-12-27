import type {
  BoxRenderable,
  CliRenderer,
  KeyEvent,
  ScrollBoxRenderable,
  TextOptions,
} from '@opentui/core';
import { toolkitName } from '../domain/ai-toolkit';
import {
  displayWidth,
  terminalText,
  wrapTerminalText,
} from '../runtime/terminal-text';
import {
  createTuiRenderer,
  type OpenTui,
  tuiPalette,
} from '../runtime/terminal-ui';
import { dependencyLabel, type ToolkitStatusView } from './ai-toolkit-output';

type Page = 'skills' | 'mcp' | 'hooks' | 'status';
const pages: Page[] = ['skills', 'mcp', 'hooks', 'status'];

// Both the real renderer and the headless test renderer use this view.
export function mountToolkitStatus(
  ui: OpenTui,
  renderer: CliRenderer,
  view: ToolkitStatusView,
) {
  const palette = tuiPalette(ui);
  let agentIndex = 0;
  let page: Page = 'skills';
  let layout: BoxRenderable | undefined;
  let scroll: ScrollBoxRenderable | undefined;

  const text = (content: string, options: Omit<TextOptions, 'content'> = {}) =>
    new ui.TextRenderable(renderer, {
      content,
      fg: palette.text,
      selectable: false,
      height: 1,
      flexShrink: 0,
      truncate: true,
      ...options,
    });

  const selectAgent = (index: number) => {
    const next = (index + view.agents.length) % view.agents.length;
    if (next === agentIndex) return;
    agentIndex = next;
    render();
  };
  const selectPage = (next: Page) => {
    if (next === page) return;
    page = next;
    render();
  };

  function render() {
    const agent = view.agents[agentIndex];
    if (!agent) return;
    layout?.destroyRecursively();
    scroll = undefined;
    const compact = renderer.width < 76;
    const narrowHeight = renderer.height < 24;
    const sidebarWidth = compact
      ? 23
      : renderer.width < 100
        ? 25
        : renderer.width < 120
          ? 28
          : 30;
    const gutter = renderer.width < 100 ? 1 : 2;
    // Root and outer frame consume four columns, then the navigation rail,
    // content padding, a scrollbar and a scroll gutter consume the rest.
    const contentWidth = Math.max(
      10,
      renderer.width - sidebarWidth - 4 - gutter * 2 - 2,
    );
    layout = new ui.BoxRenderable(renderer, {
      width: '100%',
      height: '100%',
      flexDirection: 'column',
      backgroundColor: palette.background,
      paddingX: 1,
    });
    renderer.root.add(layout);
    if (renderer.width < 54 || renderer.height < 13) {
      layout.add(text(toolkitName, { attributes: ui.TextAttributes.BOLD }));
      for (const row of wrapTerminalText(
        'Enlarge the terminal to continue. Esc Exit',
        Math.max(1, renderer.width - 2),
      )) {
        layout.add(text(row, { fg: palette.muted }));
      }
      renderer.requestRender();
      return;
    }

    const header = new ui.BoxRenderable(renderer, {
      flexDirection: 'column',
      flexShrink: 0,
      paddingTop: renderer.height >= 30 ? 1 : 0,
      marginBottom: narrowHeight ? 0 : 1,
    });
    layout.add(header);
    const headline = new ui.BoxRenderable(renderer, {
      height: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexShrink: 0,
    });
    header.add(headline);
    headline.add(
      text(toolkitName, {
        attributes: ui.TextAttributes.BOLD,
      }),
    );
    headline.add(
      text(
        view.releaseVersion
          ? `Source release ${view.releaseVersion}`
          : 'Source unavailable',
        { fg: palette.muted, textAlign: 'right' },
      ),
    );
    if (renderer.height >= 20) {
      const items = [
        { label: `${view.agents.length} agents`, fg: palette.muted },
      ];
      const groups = [
        ['installed', '●', 'installed', palette.green],
        ['published', '●', 'published', palette.green],
        ['pending_', '◐', 'pending', palette.yellow],
        ['failed', '!', 'failed', palette.red],
        ['not_distributed', '○', 'not distributed', palette.muted],
      ] as const;
      for (const [status, icon, label, fg] of groups) {
        const count = view.agents.filter(({ status: value }) =>
          value.startsWith(status),
        ).length;
        if (count) items.push({ label: `${icon} ${count} ${label}`, fg });
      }
      let rows = 1;
      let used = 0;
      for (const { label } of items) {
        const width = displayWidth(label);
        if (used && used + 2 + width > renderer.width - 2) {
          rows++;
          used = 0;
        }
        used += (used ? 2 : 0) + width;
      }
      const summary = new ui.BoxRenderable(renderer, {
        height: rows,
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 2,
        flexShrink: 0,
      });
      for (const item of items) summary.add(text(item.label, { fg: item.fg }));
      header.add(summary);
    }

    const main = new ui.BoxRenderable(renderer, {
      flexDirection: 'row',
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
      border: true,
      borderStyle: 'rounded',
      borderColor: palette.border,
      backgroundColor: palette.background,
    });
    layout.add(main);
    const sidebar = new ui.BoxRenderable(renderer, {
      width: sidebarWidth,
      flexShrink: 0,
      flexDirection: 'column',
      backgroundColor: palette.background,
      border: ['right'],
      borderColor: palette.border,
      paddingTop: narrowHeight ? 0 : 1,
    });
    main.add(sidebar);
    sidebar.add(
      text('Agents', {
        fg: palette.muted,
        attributes: ui.TextAttributes.BOLD,
        marginLeft: 2,
        marginBottom: narrowHeight ? 0 : 1,
      }),
    );

    const agentList = new ui.ScrollBoxRenderable(renderer, {
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
      scrollX: false,
      scrollY: true,
      contentOptions: {
        rowGap: renderer.height >= 30 ? 1 : 0,
      },
      scrollbarOptions: {
        showArrows: false,
        trackOptions: {
          backgroundColor: palette.background,
          foregroundColor: palette.border,
        },
      },
    });
    sidebar.add(agentList);
    const roomy = renderer.height >= 22 && !compact;
    for (const [index, entry] of view.agents.entries()) {
      const selected = index === agentIndex;
      const button = new ui.BoxRenderable(renderer, {
        width: '100%',
        height: roomy ? 2 : 1,
        flexShrink: 0,
        flexDirection: 'column',
        onMouseDown(event) {
          if (event.button === 0) selectAgent(index);
        },
      });
      const labelRow = new ui.BoxRenderable(renderer, {
        height: 1,
        flexDirection: 'row',
        flexShrink: 0,
      });
      labelRow.add(
        text(selected ? '▎' : ' ', { width: 2, fg: palette.accent }),
      );
      labelRow.add(
        text(entry.label.split(' ')[0], { width: 2, fg: palette[entry.tone] }),
      );
      const navName =
        compact && entry.target === 'claude-3p' ? 'Claude Desktop' : entry.name;
      labelRow.add(
        text(navName, {
          fg: selected ? palette.accent : palette.text,
          attributes: selected ? ui.TextAttributes.BOLD : 0,
          flexGrow: 1,
          flexBasis: 0,
          minWidth: 0,
        }),
      );
      button.add(labelRow);
      if (roomy) {
        const status = entry.label.slice(2);
        const versioned = `${status}${entry.version ? ` · ${entry.version}` : ''}`;
        button.add(
          text(
            displayWidth(versioned) <= sidebarWidth - 5 ? versioned : status,
            {
              fg: palette.muted,
              marginLeft: 4,
            },
          ),
        );
      }
      agentList.add(button);
      if (selected) agentList.scrollChildIntoView(button);
    }
    const content = new ui.BoxRenderable(renderer, {
      flexGrow: 1,
      flexBasis: 0,
      minWidth: 0,
      flexDirection: 'column',
      backgroundColor: palette.background,
      paddingX: gutter,
      paddingTop: narrowHeight ? 0 : 1,
    });
    main.add(content);
    const resultLabel = `${agent.label}${agent.version ? ` · ${agent.version}` : ''}`;
    const inlineResult =
      displayWidth(agent.name) + displayWidth(resultLabel) + 3 <= contentWidth;
    const agentHeader = new ui.BoxRenderable(renderer, {
      height: inlineResult ? 1 : 2,
      flexDirection: inlineResult ? 'row' : 'column',
      justifyContent: 'space-between',
      flexShrink: 0,
    });
    agentHeader.add(text(agent.name, { attributes: ui.TextAttributes.BOLD }));
    agentHeader.add(text(resultLabel, { fg: palette[agent.tone] }));
    content.add(agentHeader);

    const tabs = new ui.BoxRenderable(renderer, {
      height: 2,
      flexDirection: 'row',
      flexShrink: 0,
      marginTop: narrowHeight ? 0 : 1,
    });
    const tabLabels = {
      skills: compact ? 'Skills' : `Skills ${agent.skills.length}`,
      mcp: compact ? 'MCP' : `MCP ${agent.mcp.length}`,
      hooks: compact ? 'Hooks' : `Hooks ${agent.hooks.length}`,
      status: 'Status',
    };
    for (const key of pages) {
      const selected = key === page;
      const button = new ui.BoxRenderable(renderer, {
        flexGrow: 1,
        flexBasis: 0,
        minWidth: 0,
        height: 2,
        border: ['bottom'],
        borderColor: selected ? palette.accent : palette.border,
        borderStyle: 'single',
        borderBottomStyle: selected ? 'heavy' : 'single',
        onMouseDown(event) {
          if (event.button === 0) selectPage(key);
        },
      });
      button.add(
        text(tabLabels[key], {
          fg: selected ? palette.accent : palette.muted,
          textAlign: 'center',
          attributes: selected ? ui.TextAttributes.BOLD : 0,
        }),
      );
      tabs.add(button);
    }
    content.add(tabs);
    scroll = new ui.ScrollBoxRenderable(renderer, {
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
      scrollX: false,
      scrollY: true,
      marginTop: 1,
      scrollbarOptions: {
        showArrows: false,
        trackOptions: {
          backgroundColor: palette.background,
          foregroundColor: palette.border,
        },
      },
    });
    content.add(scroll);

    const line = (value: string, fg = palette.text) => {
      const lines = value
        .split(/\r?\n/)
        .flatMap((part) => wrapTerminalText(terminalText(part), contentWidth));
      scroll?.add(
        text(lines.join('\n'), {
          fg,
          height: lines.length,
          truncate: false,
          wrapMode: 'none',
        }),
      );
    };
    const list = (items: ToolkitStatusView['agents'][number]['skills']) => {
      if (!items.length) line('No items', palette.muted);
      for (const { name, description, dependencies } of items) {
        const width = contentWidth - 3;
        const lines = wrapTerminalText(terminalText(name), width);
        const dependency = dependencyLabel(dependencies);
        const dependencyLines = dependency
          ? wrapTerminalText(terminalText(dependency), width)
          : [];
        const descriptionLines = description
          ? description
              .split(/\r?\n/)
              .flatMap((part) => wrapTerminalText(terminalText(part), width))
          : [];
        const row = new ui.BoxRenderable(renderer, {
          width: '100%',
          height:
            lines.length + descriptionLines.length + dependencyLines.length,
          marginBottom: descriptionLines.length ? 1 : 0,
          flexShrink: 0,
          flexDirection: 'row',
        });
        row.add(text('•', { width: 3, fg: palette.muted }));
        const item = new ui.BoxRenderable(renderer, {
          flexDirection: 'column',
          flexGrow: 1,
          flexBasis: 0,
          minWidth: 0,
        });
        item.add(
          text(lines.join('\n'), {
            height: lines.length,
            truncate: false,
            wrapMode: 'none',
            attributes: descriptionLines.length ? ui.TextAttributes.BOLD : 0,
          }),
        );
        if (dependencyLines.length)
          item.add(
            text(dependencyLines.join('\n'), {
              fg: palette.accent,
              height: dependencyLines.length,
              truncate: false,
              wrapMode: 'none',
            }),
          );
        if (descriptionLines.length)
          item.add(
            text(descriptionLines.join('\n'), {
              fg: palette.muted,
              height: descriptionLines.length,
              truncate: false,
              wrapMode: 'none',
            }),
          );
        row.add(item);
        scroll?.add(row);
      }
    };
    if ((page === 'mcp' || page === 'status') && agent.notionMcp) {
      line(agent.notionMcp, palette.accent);
      line('');
    }
    if (page === 'status') {
      line('Last recorded distribution', palette.muted);
      if (agent.fields.length) {
        line('');
        for (const detail of agent.fields) line(detail);
      }
      if (view.error) {
        line('');
        line(view.error, palette.yellow);
      }
      if (!agent.fields.length && !view.error)
        line('No additional details.', palette.muted);
    } else if (agent.planError) {
      line('Current plan unavailable', palette.muted);
      line(agent.planError, palette.yellow);
    } else if (!view.releaseVersion) {
      line('Package contents unavailable', palette.muted);
      if (view.error) line(view.error, palette.yellow);
    } else {
      const skipped = agent.skipped.filter(({ kind }) =>
        page === 'skills' ? kind === 'skill' : page === 'mcp' && kind === 'mcp',
      );
      line(
        `Current plan · ${view.releaseVersion}${skipped.length ? ` · ${skipped.length} skipped` : ''}`,
        palette.muted,
      );
      if (page === 'mcp' && agent.codeMcp) {
        line(`Work · ${agent.mcp.length}`, palette.accent);
        list(agent.mcp.map((name) => ({ name })));
        line('');
        line(`Code · ${agent.codeMcp.length}`, palette.accent);
        list(agent.codeMcp.map((name) => ({ name })));
      } else if (page === 'skills') {
        list(agent.skills);
      } else {
        list(agent[page].map((name) => ({ name })));
      }
      if (skipped.length) {
        line('');
        line(`Skipped (${skipped.length})`, palette.yellow);
        list(
          skipped.map(({ name, reason }) => ({ name, description: reason })),
        );
      }
    }
    const footer = new ui.BoxRenderable(renderer, {
      height: 1,
      marginTop: narrowHeight ? 0 : 1,
      flexShrink: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
    });
    footer.add(
      text(
        compact
          ? '↑↓ Agent   ←→ Tabs   PgUp/PgDn Scroll'
          : 'Mouse select/scroll   ↑↓ Agent   ←→ Tabs   PgUp/PgDn Scroll',
        { fg: palette.muted },
      ),
    );
    footer.add(
      text('Esc Exit', {
        fg: palette.accent,
        attributes: ui.TextAttributes.BOLD,
      }),
    );
    layout.add(footer);
    renderer.requestRender();
  }

  const onKey = (key: KeyEvent) => {
    if (key.name === 'escape' || (key.ctrl && key.name === 'c')) {
      key.preventDefault();
      renderer.destroy();
    } else if (key.name === 'up' || key.name === 'down') {
      key.preventDefault();
      selectAgent(agentIndex + (key.name === 'up' ? -1 : 1));
    } else if (['left', 'right', 'tab'].includes(key.name)) {
      key.preventDefault();
      const direction = key.name === 'left' || key.shift ? -1 : 1;
      selectPage(
        pages[(pages.indexOf(page) + direction + pages.length) % pages.length],
      );
    } else if (key.name === 'pageup' || key.name === 'pagedown') {
      key.preventDefault();
      scroll?.scrollBy(key.name === 'pageup' ? -1 : 1, 'viewport');
    }
  };
  renderer.keyInput.on('keypress', onKey);
  renderer.on('resize', render);
  render();
  return () => {
    renderer.keyInput.off('keypress', onKey);
    renderer.off('resize', render);
  };
}

export async function showToolkitStatusTui(
  ui: OpenTui,
  view: ToolkitStatusView,
) {
  const renderer = await createTuiRenderer(ui);
  let unmount: (() => void) | undefined;
  try {
    unmount = mountToolkitStatus(ui, renderer, view);
    await renderer.closed;
  } finally {
    unmount?.();
    renderer.destroy();
    await renderer.closed;
  }
}
