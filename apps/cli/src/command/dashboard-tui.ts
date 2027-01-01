import type {
  BoxRenderable,
  CliRenderer,
  DiffRenderable,
  KeyEvent,
  ScrollBoxRenderable,
  TextOptions,
  TextRenderable,
} from '@opentui/core';
import { loadOpenTui } from '../infra/opentui-runtime';
import type { CliContext } from '../runtime/cli-context';
import { processOutput } from '../runtime/output';
import {
  displayWidth,
  terminalText,
  truncateTerminalText,
  wrapTerminalText,
} from '../runtime/terminal-text';
import {
  canUseTui,
  createTuiRenderer,
  type OpenTui,
  tuiPalette,
} from '../runtime/terminal-ui';

export type DashboardTone =
  | 'text'
  | 'muted'
  | 'accent'
  | 'green'
  | 'yellow'
  | 'red'
  | 'dim'
  | 'cyan';
export type DashboardLine = { text: string; tone?: DashboardTone };
export type DashboardAction = { id: string; label: string };
export type DashboardRow = {
  diff?: import('./file-diff').DiffPreview;
  secondDiff?: import('./file-diff').DiffPreview;
  arrows?: { left: DashboardAction; right: DashboardAction };
  id: string;
  label: string;
  value?: string;
  heading?: string;
  valueSource?: string;
  valueTone?: DashboardTone;
  valueSourceTone?: DashboardTone;
  tone?: DashboardTone;
  marker?: string;
  loading?: boolean;
  lines: DashboardLine[];
  actions?: DashboardAction[];
};
export type DashboardSection = {
  wrapValues?: boolean;
  id: string;
  label: string;
  marker?: string;
  loading?: boolean;
  tone?: DashboardTone;
  subtitle?: string;
  rows: DashboardRow[];
};
export type DashboardView = {
  shortcuts?: Record<string, DashboardAction>;
  hint?: string;
  diffNavigation?: boolean;
  title: string;
  subtitle?: string;
  summary?: DashboardLine[];
  sections: DashboardSection[];
  busy?: boolean;
  skipWait?: () => void;
  detailsOnly?: boolean;
  wrapValues?: boolean;
  notice?: string;
};
type ActionHandler = (
  action: DashboardAction,
  row: DashboardRow,
) => void | Promise<void>;

export function mountDashboard(
  ui: OpenTui,
  renderer: CliRenderer,
  initial: DashboardView,
  onAction?: ActionHandler,
) {
  const palette = tuiPalette(ui);
  let view = initial;
  let groupId: string | undefined = view.sections[0]?.id;
  let rowId: string | undefined = view.sections[0]?.rows[0]?.id;
  let layout: BoxRenderable | undefined;
  let detailScroll: ScrollBoxRenderable | undefined;
  let rowScroll: ScrollBoxRenderable | undefined;
  const activeDiffs: DiffRenderable[] = [];
  let renderedPatch: string | undefined;
  let renderedSecondPatch: string | undefined;
  let actionRunning = false;
  let follow = true;
  let focus: 'groups' | 'items' = 'groups';
  let renderedGroup: string | undefined;
  let renderedRow: string | undefined;
  let renderedNotice: string | undefined;
  let busyText: TextRenderable | undefined;
  let loadingMarkers: TextRenderable[] = [];
  let animation: ReturnType<typeof setInterval> | undefined;
  let frame = 0;
  const frames = ['·', '✢', '✣', '✶', '✻', '✽', '✻', '✶', '✣', '✢'];
  const busyLabel = () => (view.skipWait ? 'Esc Skip wait' : 'Working…');
  function syncAnimation() {
    if (!view.busy && animation) {
      clearInterval(animation);
      animation = undefined;
    } else if (view.busy && !animation) {
      animation = setInterval(() => {
        if (renderer.isDestroyed) return;
        frame = (frame + 1) % frames.length;
        if (busyText) busyText.content = `${frames[frame]} ${busyLabel()}`;
        renderer.requestRender();
        for (const marker of loadingMarkers) marker.content = frames[frame];
      }, 120);
      animation.unref();
    }
  }

  const text = (value: string, options: Omit<TextOptions, 'content'> = {}) =>
    new ui.TextRenderable(renderer, {
      content: terminalText(value),
      fg: palette.text,
      height: 1,
      flexShrink: 0,
      truncate: true,
      selectable: false,
      ...options,
    });
  const section = () => view.sections.find(({ id }) => id === groupId);
  const selectedRow = () => section()?.rows.find(({ id }) => id === rowId);
  function selectGroup(id: string) {
    if (actionRunning) return;
    const group = view.sections.find((entry) => entry.id === id);
    if (!group) return;
    follow = false;
    const sameGroup = groupId === id;
    const sameFocus = focus === 'groups';
    focus = 'groups';
    if (sameGroup && sameFocus) return;
    groupId = id;
    if (!sameGroup && view.wrapValues) view = { ...view, notice: undefined };
    if (!sameGroup || !group.rows.some((row) => row.id === rowId))
      rowId = group.rows[0]?.id;
    render();
  }
  function selectRow(id: string) {
    if (actionRunning) return;
    if (id === rowId && focus === 'items') return;
    if (id !== rowId && view.wrapValues) view = { ...view, notice: undefined };
    focus = 'items';
    rowId = id;
    render();
  }
  function focusItems() {
    if (rowId) selectRow(rowId);
  }
  function action(selected: DashboardAction, row: DashboardRow) {
    if (!onAction || view.busy || actionRunning) return;
    focus = 'items';
    actionRunning = true;
    render();
    void Promise.resolve()
      .then(() => onAction(selected, row))
      .catch((error) => {
        view = {
          ...view,
          notice: error instanceof Error ? error.message : String(error),
        };
      })
      .finally(() => {
        actionRunning = false;
        if (!renderer.isDestroyed) render();
      });
  }
  function render() {
    loadingMarkers = [];
    const detailOffset =
      groupId === renderedGroup &&
      rowId === renderedRow &&
      view.notice === renderedNotice &&
      selectedRow()?.diff?.patch === renderedPatch &&
      selectedRow()?.secondDiff?.patch === renderedSecondPatch
        ? (detailScroll?.scrollTop ?? 0)
        : 0;
    renderedGroup = groupId;
    renderedRow = rowId;
    renderedNotice = view.notice;
    renderedPatch = selectedRow()?.diff?.patch;
    renderedSecondPatch = selectedRow()?.secondDiff?.patch;
    layout?.destroyRecursively();
    activeDiffs.length = 0;
    detailScroll = undefined;
    rowScroll = undefined;
    const compact = renderer.width < 76;
    const spacious = renderer.height >= 30;
    const tall = renderer.height >= 24;
    const sidebarWidth = compact
      ? 22
      : renderer.width < 100
        ? 25
        : renderer.width < 120
          ? 28
          : 30;
    const inset = renderer.width < 100 ? 1 : 2;
    const width = Math.max(
      10,
      renderer.width - sidebarWidth - 4 - inset * 2 - 2,
    );
    const group = section();
    const row = selectedRow();
    const showDetails = view.detailsOnly || focus === 'items';
    layout = new ui.BoxRenderable(renderer, {
      width: '100%',
      height: '100%',
      flexDirection: 'column',
      paddingX: 1,
      backgroundColor: palette.background,
    });
    renderer.root.add(layout);
    const header = new ui.BoxRenderable(renderer, {
      height: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexShrink: 0,
      marginTop: spacious ? 1 : 0,
    });
    header.add(text(view.title, { attributes: ui.TextAttributes.BOLD }));
    if (view.subtitle) header.add(text(view.subtitle, { fg: palette.muted }));
    layout.add(header);
    if (renderer.width < 54 || renderer.height < 13) {
      layout.add(
        text('Enlarge terminal to continue · Esc Exit', { fg: palette.muted }),
      );
      renderer.requestRender();
      return;
    }
    if (view.summary?.length) {
      let summaryRows = 1;
      let used = 0;
      for (const line of view.summary) {
        const cells = displayWidth(terminalText(line.text));
        if (used && used + 2 + cells > renderer.width - 2) {
          summaryRows++;
          used = 0;
        }
        used += (used ? 2 : 0) + cells;
      }
      const summary = new ui.BoxRenderable(renderer, {
        height: summaryRows,
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 2,
        flexShrink: 0,
        marginBottom: tall ? 1 : 0,
      });
      for (const line of view.summary)
        summary.add(text(line.text, { fg: palette[line.tone ?? 'muted'] }));
      layout.add(summary);
    }
    const main = new ui.BoxRenderable(renderer, {
      flexDirection: 'row',
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
      backgroundColor: palette.background,
      border: true,
      borderStyle: 'rounded',
      borderColor: palette.border,
    });
    layout.add(main);
    const sidebar = new ui.BoxRenderable(renderer, {
      width: sidebarWidth,
      flexShrink: 0,
      flexDirection: 'column',
      paddingTop: tall ? 1 : 0,
      border: ['right'],
      borderColor: palette.border,
      backgroundColor: palette.background,
    });
    main.add(sidebar);
    sidebar.add(
      text(view.detailsOnly ? 'Agents' : 'Groups', {
        fg: focus === 'groups' ? palette.accent : palette.muted,
        marginLeft: 2,
        marginBottom: tall ? 1 : 0,
      }),
    );
    const showSubtitles =
      !compact &&
      renderer.height >= 24 &&
      view.sections.some((entry) => entry.subtitle);
    const nav = new ui.ScrollBoxRenderable(renderer, {
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
      scrollX: false,
      scrollY: true,
      contentOptions: { rowGap: spacious || (tall && !showSubtitles) ? 1 : 0 },
      scrollbarOptions: {
        showArrows: false,
        trackOptions: {
          backgroundColor: palette.background,
          foregroundColor: palette.border,
        },
      },
    });
    sidebar.add(nav);
    for (const entry of view.sections) {
      const active = entry.id === groupId;
      const focused = active && focus === 'groups';
      const button = new ui.BoxRenderable(renderer, {
        height: showSubtitles && entry.subtitle ? 2 : 1,
        width: '100%',
        flexDirection: 'column',
        flexShrink: 0,
        onMouseDown(event) {
          if (event.button === 0) selectGroup(entry.id);
        },
      });
      const label = new ui.BoxRenderable(renderer, {
        height: 1,
        flexShrink: 0,
        flexDirection: 'row',
      });
      label.add(
        text(focused ? '▎' : active ? '›' : ' ', {
          width: 2,
          fg: focused ? palette.accent : palette.muted,
        }),
      );
      const groupMarker = text(
        entry.loading ? frames[frame] : (entry.marker ?? ' '),
        {
          width: 2,
          fg: palette[entry.tone ?? 'muted'],
        },
      );
      if (entry.loading) loadingMarkers.push(groupMarker);
      label.add(groupMarker);
      label.add(
        text(entry.label, {
          flexGrow: 1,
          flexBasis: 0,
          minWidth: 0,
          fg: focused ? palette.accent : palette.text,
          attributes: active ? ui.TextAttributes.BOLD : 0,
        }),
      );
      button.add(label);
      if (showSubtitles && entry.subtitle)
        button.add(
          text(entry.subtitle, {
            marginLeft: 4,
            fg: palette[entry.tone ?? 'muted'],
          }),
        );
      nav.add(button);
      if (active) nav.scrollChildIntoView(button);
    }
    const content = new ui.BoxRenderable(renderer, {
      flexGrow: 1,
      flexBasis: 0,
      minWidth: 0,
      flexDirection: 'column',
      paddingX: inset,
      paddingTop: tall ? 1 : 0,
      backgroundColor: palette.background,
    });
    main.add(content);
    content.add(
      text(group?.label ?? 'Overview', {
        attributes: ui.TextAttributes.BOLD,
        fg: focus === 'items' ? palette.accent : palette.text,
      }),
    );
    let showValueInDetails = false;
    if (!view.detailsOnly && group?.rows.length) {
      // Settings are short lists of long, structured values. Keep the complete
      // value on its own wrapped lines and reserve the header for its source.
      const wrapValues = group.wrapValues ?? view.wrapValues;
      const sourceWidth = wrapValues
        ? Math.min(
            12,
            Math.max(
              0,
              ...group.rows.map((entry) =>
                displayWidth(terminalText(entry.valueSource ?? '')),
              ),
            ),
          )
        : 0;
      const settingNameWidth = Math.max(
        4,
        width - 4 - (sourceWidth ? sourceWidth + 1 : 0),
      );
      const settingRows = wrapValues
        ? group.rows.map((entry) => ({
            heading: entry.heading
              ? wrapTerminalText(terminalText(entry.heading), width - 2)
              : [],
            label: wrapTerminalText(
              terminalText(entry.label),
              settingNameWidth,
            ),
            value: wrapTerminalText(terminalText(entry.value ?? ''), width - 4),
          }))
        : undefined;
      const rowGap = settingRows && spacious ? 1 : 0;
      const totalHeight = settingRows
        ? settingRows.reduce(
            (sum, entry) =>
              sum +
              entry.heading.length +
              entry.label.length +
              entry.value.length,
            0,
          ) +
          (settingRows.length - 1) * rowGap
        : group.rows.length;
      const rowsHeight = Math.min(
        totalHeight,
        Math.max(
          2,
          Math.floor(
            (renderer.height - (tall ? 9 : 7)) * (settingRows ? 0.7 : 0.4),
          ),
        ),
      );
      const selectedSetting =
        settingRows?.[group.rows.findIndex((entry) => entry.id === rowId)];
      // Extremely long values can exceed the list's viewport. Also expose
      // those values in the detail pane, whose scroll is keyboard-accessible.
      showValueInDetails = Boolean(
        selectedSetting &&
          selectedSetting.heading.length +
            selectedSetting.label.length +
            selectedSetting.value.length >
            rowsHeight,
      );
      const list = new ui.ScrollBoxRenderable(renderer, {
        ...(showDetails
          ? { height: rowsHeight, flexShrink: 0 }
          : { flexGrow: 1, flexBasis: 0, minHeight: 0 }),
        scrollX: false,
        scrollY: true,
        contentOptions: { rowGap },
        marginTop: tall ? 1 : 0,
        scrollbarOptions: {
          showArrows: false,
          trackOptions: {
            backgroundColor: palette.background,
            foregroundColor: palette.border,
          },
        },
      });
      rowScroll = list;
      content.add(list);
      const largestValue = Math.max(
        0,
        ...group.rows.map((entry) =>
          displayWidth(
            terminalText(
              [entry.value, entry.valueSource].filter(Boolean).join(' · '),
            ),
          ),
        ),
      );
      const valueWidth =
        !settingRows && largestValue && !compact
          ? Math.min(largestValue, Math.max(8, Math.floor(width * 0.36)))
          : 0;
      const nameWidth = Math.max(
        4,
        width - 4 - (valueWidth ? valueWidth + 1 : 0),
      );
      for (const [index, entry] of group.rows.entries()) {
        const active = focus === 'items' && entry.id === rowId;
        const setting = settingRows?.[index];
        const button = new ui.BoxRenderable(renderer, {
          height: setting
            ? setting.heading.length +
              setting.label.length +
              setting.value.length
            : 1,
          width: '100%',
          flexDirection: setting ? 'column' : 'row',
          flexShrink: 0,
          onMouseDown(event) {
            if (event.button === 0) selectRow(entry.id);
          },
        });
        if (setting?.heading.length)
          for (const line of setting.heading)
            button.add(
              text(line, {
                fg: palette.accent,
                attributes: ui.TextAttributes.BOLD,
                marginLeft: 2,
              }),
            );
        const heading = setting
          ? new ui.BoxRenderable(renderer, {
              height: setting.label.length,
              flexShrink: 0,
              flexDirection: 'row',
            })
          : button;
        heading.add(
          text(active ? '▎' : ' ', {
            width: 2,
            fg: active ? palette.accent : palette.muted,
          }),
        );
        const marker = text(
          entry.loading ? frames[frame] : (entry.marker ?? ' '),
          {
            width: 2,
            fg: palette[entry.tone ?? 'muted'],
          },
        );
        if (entry.loading) loadingMarkers.push(marker);
        heading.add(marker);
        if (setting) {
          heading.add(
            new ui.TextRenderable(renderer, {
              content: setting.label.join('\n'),
              width: settingNameWidth,
              height: setting.label.length,
              flexShrink: 0,
              selectable: false,
              truncate: false,
              wrapMode: 'none',
              fg: active ? palette.accent : palette.text,
              attributes: active ? ui.TextAttributes.BOLD : 0,
            }),
          );
          if (sourceWidth)
            heading.add(
              text(entry.valueSource ?? '', {
                width: sourceWidth,
                marginLeft: 1,
                textAlign: 'right',
                fg: palette[entry.valueSourceTone ?? entry.tone ?? 'muted'],
              }),
            );
          button.add(heading);
          button.add(
            new ui.TextRenderable(renderer, {
              content: setting.value.join('\n'),
              width: width - 4,
              marginLeft: 4,
              height: setting.value.length,
              flexShrink: 0,
              selectable: false,
              truncate: false,
              wrapMode: 'none',
              fg: palette[entry.valueTone ?? entry.tone ?? 'text'],
            }),
          );
        } else {
          heading.add(
            text(truncateTerminalText(terminalText(entry.label), nameWidth), {
              width: nameWidth,
              fg: active ? palette.accent : palette.text,
              attributes: active ? ui.TextAttributes.BOLD : 0,
            }),
          );
        }
        if (!setting && valueWidth) {
          const value = terminalText(entry.value ?? '');
          const source = terminalText(entry.valueSource ?? '');
          const available =
            valueWidth - (source ? displayWidth(source) + 3 : 0);
          const preview =
            source && available < Math.min(10, displayWidth(value))
              ? source
              : [truncateTerminalText(value, available), source]
                  .filter(Boolean)
                  .join(' · ');
          button.add(
            text(truncateTerminalText(preview, valueWidth), {
              fg: palette[entry.valueTone ?? entry.tone ?? 'muted'],
              width: valueWidth,
              textAlign: 'right',
              marginLeft: 1,
            }),
          );
        }
        list.add(button);
        if (active) list.scrollChildIntoView(button);
      }
    }
    if (showDetails) {
      const detail = new ui.ScrollBoxRenderable(renderer, {
        flexGrow: 1,
        flexBasis: 0,
        minHeight: 0,
        scrollX: false,
        scrollY: true,
        marginTop: spacious ? 1 : 0,
        border: ['top'],
        borderColor: palette.border,
        paddingTop: spacious ? 1 : 0,
        scrollbarOptions: {
          showArrows: false,
          trackOptions: {
            backgroundColor: palette.background,
            foregroundColor: palette.border,
          },
        },
      });
      detailScroll = detail;
      content.add(detail);
      const addLine = (line: DashboardLine) => {
        const lines = line.text
          .split(/\r?\n/)
          .flatMap((part) => wrapTerminalText(terminalText(part), width));
        detail.add(
          new ui.TextRenderable(renderer, {
            content: lines.join('\n'),
            fg: palette[line.tone ?? 'text'],
            height: lines.length,
            flexShrink: 0,
            selectable: false,
            wrapMode: 'none',
          }),
        );
      };
      if (row) {
        if (!view.detailsOnly && !(group?.wrapValues ?? view.wrapValues))
          addLine({ text: row.label, tone: 'accent' });
        if (view.notice) addLine({ text: view.notice, tone: 'yellow' });
        if (showValueInDetails && row.value !== undefined)
          addLine({ text: row.value, tone: row.tone });
        for (const line of row.lines) addLine(line);
        for (const data of [row.diff, row.secondDiff]) {
          if (!data) continue;
          const sideBySide = data.mode !== 'unified' && renderer.width >= 124;
          const mode = sideBySide ? 'split' : 'unified';
          const stats = `+${data.added}  −${data.removed}   ·   ${data.hunks}${data.hunks === 1 ? ' hunk' : ' hunks'}`;
          const heading = new ui.BoxRenderable(renderer, {
            height: 1,
            flexShrink: 0,
            flexDirection: 'row',
            marginTop: 1,
          });
          const size = sideBySide ? Math.floor(width / 2) : width;
          heading.add(
            text(
              sideBySide ? `− ${data.from}` : `− ${data.from}  /  + ${data.to}`,
              {
                width: size,
                fg: sideBySide ? palette.red : palette.text,
                attributes: ui.TextAttributes.BOLD,
              },
            ),
          );
          if (sideBySide)
            heading.add(
              text(`+ ${data.to}`, {
                width: size,
                fg: palette.green,
                attributes: ui.TextAttributes.BOLD,
              }),
            );
          detail.add(text(`${stats}   ·   ${mode}`, { fg: palette.muted }));
          detail.add(heading);
          const activeDiff = new ui.DiffRenderable(renderer, {
            diff: data.patch,
            view: mode,
            width: '100%',
            flexShrink: 0,
            wrapMode: 'char',
            showLineNumbers: true,
            lineNumberFg: palette.muted,
            lineNumberBg: palette.background,
            addedSignColor: palette.green,
            removedSignColor: palette.red,
            addedBg: '#133b2d',
            removedBg: '#47242c',
            addedLineNumberBg: '#184833',
            removedLineNumberBg: '#532831',
            contextBg: palette.background,
            contextContentBg: palette.background,
            fg: palette.text,
          });
          activeDiffs.push(activeDiff);
          detail.add(activeDiff);
        }
      } else {
        addLine({ text: view.notice ?? 'No items', tone: 'muted' });
      }
      if (detailOffset) detail.scrollTo(detailOffset);
      if (row?.actions?.length && !view.busy && onAction) {
        const buttons = new ui.BoxRenderable(renderer, {
          height: 1,
          flexShrink: 0,
          flexDirection: 'row',
          columnGap: 2,
          marginTop: spacious ? 1 : 0,
        });
        for (const entry of row.actions) {
          buttons.add(
            text(`[ ${entry.label} ]`, {
              fg: palette.accent,
              attributes: ui.TextAttributes.BOLD,
              onMouseDown(event) {
                if (event.button === 0) action(entry, row);
              },
            }),
          );
        }
        content.add(buttons);
      }
    } else if (!group?.rows.length) {
      content.add(
        text(view.notice ?? 'No items', {
          fg: palette.muted,
          marginTop: tall ? 1 : 0,
        }),
      );
    }
    const footer = new ui.BoxRenderable(renderer, {
      height: 1,
      flexShrink: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: tall ? 1 : 0,
    });
    footer.add(
      text(
        view.diffNavigation
          ? compact
            ? 'Tab Pane'
            : focus === 'groups'
              ? '↑↓ Groups   Tab Files'
              : '↑↓ Items   Tab Groups   PgUp/PgDn'
          : view.detailsOnly
            ? '↑↓ Agents   Wheel Scroll'
            : compact
              ? `↑↓ ${focus === 'groups' ? 'Groups' : 'Items'}   ←→ Pane`
              : `↑↓ ${focus === 'groups' ? 'Groups' : 'Items'}   ←→ / Tab Pane   PgUp/PgDn Scroll`,
        { fg: palette.muted },
      ),
    );
    const editingFile =
      view.diffNavigation &&
      focus === 'items' &&
      row?.actions?.some((entry) => entry.id === 'edit');
    const footerStatus = text(
      view.busy || actionRunning
        ? `${frames[frame]} ${busyLabel()}`
        : editingFile
          ? [
              row?.arrows && '←→ Choice',
              renderer.width < 88 ? 'Space ☑' : 'Space Toggle',
              'M Edit',
              'A Review',
              renderer.width >= 118 && 'D Diff   N/P Hunk   Esc Exit',
            ]
              .filter(Boolean)
              .join('   ')
          : view.diffNavigation && renderer.width < 94
            ? 'A Review   R Refresh   Esc Exit'
            : (view.hint ??
              (!view.detailsOnly && focus === 'groups' && row
                ? 'Enter Select   Esc Exit'
                : row?.actions?.length
                  ? row.actions.some((entry) => entry.id === 'unset')
                    ? 'Enter Edit  R Reset  Esc Exit'
                    : 'Enter Edit   Esc Exit'
                  : 'Esc Exit')),
      { fg: palette.accent },
    );
    busyText = view.busy ? footerStatus : undefined;
    footer.add(footerStatus);
    layout.add(footer);
    renderer.requestRender();
  }
  const onKey = (key: KeyEvent) => {
    if (actionRunning) return;
    if (key.name === 'escape' || (key.ctrl && key.name === 'c')) {
      key.preventDefault();
      if (view.busy) view.skipWait?.();
      else renderer.destroy();
      return;
    }
    const current = selectedRow();
    if (
      !key.ctrl &&
      !key.meta &&
      !view.busy &&
      activeDiffs.length &&
      detailScroll &&
      ['n', 'p'].includes(key.name)
    ) {
      key.preventDefault();
      const scroll = detailScroll;
      const offsets = activeDiffs.flatMap((diff) => {
        const origin = diff.y - scroll.y + scroll.scrollTop - 1;
        return diff.getHunkRowOffsets().map((h) => h + origin);
      });
      const next =
        key.name === 'n'
          ? offsets.find((h) => h > scroll.scrollTop + 1)
          : offsets.reverse().find((h) => h < scroll.scrollTop - 1);
      if (next !== undefined) scroll.scrollTo(Math.max(0, next));
      return;
    }
    const horizontal =
      focus === 'items' && (key.name === 'left' || key.name === 'right')
        ? current?.arrows?.[key.name]
        : undefined;
    const shortcut =
      key.ctrl || key.meta
        ? undefined
        : (horizontal ?? view.shortcuts?.[key.name]);
    if (
      shortcut &&
      current &&
      !view.busy &&
      (!['space', 'd', 'm', 't'].includes(key.name) || focus === 'items')
    ) {
      key.preventDefault();
      action(shortcut, current);
      return;
    }
    if (key.name === 'pageup' || key.name === 'pagedown') {
      key.preventDefault();
      (detailScroll ?? rowScroll)?.scrollBy(
        key.name === 'pageup' ? -1 : 1,
        'viewport',
      );
      return;
    }
    if (!view.detailsOnly && ['left', 'right', 'tab'].includes(key.name)) {
      key.preventDefault();
      if (key.name === 'left' || (key.name === 'tab' && focus === 'items')) {
        if (groupId) selectGroup(groupId);
      } else if (key.name === 'right' || key.name === 'tab') focusItems();
      return;
    }
    const direction =
      key.name === 'up' || key.name === 'left' || key.shift ? -1 : 1;
    if (
      ['up', 'down'].includes(key.name) ||
      (view.detailsOnly && ['left', 'right', 'tab'].includes(key.name))
    ) {
      key.preventDefault();
      if (focus === 'groups' || view.detailsOnly) {
        const index = view.sections.findIndex(({ id }) => id === groupId);
        const next =
          view.sections[
            (index + direction + view.sections.length) % view.sections.length
          ];
        if (next) selectGroup(next.id);
      } else {
        const rows = section()?.rows ?? [];
        const index = rows.findIndex(({ id }) => id === rowId);
        const next = rows[(index + direction + rows.length) % rows.length];
        if (next) selectRow(next.id);
      }
    } else if (key.name === 'return' || key.name === 'enter') {
      key.preventDefault();
      if (view.detailsOnly) return;
      if (focus === 'groups') {
        focusItems();
        return;
      }
      const row = selectedRow();
      if (row?.actions?.[0]) action(row.actions[0], row);
    } else if (key.name === 'r' && focus === 'items') {
      const row = selectedRow();
      const reset = row?.actions?.find((entry) => entry.id === 'unset');
      if (row && reset) {
        key.preventDefault();
        action(reset, row);
      }
    }
  };
  renderer.keyInput.on('keypress', onKey);
  renderer.on('resize', render);
  render();
  syncAnimation();
  return {
    update(next: DashboardView, activeGroup?: string) {
      view = next;
      syncAnimation();
      if (activeGroup && follow) groupId = activeGroup;
      if (!section()) groupId = view.sections[0]?.id;
      if (!selectedRow()) rowId = section()?.rows[0]?.id;
      if (view.detailsOnly || !rowId) focus = 'groups';
      render();
    },
    unmount() {
      if (animation) clearInterval(animation);
      renderer.keyInput.off('keypress', onKey);
      renderer.off('resize', render);
    },
  };
}

export async function openDashboard(
  context: CliContext,
  view: DashboardView,
  onAction?: ActionHandler,
  allowRuntimeInstall = true,
) {
  if (!canUseTui(context, !view.wrapValues)) return undefined;
  let renderer: CliRenderer | undefined;
  try {
    const ui = await loadOpenTui(allowRuntimeInstall);
    renderer = await createTuiRenderer(ui);
    const active = renderer;
    const mounted = mountDashboard(ui, active, view, onAction);
    return {
      ui,
      update(next: DashboardView, activeGroup?: string) {
        if (active.isDestroyed) return false;
        try {
          mounted.update(next, activeGroup);
          return true;
        } catch {
          mounted.unmount();
          active.destroy();
          return false;
        }
      },
      renderer: active,
      async wait() {
        try {
          await active.closed;
        } finally {
          mounted.unmount();
        }
      },
      async close() {
        mounted.unmount();
        active.destroy();
        await active.closed;
      },
    };
  } catch (error) {
    renderer?.destroy();
    if (renderer) await renderer.closed;
    processOutput.stderr.write(
      `Interactive view unavailable: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    return undefined;
  }
}
