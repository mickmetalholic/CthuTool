import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isMap, isSeq, parseDocument } from 'yaml';
import { type ToolkitPlan, toolkitRecord } from '../domain/cthuagent';
import { toolkitMissing, writeToolkitFile } from './cthuagent-files';

const eventPath = ['hooks', 'pre_llm_call'];

function quotePosixArg(value: string) {
  return `'${value.replaceAll("'", "'\"'\"'")}'`;
}

function quoteHookPath(value: string) {
  return process.platform === 'win32' ? `"${value}"` : quotePosixArg(value);
}

export async function configureHermesToolkitHooks(plan: ToolkitPlan) {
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
    if (!plan.hooks.length) return;
  }

  const document = parseDocument(original);
  if (
    document.errors.length ||
    (document.contents && !isMap(document.contents))
  )
    throw new Error(
      `Review the Hermes profile YAML before updating CthuAgent hooks: ${configPath}`,
    );

  const root = document.get('hooks', true);
  const entries = document.getIn(eventPath, true);
  if (
    (root !== undefined && !isMap(root)) ||
    (entries !== undefined && !isSeq(entries))
  )
    throw new Error(
      `Review hooks.pre_llm_call in the Hermes profile: ${configPath}`,
    );

  const hooksDirectory = join(plan.destination, 'hooks');
  const normalized = hooksDirectory.replaceAll('\\', '/');
  const previousDirectory = join(
    dirname(plan.destination),
    'cthu-ai-toolkit',
    'hooks',
  ).replaceAll('\\', '/');
  const pathPrefix = process.platform === 'win32' ? normalized : hooksDirectory;
  // Hermes on Windows splits a quoted token from any suffix after its quote.
  const commandPrefix = `node ${quoteHookPath(`${pathPrefix}/`).slice(0, -1)}`;
  const endQuote = process.platform === 'win32' ? '"' : "'";
  const legacyPrefix = `node ${quotePosixArg(normalized)}/`;
  const desired = new Map(
    plan.hooks.map(({ entry }) => {
      const relativeEntry = entry.slice('hooks/'.length);
      return [relativeEntry, `${commandPrefix}${relativeEntry}${endQuote}`];
    }),
  );
  let changed = false;
  if (isSeq(entries)) {
    for (let index = 0; index < entries.items.length; ) {
      const item = entries.get(index);
      const command = isMap(item)
        ? item.get('command')
        : toolkitRecord(item)?.command;
      // Migrate only CHC's previous language coach command, preserving user hooks.
      const oldPath = `${previousDirectory}/language-coach/hermes.mjs`;
      const oldCoach =
        command === `node ${quoteHookPath(oldPath)}` ||
        command ===
          `node ${quotePosixArg(previousDirectory)}/language-coach/hermes.mjs`;
      const relativeEntry = oldCoach
        ? 'language-coach/hermes.mjs'
        : typeof command === 'string' &&
            command.startsWith(commandPrefix) &&
            command.endsWith(endQuote)
          ? command.slice(commandPrefix.length, -1)
          : typeof command === 'string' && command.startsWith(legacyPrefix)
            ? command.slice(legacyPrefix.length)
            : '';
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\/hermes\.mjs$/.test(relativeEntry)) {
        index++;
        continue;
      }
      const replacement = desired.get(relativeEntry);
      if (replacement && isMap(item)) {
        if (command !== replacement) {
          item.set('command', replacement);
          changed = true;
        }
        desired.delete(relativeEntry);
        index++;
      } else {
        entries.delete(index);
        changed = true;
      }
    }
  }

  for (const command of desired.values()) {
    const entry = { command, timeout: 5 };
    if (document.hasIn(eventPath)) document.addIn(eventPath, entry);
    else document.setIn(eventPath, [entry]);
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
}
