import { lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parse } from 'yaml';
import {
  chcConfigPath,
  defaultAnkiLocalUrl,
  obsidianVaultKey,
  readAnkiLocalUrl,
  readConfig,
  readObsidianVault,
  toolkitGatewayUrl,
} from './chc-config-store';
import {
  resolveToolkitSkills,
  type SkillDependencies,
  type SkippedComponent,
} from './cthuagent-dependencies';
import { type LogseqServer, localGraph, logseqServers } from './logseq-mcp';
import { locateVault } from './obsidian-vault';

export const toolkitId = 'cthuagent';
export const toolkitName = 'CthuAgent';
export const webToolkitPluginId =
  'plugin_asdk_app_6b33dc9e6a3881918522f6ef730488da';
export const webToolkitName = 'dev-6b33dc9e6a3881918522f6ef730488da';
export const toolkitIconPath = 'assets/icon.png';
export const toolkitTargets = [
  'chatgpt-desktop',
  'chatgpt-web',
  'antigravity',
  'hermes',
  'claude-3p',
  'deepseek-harness',
] as const;

export const localToolkitTargets = toolkitTargets.filter(
  (target) => target !== 'chatgpt-web',
);
export const webPublicationHint =
  'Use $publish-chatgpt-plugin to update ChatGPT Web.';
export type ToolkitTarget = (typeof toolkitTargets)[number];
export const toolkitTargetLabels: Record<ToolkitTarget, string> = {
  'chatgpt-desktop': 'ChatGPT Desktop',
  'chatgpt-web': 'ChatGPT Web',
  antigravity: 'Antigravity',
  hermes: 'Hermes',
  'claude-3p': 'Claude Desktop (3P)',
  'deepseek-harness': 'DeepSeek Harness',
};
export const legacyToolkitTargets: Partial<Record<ToolkitTarget, string>> = {
  'chatgpt-desktop': 'codex',
  'chatgpt-web': 'chatgpt',
};
const toolkitIconTargets = new Set<ToolkitTarget>([
  'chatgpt-desktop',
  'antigravity',
  'deepseek-harness',
]);
const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const releaseVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const distributionFile = 'distribution.yaml';

type ToolkitSkill = {
  directory: string;
  name: string;
  description?: string;
  targets: ToolkitTarget[];
  resources: string[];
  requiresSkills: string[];
  requires: string[];
  requiresAny: string[];
  whenAny: string[];
};

type ToolkitMcp = {
  name: string;
  targets: ToolkitTarget[];
  directory?: string;
  localGraph?: LogseqServer;
  entry?: string;
  tool?: string;
  resources?: string[];
  appMessages?: 'deny' | 'approve' | 'allow';
  claudeCode?: boolean;
  antigravityName?: string;
  url?: string;
  auth?: 'oauth';
  enabledTools: string[];
};

type ToolkitHook = {
  name: string;
  directory: string;
  resources: string[];
  targets: Partial<Record<ToolkitTarget, string>>;
};

const hookTargets = new Set<ToolkitTarget>([
  'chatgpt-desktop',
  'antigravity',
  'hermes',
  'deepseek-harness',
  'claude-3p',
]);
const cardTargets = new Set<ToolkitTarget>([
  'chatgpt-desktop',
  'antigravity',
  'deepseek-harness',
]);
const standaloneStdioTargets = new Set<ToolkitTarget>([
  'chatgpt-desktop',
  'antigravity',
  'hermes',
  'claude-3p',
  'deepseek-harness',
]);

export type ToolkitRelease = {
  root: string;
  version: string;
  icon?: string;
  skills: ToolkitSkill[];
  mcp: ToolkitMcp[];
  hooks: ToolkitHook[];
};

export type ToolkitMcpBinding = {
  url: string;
  enabledTools: string[];
  auth?: 'oauth';
  localEnv?: Record<string, string>;
};

export type ToolkitPlan = {
  target: ToolkitTarget;
  version: string;
  pluginId: string;
  skills: {
    name: string;
    description: string;
    resources: string[];
    dependencies: SkillDependencies;
  }[];
  skipped: SkippedComponent[];
  bindings: string[];
  mcpBindings: Record<string, ToolkitMcpBinding>;
  stdioBindings: Record<
    string,
    {
      entry: string;
      tool?: string;
      serverName: string;
      appMessages?: 'deny' | 'approve' | 'allow';
      claudeCode?: boolean;
      env?: Record<string, string>;
    }
  >;
  hooks: { name: string; entry: string; feedback: string }[];
  artifact: string;
  destination: string;
  directory: string;
  files: Record<string, Uint8Array>;
};

export type ToolkitPaths = {
  home: string;
  state: string;
  claudeRoot: string | null;
  dshProfile: string;
};

export function toolkitRecord(
  value: unknown,
): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function requiredRecord(value: unknown, label: string) {
  const result = toolkitRecord(value);
  if (!result) throw new Error(`${label} must be a mapping`);
  return result;
}

function strings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`${label} must be a list of strings`);
  }
  const seen = new Set<string>();
  for (const entry of value) {
    if (seen.has(entry))
      throw new Error(`${label} contains duplicate entry: ${entry}`);
    seen.add(entry);
  }
  return value;
}

function resolveToolkitTarget(name: string) {
  return toolkitTargets.find(
    (candidate) =>
      candidate === name || legacyToolkitTargets[candidate] === name,
  );
}

function declaredTargets(value: unknown): Record<ToolkitTarget, unknown> {
  const entries = requiredRecord(value, 'targets');
  const unknown = Object.keys(entries).filter(
    (name) => !toolkitTargets.some((target) => target === name),
  );
  if (unknown.length) throw new Error(`Unknown target: ${unknown.join(', ')}`);
  const missing = toolkitTargets.filter(
    (target) => !Object.hasOwn(entries, target),
  );
  if (missing.length)
    throw new Error(
      `targets must declare every target; missing: ${missing.join(', ')}`,
    );
  return entries as Record<ToolkitTarget, unknown>;
}

export function selectToolkitTargets(value: unknown): readonly ToolkitTarget[] {
  if (value === 'all') return localToolkitTargets;
  const target =
    typeof value === 'string' ? resolveToolkitTarget(value) : undefined;
  if (target === 'chatgpt-web') throw new Error(webPublicationHint);
  if (target) return [target];
  throw new Error(
    `Use --target with all or one of ${localToolkitTargets.join(', ')}`,
  );
}

export function isToolkitReleaseVersion(value: unknown): value is string {
  return typeof value === 'string' && releaseVersion.test(value);
}

export function compareToolkitVersions(a: string, b: string) {
  const parts = a.split('.').map(Number);
  const other = b.split('.').map(Number);
  return parts[0] - other[0] || parts[1] - other[1] || parts[2] - other[2];
}

export function chatgptToolkitArchivePath(
  state: string,
  version: string,
  target: 'chatgpt-web' | 'chatgpt' = 'chatgpt-web',
) {
  return resolve(
    state,
    'artifacts',
    version,
    target,
    // Web receipts reference this archive independently of the local plugin ID.
    `cthu-ai-toolkit-${target}-skills-${version}.zip`,
  );
}

export async function readToolkitRelease(
  root: string,
): Promise<ToolkitRelease> {
  const manifest = requiredRecord(
    parse(await readFile(join(root, 'toolkit.yaml'), 'utf8')),
    'toolkit.yaml',
  );
  if (!isToolkitReleaseVersion(manifest.version)) {
    throw new Error('toolkit.yaml version must be a major.minor.patch release');
  }
  const { icon } = manifest;
  if (
    icon !== undefined &&
    (typeof icon !== 'string' || !icon.endsWith('.png'))
  )
    throw new Error('toolkit.yaml icon must be a relative PNG path');
  const oldTargets = Object.values(toolkitRecord(manifest.targets) ?? {});
  if (
    Object.hasOwn(manifest, 'skills') ||
    oldTargets.some((value) =>
      Object.hasOwn(toolkitRecord(value) ?? {}, 'skills'),
    )
  ) {
    throw new Error(
      'Move centralized skill definitions and target lists in toolkit.yaml into each skill’s distribution.yaml',
    );
  }
  if (Object.hasOwn(manifest, 'targets') || Object.hasOwn(manifest, 'bindings'))
    throw new Error(
      'Move centralized MCP definitions in toolkit.yaml into each MCP directory',
    );
  const sourceRoot = await realpath(root);
  const [skills, mcp, hooks] = await Promise.all([
    readDistributions(
      sourceRoot,
      'skills',
      async (name, directory, targets, definition) => {
        rejectUnknownFields(definition, [
          'targets',
          'resources',
          'requiresSkills',
          'requires',
          'requiresAny',
          'whenAny',
        ]);
        const requiresSkills = strings(
          definition.requiresSkills === undefined
            ? []
            : definition.requiresSkills,
          'requiresSkills',
        );
        if (requiresSkills.some((id) => !identifier.test(id)))
          throw new Error('requiresSkills must contain valid skill names');
        const description = await readComponentFile(directory, 'SKILL.md')
          .then((skill) => skillDescription(skill, name))
          .catch(() => undefined);
        return {
          directory,
          name,
          description,
          targets,
          resources: strings(definition.resources ?? [], 'resources'),
          requiresSkills,
          requires: strings(definition.requires ?? [], 'requires'),
          requiresAny: strings(definition.requiresAny ?? [], 'requiresAny'),
          whenAny: strings(definition.whenAny ?? [], 'whenAny'),
        };
      },
    ),
    readDistributions<ToolkitMcp | undefined>(
      sourceRoot,
      'mcp',
      async (name, directory, targets, definition) => {
        rejectUnknownFields(definition, ['targets', 'mode']);
        const mcpFile = join(directory, 'mcp.yaml');
        try {
          const mcp = await readDeclaration(directory, 'mcp.yaml');
          if (name === 'obsidian' || name === 'anki-local') {
            rejectUnknownFields(mcp, ['transport', 'entry']);
            if (
              definition.mode !== 'adapter' ||
              mcp.transport !== 'stdio' ||
              mcp.entry !== 'server.mjs' ||
              targets.includes('chatgpt-web')
            )
              throw new Error(
                'Expected a local cthu adapter on a desktop target',
              );
            return {
              name,
              directory,
              targets,
              entry: mcp.entry,
              enabledTools: [],
            };
          }
          if (definition.mode === 'local-graph') {
            rejectUnknownFields(mcp, ['transport']);
            const graph = logseqServers.find((item) => item.name === name);
            if (
              !graph ||
              mcp.transport !== 'stdio' ||
              targets.includes('chatgpt-web')
            )
              throw new Error(
                'A local graph requires a known Logseq stdio server on a local target.',
              );
            return { name, targets, localGraph: graph, enabledTools: [] };
          }
          if (mcp.transport === 'stdio') {
            if (definition.mode === undefined) return undefined;
            if (definition.mode !== 'standalone')
              throw new Error('stdio mode must be standalone');
            if (targets.some((target) => !standaloneStdioTargets.has(target)))
              throw new Error(
                'Standalone stdio MCP selects a target without a local server adapter',
              );
            rejectUnknownFields(mcp, [
              'transport',
              'entry',
              'tool',
              'resources',
              'appMessages',
              'claudeCode',
              'antigravityName',
            ]);
            if (
              typeof mcp.entry !== 'string' ||
              (mcp.tool !== undefined &&
                (typeof mcp.tool !== 'string' ||
                  !/^[a-zA-Z0-9_-]+$/.test(mcp.tool))) ||
              !['deny', 'approve', 'allow'].includes(
                String(mcp.appMessages ?? 'deny'),
              )
            )
              throw new Error('Invalid standalone stdio MCP declaration');
            if (
              mcp.claudeCode !== undefined &&
              typeof mcp.claudeCode !== 'boolean'
            )
              throw new Error('claudeCode must be true or false');
            if (
              mcp.antigravityName !== undefined &&
              (typeof mcp.antigravityName !== 'string' ||
                !identifier.test(mcp.antigravityName))
            )
              throw new Error('Invalid standalone MCP Antigravity name');
            return {
              name,
              directory,
              targets,
              entry: mcp.entry,
              tool: mcp.tool as string | undefined,
              resources: strings(mcp.resources ?? [], 'resources'),
              appMessages: (mcp.appMessages ?? 'deny') as
                | 'deny'
                | 'approve'
                | 'allow',
              claudeCode: mcp.claudeCode as boolean | undefined,
              antigravityName: mcp.antigravityName as string | undefined,
              enabledTools: [],
            };
          }
          if (definition.mode !== undefined)
            throw new Error('MCP mode is only supported for standalone stdio');
          rejectUnknownFields(mcp, [
            'transport',
            'url',
            'auth',
            'enabledTools',
          ]);
          if (mcp.transport !== 'streamable-http')
            throw new Error('transport must be streamable-http');
          const gateway = name === 'cthu';
          const hosted =
            typeof mcp.url === 'string' &&
            /^https:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(mcp.url);
          if (gateway && mcp.url !== toolkitGatewayUrl)
            throw new Error('Expected the trusted Cthu MCP Portal URL');
          if (
            !hosted ||
            [
              'anki',
              'obsidian-remote',
              ...logseqServers.map((server) => server.name),
            ].includes(name)
          )
            throw new Error('Unsupported MCP URL source');
          if (mcp.auth !== 'oauth')
            throw new Error('Hosted MCP URLs require OAuth');
          if (
            !gateway &&
            targets.some(
              (target) =>
                target !== 'hermes' &&
                target !== 'claude-3p' &&
                !(
                  target === 'deepseek-harness' &&
                  name === 'notion' &&
                  mcp.url === 'https://mcp.notion.com/mcp'
                ),
            )
          )
            throw new Error(
              'Hosted OAuth MCP supports Hermes and Claude 3P, plus official Notion on DeepSeek Harness',
            );
          const enabledTools = strings(mcp.enabledTools ?? [], 'enabledTools');
          if (
            gateway !== Boolean(enabledTools.length) ||
            new Set(enabledTools).size !== enabledTools.length ||
            enabledTools.some((tool) => !/^[a-zA-Z0-9_-]+$/.test(tool))
          )
            throw new Error('enabledTools must match the MCP URL source');
          if (gateway) {
            const catalog = JSON.parse(
              new TextDecoder().decode(
                await readComponentFile(directory, 'tools.json'),
              ),
            );
            if (
              !Array.isArray(catalog) ||
              catalog.length !== enabledTools.length ||
              new Set(catalog.map((t) => t?.name)).size !== catalog.length ||
              catalog.some(
                (t) =>
                  !enabledTools.includes(t?.name) ||
                  t.inputSchema?.type !== 'object',
              )
            ) {
              throw new Error(
                'tools.json must match the cthu enabledTools allowlist',
              );
            }
          }
          return {
            name,
            targets,
            url: mcp.url as string,
            auth: 'oauth' as const,
            enabledTools,
          };
        } catch (error) {
          throw new Error(
            `${mcpFile}: ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
          );
        }
      },
    ).then((entries) =>
      entries.filter((entry): entry is ToolkitMcp => entry !== undefined),
    ),
    readDeclaredComponents<ToolkitHook>(
      sourceRoot,
      'hooks',
      async (name, directory, definition) => {
        rejectUnknownFields(definition, ['targets', 'resources']);
        const declared = declaredTargets(definition.targets);
        const targets: ToolkitHook['targets'] = {};
        for (const target of toolkitTargets) {
          const selection = declared[target];
          if (selection === false) continue;
          const config = requiredRecord(selection, target);
          rejectUnknownFields(config, ['feedback']);
          if (
            typeof config.feedback !== 'string' ||
            !identifier.test(config.feedback)
          )
            throw new Error(
              `${target} feedback must be markdown or a companion MCP ID`,
            );
          targets[target] = config.feedback;
        }
        if (!Object.keys(targets).length)
          throw new Error('targets must select at least one target');
        return {
          name,
          directory,
          targets,
          resources: strings(definition.resources ?? [], 'resources'),
        };
      },
    ),
  ]);
  return { root, version: manifest.version, icon, skills, mcp, hooks };
}

function rejectUnknownFields(
  definition: Record<string, unknown>,
  allowed: string[],
) {
  const unknown = Object.keys(definition).filter(
    (field) => !allowed.includes(field),
  );
  if (unknown.length) throw new Error(`Unknown fields: ${unknown.join(', ')}`);
}

async function readDeclaration(directory: string, file: string) {
  return requiredRecord(
    parse(new TextDecoder().decode(await readComponentFile(directory, file))),
    file,
  );
}

async function readDistributions<T>(
  sourceRoot: string,
  kind: 'skills' | 'mcp',
  read: (
    name: string,
    directory: string,
    targets: ToolkitTarget[],
    declaration: Record<string, unknown>,
  ) => Promise<T>,
): Promise<T[]> {
  return readDeclaredComponents(
    sourceRoot,
    kind,
    (name, directory, definition) => {
      return read(
        name,
        directory,
        enabledToolkitTargets(definition.targets),
        definition,
      );
    },
  );
}

function enabledToolkitTargets(value: unknown): ToolkitTarget[] {
  const declared = declaredTargets(value);
  const targets = toolkitTargets.filter((target) => {
    const selection = declared[target];
    if (typeof selection !== 'boolean')
      throw new Error(`${target} must be true or false`);
    return selection;
  });
  if (!targets.length)
    throw new Error('targets must select at least one target');
  return targets;
}

async function readDeclaredComponents<T>(
  sourceRoot: string,
  kind: 'skills' | 'mcp' | 'hooks',
  read: (
    name: string,
    directory: string,
    declaration: Record<string, unknown>,
  ) => Promise<T>,
): Promise<T[]> {
  let categoryRoot: string;
  try {
    categoryRoot = await realpath(join(sourceRoot, kind));
  } catch (error) {
    if (kind !== 'skills' && (error as NodeJS.ErrnoException).code === 'ENOENT')
      return [];
    throw error;
  }
  if (!inside(sourceRoot, categoryRoot) || categoryRoot === sourceRoot)
    throw new Error(
      `The toolkit ${kind} directory is outside the toolkit source`,
    );
  const entries = await readdir(categoryRoot, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const components: T[] = [];
  for (const name of names) {
    const directory = join(categoryRoot, name);
    const path = join(directory, distributionFile);
    try {
      await lstat(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
      throw error;
    }
    try {
      if (!identifier.test(name))
        throw new Error(`Invalid component name: ${name}`);
      const definition = await readDeclaration(directory, distributionFile);
      components.push(await read(name, directory, definition));
    } catch (error) {
      throw new Error(
        `${path}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }
  return components;
}

function inside(root: string, path: string): boolean {
  const name = relative(root, path);
  return name !== '..' && !name.startsWith(`..${sep}`) && !isAbsolute(name);
}

async function readComponentFile(
  root: string,
  resource: string,
): Promise<Uint8Array> {
  if (
    !resource
      .split('/')
      .every((part) => /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(part))
  ) {
    throw new Error(`Invalid skill resource path: ${resource}`);
  }
  const path = await realpath(join(root, resource));
  if (!inside(root, path) || !(await stat(path)).isFile()) {
    throw new Error(
      `Skill resource must be a file inside its skill directory: ${resource}`,
    );
  }
  return readFile(path);
}

function skillDescription(skill: Uint8Array, name: string): string {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(
    new TextDecoder().decode(skill),
  );
  const metadata = requiredRecord(
    frontmatter && parse(frontmatter[1]),
    'SKILL.md frontmatter',
  );
  if (
    metadata.name !== name ||
    typeof metadata.description !== 'string' ||
    !metadata.description.trim()
  ) {
    throw new Error('SKILL.md must have a matching name and a description');
  }
  return metadata.description;
}

export function selectedToolkitHooks(
  release: ToolkitRelease,
  target: ToolkitTarget,
) {
  return release.hooks.flatMap((hook) => {
    const feedback = hook.targets[target];
    return feedback ? [{ ...hook, feedback }] : [];
  });
}

async function addHookCompanion(
  root: string,
  name: string,
  target: ToolkitTarget,
  files: ToolkitPlan['files'],
) {
  const prefix = `mcp/${name}`;
  const source = await realpath(root);
  const directory = await realpath(join(source, prefix));
  if (
    !inside(join(source, 'mcp'), directory) ||
    directory === join(source, 'mcp')
  )
    throw new Error(
      `Companion MCP ${name} is outside the toolkit MCP directory`,
    );
  const distribution = await readDeclaration(directory, distributionFile);
  rejectUnknownFields(distribution, ['targets']);
  if (!enabledToolkitTargets(distribution.targets).includes(target))
    throw new Error(
      `Companion MCP ${name} is disabled for ${target} in ${distributionFile}`,
    );
  const definition = await readDeclaration(directory, 'mcp.yaml');
  rejectUnknownFields(definition, [
    'transport',
    'entry',
    'resources',
    'tool',
    'antigravityName',
  ]);
  if (definition.transport !== 'stdio' || typeof definition.entry !== 'string')
    throw new Error(`Companion MCP ${name} must declare a stdio entry script`);
  if (
    typeof definition.tool !== 'string' ||
    !/^[a-zA-Z0-9_-]+$/.test(definition.tool)
  )
    throw new Error(`Companion MCP ${name} must declare its presentation tool`);
  const paths = strings(definition.resources ?? [], 'resources');
  const alias = definition.antigravityName;
  if (
    alias !== undefined &&
    (typeof alias !== 'string' || !identifier.test(alias))
  )
    throw new Error(`Companion MCP ${name} has an invalid Antigravity name`);
  for (const path of new Set([definition.entry, ...paths])) {
    if (['mcp.yaml', distributionFile].includes(path.toLowerCase()))
      throw new Error(
        `Companion MCP ${name} cannot package declaration ${path}`,
      );
    files[`${prefix}/${path}`] = await readComponentFile(directory, path);
  }
  return {
    entry: `${prefix}/${definition.entry}`,
    tool: definition.tool,
    serverName:
      target === 'antigravity' && typeof alias === 'string' ? alias : name,
  };
}

export async function planToolkitTarget(
  release: ToolkitRelease,
  target: ToolkitTarget,
  paths: ToolkitPaths,
): Promise<ToolkitPlan> {
  const selections = release.skills.filter((skill) =>
    skill.targets.includes(target),
  );
  const selectedMcp = release.mcp.filter((server) =>
    server.targets.includes(target),
  );
  const skipped: SkippedComponent[] = [];
  let vault: string | undefined;
  if (
    selectedMcp.some((server) => server.name === 'obsidian' && server.entry)
  ) {
    const location = await locateVault(
      paths.home,
      await readObsidianVault(paths.home),
    );
    vault = location.root;
    if (!vault)
      skipped.push({
        kind: 'mcp',
        name: 'obsidian',
        reason: `${location.reason} · chc config set ${obsidianVaultKey} <path>`,
      });
  }
  const graphs = selectedMcp.filter((server) => server.localGraph);
  const config = graphs.length
    ? await readConfig(chcConfigPath(paths.home))
    : undefined;
  const localBindings = new Map<string, { root: string; graph: string }>();
  for (const { name, localGraph: graph } of graphs) {
    if (!graph) continue;
    const root = await localGraph(graph, config, paths.home).catch(
      () => undefined,
    );
    if (!root) {
      skipped.push({
        kind: 'mcp',
        name,
        reason: `Local graph unavailable or disabled · check ${graph.localKey}`,
      });
      continue;
    }
    if ([...localBindings.values()].some((binding) => binding.root === root))
      throw new Error('Logseq graphs must use different local directories.');
    localBindings.set(name, { root, graph: graph.graph });
  }
  const mcp = selectedMcp.filter(
    (server) =>
      (server.name !== 'obsidian' || !!vault) &&
      (!server.localGraph || localBindings.has(server.name)),
  );
  if (
    target === 'chatgpt-web' &&
    mcp.some((server) => server.name !== 'cthu' || server.auth !== 'oauth')
  )
    throw new Error(
      `${target} binding adapter is unavailable for ${mcp.map(({ name }) => name).join(', ')}`,
    );
  const bindingNames = new Set(
    mcp
      .filter(
        (s) =>
          !s.localGraph && s.name !== 'anki-local' && s.name !== 'obsidian',
      )
      .map(({ name }) => name),
  );
  const files: Record<string, Uint8Array> = {};
  const skills: ToolkitPlan['skills'] = [];
  const hooks: ToolkitPlan['hooks'] = [];
  const stdioBindings: ToolkitPlan['stdioBindings'] = {};
  const localEnv: Record<string, string> = {};
  if (target !== 'chatgpt-web' && bindingNames.has('cthu')) {
    for (const file of [
      'server.mjs',
      'bridge.mjs',
      'tools.json',
      'anki.mjs',
      'markdown.mjs',
    ]) {
      const path = 'mcp/cthu/' + file;
      files[path] = await readComponentFile(release.root, path);
    }
    for (const { root, graph } of localBindings.values()) {
      localEnv[
        graph === 'reading'
          ? 'CTHU_LOGSEQ_READING'
          : 'CTHU_LOGSEQ_TECH_LEARNING'
      ] = root;
    }
    if (localBindings.size)
      files['logseq/local.mjs'] = await readComponentFile(
        release.root,
        'logseq/local.mjs',
      );
  }

  for (const {
    name,
    directory,
    entry,
    tool,
    resources,
    appMessages,
    claudeCode,
    antigravityName,
  } of mcp) {
    if (!entry) continue;
    if (!directory)
      throw new Error(`${target} standalone MCP ${name} is incomplete`);
    const prefix = `mcp/${name}`;
    for (const resource of new Set([entry, ...(resources ?? [])])) {
      if (['mcp.yaml', distributionFile].includes(resource.toLowerCase()))
        throw new Error(
          `Standalone MCP ${name} cannot package declaration ${resource}`,
        );
      files[`${prefix}/${resource}`] = await readComponentFile(
        directory,
        resource,
      );
    }
    if (name === 'obsidian' && vault) {
      localEnv.CTHU_TOOLKIT_OBSIDIAN_VAULT = vault;
      continue;
    }
    if (name === 'anki-local') {
      localEnv.CTHU_TOOLKIT_ANKI_LOCAL_URL =
        (await readAnkiLocalUrl(paths.home)) ?? defaultAnkiLocalUrl;
      continue;
    }
    stdioBindings[name] = {
      entry: `${prefix}/${entry}`,
      tool,
      serverName:
        target === 'antigravity' && antigravityName ? antigravityName : name,
      appMessages,
      claudeCode,
    };
  }

  for (const { name, directory, feedback, resources } of selectedToolkitHooks(
    release,
    target,
  )) {
    try {
      if (!hookTargets.has(target))
        throw new Error('hook adapter is unavailable');
      const prefix = `hooks/${name}`;
      const adapter = `${target}.mjs`;
      for (const resource of new Set([adapter, ...resources])) {
        if (resource.toLowerCase() === distributionFile)
          throw new Error(
            `${distributionFile} is reserved for packaging metadata`,
          );
        files[`${prefix}/${resource}`] = await readComponentFile(
          directory,
          resource,
        );
      }
      if (feedback !== 'markdown') {
        if (!cardTargets.has(target))
          throw new Error(
            `Card presentation is unavailable for companion MCP ${feedback}`,
          );
        if (
          bindingNames.has(feedback) &&
          !Object.hasOwn(stdioBindings, feedback)
        )
          throw new Error(
            `Companion MCP ${feedback} conflicts with a standalone MCP`,
          );
        if (!Object.hasOwn(stdioBindings, feedback)) {
          const companion = await addHookCompanion(
            release.root,
            feedback,
            target,
            files,
          );
          if (
            mcp.some(({ name }) => name === companion.serverName) ||
            Object.values(stdioBindings).some(
              ({ serverName }) => serverName === companion.serverName,
            )
          )
            throw new Error(
              `Companion MCP ${feedback} shares the server name ${companion.serverName}`,
            );
          stdioBindings[feedback] = companion;
          bindingNames.add(feedback);
        }
      }
      hooks.push({ name, entry: `${prefix}/${adapter}`, feedback });
    } catch (error) {
      throw new Error(
        `${target} hook ${name} (${feedback}): ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }

  const selection = resolveToolkitSkills(
    target,
    selections,
    new Set(selectedMcp.map((server) => server.name)),
    bindingNames,
  );
  skipped.push(...selection.skipped);
  for (const {
    directory,
    name,
    resources,
    requiresSkills,
    requires,
    requiresAny,
    whenAny,
  } of selection.active) {
    try {
      const skill = await readComponentFile(directory, 'SKILL.md');
      if (
        target === 'antigravity' &&
        name === 'logseq-tech-learning-learn' &&
        skill.byteLength > 24000
      )
        throw new Error('Learning skill exceeds Antigravity body limit');
      skills.push({
        name,
        description: skillDescription(skill, name),
        dependencies: { requiresSkills, requires, requiresAny, whenAny },
        resources,
      });
      files[`skills/${name}/SKILL.md`] = skill;
      for (const resource of resources) {
        if (resource.toLowerCase() === distributionFile)
          throw new Error(
            `${distributionFile} is reserved for packaging metadata`,
          );
        files[`skills/${name}/${resource}`] = await readComponentFile(
          directory,
          resource,
        );
      }
    } catch (error) {
      throw new Error(
        `${target} skill ${name}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }
  const mcpBindings: Record<string, ToolkitMcpBinding> = {};
  for (const { name, entry, url: hostedUrl, auth, enabledTools } of mcp) {
    if (entry || localBindings.has(name)) continue;
    if (!hostedUrl) throw new Error('Missing hosted MCP URL');
    const bridge = name === 'cthu' && target !== 'chatgpt-web';
    mcpBindings[name] = {
      url: hostedUrl,
      enabledTools,
      auth: bridge ? undefined : auth,
      ...(bridge ? { localEnv } : {}),
    };
  }
  if (
    release.icon &&
    toolkitIconTargets.has(target) &&
    (skills.length > 0 || bindingNames.size > 0 || hooks.length > 0)
  ) {
    try {
      files[toolkitIconPath] = await readComponentFile(
        release.root,
        release.icon,
      );
    } catch (error) {
      throw new Error(
        `${target} icon ${release.icon}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }
  const pluginId = target === 'chatgpt-web' ? webToolkitName : toolkitId;
  if (target === 'claude-3p' && skills.length && !paths.claudeRoot)
    throw new Error(
      'The Claude 3P deployment target requires Windows or macOS',
    );
  const parent = resolve(paths.state, 'artifacts', release.version, target);
  const directory =
    target === 'chatgpt-desktop'
      ? join(parent, 'codex', 'plugins', pluginId)
      : join(parent, pluginId);
  const artifacts = {
    'chatgpt-desktop': parent,
    'chatgpt-web': chatgptToolkitArchivePath(paths.state, release.version),
    antigravity: directory,
    hermes: join(paths.state, 'hermes', pluginId),
    'claude-3p': directory,
    'deepseek-harness': join(parent, `${pluginId}-${release.version}.tgz`),
  } satisfies Record<ToolkitTarget, string>;
  const destinations = {
    'chatgpt-desktop': join(
      paths.home,
      '.codex',
      'plugins',
      'cache',
      'personal',
      pluginId,
    ),
    'chatgpt-web': `Private ChatGPT Web app (${webToolkitPluginId})`,
    antigravity: join(paths.home, '.gemini', 'config', 'plugins', pluginId),
    hermes: join(
      process.env.HERMES_HOME || join(paths.home, '.hermes'),
      'plugins',
      pluginId,
    ),
    'claude-3p': paths.claudeRoot ? join(paths.claudeRoot, pluginId) : '',
    'deepseek-harness': `DeepSeek Harness profile ${paths.dshProfile}`,
  } satisfies Record<ToolkitTarget, string>;
  return {
    target,
    version: release.version,
    pluginId,
    skills,
    skipped,
    bindings: [...bindingNames],
    mcpBindings,
    stdioBindings,
    hooks,
    artifact: artifacts[target],
    destination: destinations[target],
    directory,
    files,
  };
}
