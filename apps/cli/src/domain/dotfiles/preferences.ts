import { isDeepStrictEqual } from 'node:util';
import {
  applyEdits,
  type JSONPath,
  modify,
  type ParseError,
  parse,
} from 'jsonc-parser/lib/esm/main.js';
import type { DotfilesSystem } from '../../infra/dotfiles/system';

export function preferences(os: DotfilesSystem['os']) {
  const code = {
    windows: 'AppData/Roaming/Code/User',
    linux: '.config/Code/User',
    darwin: 'Library/Application Support/Code/User',
  }[os];
  return [
    {
      tool: 'visual-studio-code',
      name: `${code}/settings.json`,
      asset: 'vscode/settings.json',
    },
    {
      tool: 'visual-studio-code',
      name: `${code}/keybindings.json`,
      asset: 'vscode/keybindings.json',
    },
    ...(os === 'windows'
      ? [
          {
            tool: 'windows-terminal',
            name: 'AppData/Local/Packages/Microsoft.WindowsTerminal_8wekyb3d8bbwe/LocalState/settings.json',
            asset: 'windows-terminal.json',
          },
        ]
      : []),
  ];
}

type ObjectValue = Record<string, unknown>;
function object(v: unknown): v is ObjectValue {
  return !!v && !Array.isArray(v) && typeof v === 'object';
}
function read(text: string) {
  const errors: ParseError[] = [];
  const result: unknown = parse(text.replace(/^\uFEFF/, ''), errors, {
    allowTrailingComma: true,
  });
  if (errors.length)
    throw new Error('Invalid JSONC preferences. Fix syntax before syncing.');
  return result;
}
const identities = ['command', 'id', 'source', 'name'];

// Only paths in the reviewed repository file participate in either direction.
// Match array entries by stable identity, never by the order of local profiles.
export function projectPreferences(raw: string | undefined, template: string) {
  const shape: unknown = JSON.parse(template);
  if (!object(shape) && !Array.isArray(shape))
    throw new Error('Expected preference object or array.');
  const initial = raw ?? (Array.isArray(shape) ? '[]\n' : '{}\n');
  const current = read(initial);
  const edits: { path: JSONPath; value: unknown }[] = [];
  function project(
    model: unknown,
    local: unknown,
    path: JSONPath,
    fillMissing = false,
  ): unknown {
    if (local === undefined) {
      if (fillMissing) return model;
      edits.push({ path, value: model });
      return undefined;
    }
    if (Array.isArray(model)) {
      if (!Array.isArray(local))
        throw new Error('Expected a preferences array.');
      const result: unknown[] = [];
      let next = local.length;
      for (const item of model) {
        const key = identities.find((k) => typeof item?.[k] === 'string');
        if (!key) throw new Error('Missing preference identity.');
        const indices = local.flatMap((entry, i) =>
          entry?.[key] === item[key] ? [i] : [],
        );
        if (indices.length > 1)
          throw new Error(
            `Ambiguous ${key} in preferences. Review duplicates.`,
          );
        const index = indices[0] ?? next++;
        const value = project(
          item,
          local[index],
          [...path, index],
          fillMissing,
        );
        if (value !== undefined) result.push(value);
      }
      return result;
    }
    if (object(model)) {
      if (!object(local)) throw new Error('Expected a preferences object.');
      const entries = Object.entries(model).map(([key, value]) => {
        if (['__proto__', 'prototype', 'constructor'].includes(key))
          throw new Error('Invalid preference key.');
        return [
          key,
          project(
            value,
            Object.hasOwn(local, key) ? local[key] : undefined,
            [...path, key],
            fillMissing,
          ),
        ];
      });
      return Object.fromEntries(entries);
    }
    if (object(local) || Array.isArray(local))
      throw new Error('Unexpected structured local setting.');
    if (!fillMissing && !isDeepStrictEqual(local, model))
      edits.push({ path, value: model });
    return local;
  }
  const local = project(shape, current, []);
  return {
    local: `${JSON.stringify(local, null, 2)}\n`,
    importable: `${JSON.stringify(project(shape, current, [], true), null, 2)}\n`,
    rendered: `${JSON.stringify(shape, null, 2)}\n`,
    changed: edits.length > 0,
    apply() {
      let output = initial.replace(/^\uFEFF/, '');
      const formattingOptions = {
        insertSpaces: true,
        tabSize: 2,
        eol: initial.includes('\r\n') ? '\r\n' : '\n',
      };
      for (const change of edits) {
        output = applyEdits(
          output,
          modify(output, change.path, change.value, { formattingOptions }),
        );
      }
      const result = (initial.startsWith('\uFEFF') ? '\uFEFF' : '') + output;
      if (projectPreferences(result, template).changed)
        throw new Error('Could not verify merged preferences.');
      return result;
    },
  };
}

// A draft can change values, but cannot introduce host-only paths or drop managed entries.
export function validatePreferences(content: string, template: string) {
  const view = projectPreferences(content, template);
  if (
    !isDeepStrictEqual(JSON.parse(content), JSON.parse(view.local)) ||
    !isDeepStrictEqual(
      JSON.parse(projectPreferences(template, content).local),
      JSON.parse(template),
    )
  )
    throw new Error(
      'Keep the same managed keys and profile identities in the draft.',
    );
}
