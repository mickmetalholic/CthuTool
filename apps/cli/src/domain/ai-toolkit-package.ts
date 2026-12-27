import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { strToU8, unzipSync, type Zippable, zipSync } from 'fflate';
import { parse, stringify as yaml } from 'yaml';
import {
  replaceToolkitDirectory,
  toolkitDirectoryMatches,
  toolkitJson,
  writeToolkitFile,
} from '../infra/ai-toolkit-files';
import { type ToolkitPlan, toolkitIconPath, toolkitName } from './ai-toolkit';

const portableSchema =
  'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const portableMcpSchema =
  'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json';
const description = 'CthuTool workflows distributed to supported AI tools.';
export const toolkitMcpBridgeFile = 'mcp/gateway-bridge.mjs';
export const hermesObsidianKeyEnv = 'CTHU_TOOLKIT_OBSIDIAN_API_KEY';
export function hermesBearerKeyEnv(name: string) {
  return name === 'obsidian'
    ? hermesObsidianKeyEnv
    : `CTHU_TOOLKIT_${name.toUpperCase().replaceAll('-', '_')}_API_KEY`;
}

export function claudeCodePluginDirectory(plan: ToolkitPlan) {
  return join(dirname(plan.directory), `${plan.pluginId}-code`);
}

function localMcpServer(
  name: string,
  binding: ToolkitPlan['mcpBindings'][string],
  args: string[],
) {
  return {
    command: 'node',
    args,
    env:
      name === 'cthu'
        ? {
            CTHU_TOOLKIT_GATEWAY_URL: binding.url,
            CTHU_TOOLKIT_GATEWAY_TOOLS: JSON.stringify(binding.enabledTools),
          }
        : { CTHU_TOOLKIT_ANKI_TOOLS: JSON.stringify(binding.enabledTools) },
  };
}

function embeddedStdioModule(source: Uint8Array): string[] {
  const compressed = gzipSync(source).toString('base64');
  return [
    '--input-type=module',
    '--eval',
    "import { gunzipSync } from 'node:zlib'; " +
      "await import('data:text/javascript;base64,' + " +
      `gunzipSync(Buffer.from('${compressed}', 'base64')).toString('base64'));`,
  ];
}

export function removedChatgptSkillPaths(
  previous: Uint8Array,
  plan: ToolkitPlan,
) {
  const prefix = `${plan.pluginId}/`;
  const removed = new Set<string>();
  unzipSync(previous, {
    filter({ name }) {
      const path = name.slice(prefix.length);
      if (
        name.startsWith(prefix) &&
        /^skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(
          path,
        ) &&
        !Object.hasOwn(plan.files, path)
      )
        removed.add(path);
      return false;
    },
  });
  return [...removed].sort();
}

function skillCatalog(plan: ToolkitPlan) {
  return plan.skills.map(({ name, description }) => {
    const metadata = plan.files[`skills/${name}/agents/openai.yaml`];
    const policy = metadata
      ? parse(new TextDecoder().decode(metadata))?.policy
      : undefined;
    const { allow_implicit_invocation: modelInvocable = true } = policy ?? {};
    if (typeof modelInvocable !== 'boolean')
      throw new Error(`Invalid allow_implicit_invocation for ${name}`);
    return { name, description, modelInvocable };
  });
}

export async function buildToolkitPackage(plan: ToolkitPlan, source: string) {
  const files = { ...plan.files };
  const manifest = { name: plan.pluginId, version: plan.version, description };
  const hasIcon = Object.hasOwn(files, toolkitIconPath);
  const openAiIcon = hasIcon
    ? { logo: `./${toolkitIconPath}`, composerIcon: `./${toolkitIconPath}` }
    : {};
  const add = (path: string, data: unknown) => {
    files[path] = strToU8(toolkitJson(data));
  };
  const mcp = Object.entries(plan.mcpBindings);
  const localMcp = mcp.filter(([, binding]) => binding.auth === undefined);
  const oauthMcp = mcp.filter(([, binding]) => binding.auth === 'oauth');
  const bearerMcp = mcp.filter(([, binding]) => binding.auth === 'bearer');
  const bearerHeaders = (apiKey: string | undefined) => {
    if (!apiKey) throw new Error('Missing MCP bearer credential');
    return { Authorization: `Bearer ${apiKey}` };
  };
  const claudeBearerMcp = bearerMcp.map(([name, binding]) => [
    name,
    { type: 'http', url: binding.url, headers: bearerHeaders(binding.apiKey) },
  ]);
  const stdio = Object.entries(plan.stdioBindings);
  const readBridge = () => readFile(join(source, 'mcp/cthu/bridge.mjs'));
  const hookCommand = (
    root: string,
    { entry, feedback }: ToolkitPlan['hooks'][number],
    serverName?: string,
  ) => ({
    type: 'command',
    command: `node "${root}/${entry}"${feedback === 'markdown' ? '' : ' card'}${serverName ? ` ${plan.pluginId}_${serverName}` : ''}`,
    timeout: 5,
  });

  switch (plan.target) {
    case 'chatgpt-desktop': {
      const mcpServers = Object.fromEntries([
        ...mcp.map(([name, binding]) => [
          name,
          {
            url: binding.url,
            ...(binding.auth === 'bearer'
              ? { http_headers: bearerHeaders(binding.apiKey) }
              : {}),
          },
        ]),
        ...stdio.map(([name, { entry, env }]) => [
          name,
          {
            command: 'node',
            args: [`./${entry}`],
            env: { CTHU_TOOLKIT_TARGET: plan.target, ...env },
          },
        ]),
      ]);
      const hasMcp = Object.keys(mcpServers).length > 0;
      if (hasMcp) add('.mcp.json', { mcpServers });
      if (plan.hooks.length)
        add('hooks/hooks.json', {
          hooks: {
            UserPromptSubmit: [
              {
                hooks: plan.hooks.map((hook) => ({
                  ...hookCommand('<PLUGIN_ROOT>', hook),
                  statusMessage: 'Preparing language coaching',
                })),
              },
            ],
          },
        });
      add('.codex-plugin/plugin.json', {
        ...manifest,
        ...(plan.skills.length ? { skills: './skills/' } : {}),
        ...(hasMcp ? { mcpServers: './.mcp.json' } : {}),
        interface: {
          displayName: toolkitName,
          shortDescription: description,
          ...openAiIcon,
        },
      });
      break;
    }
    case 'chatgpt-web': {
      // ChatGPT marks imported MCP manifests desktop-only, even for HTTPS.
      // The logical cthu dependency is supplied by the host's OAuth connection.
      if (
        stdio.length ||
        mcp.some(
          ([name, binding]) => name !== 'cthu' || binding.auth !== 'oauth',
        )
      )
        throw new Error('Unsupported ChatGPT Web connection');
      const apps: Record<string, { id: string }> = {};
      if (plan.mcpBindings.cthu)
        apps.cthu = { id: 'asdk_app_6b315925aa3c8191b33a51d044c2ac15' };
      if (plan.skills.some(({ name }) => name === 'notion'))
        apps.notion = { id: 'asdk_app_69c18c28f1188191bf5b8445c4ab0a2e' };
      const hasApps = Object.keys(apps).length > 0;
      if (hasApps) add('.app.json', { apps });
      add('plugin.json', {
        $schema: portableSchema,
        ...manifest,
        extensions: {
          'com.openai': {
            ...(hasApps ? { apps: './.app.json' } : {}),
            interface: {
              displayName: toolkitName,
              shortDescription: 'CthuTool workflows',
              ...openAiIcon,
            },
          },
        },
      });
      break;
    }
    case 'hermes':
      add('plugin.json', { $schema: portableSchema, ...manifest });
      if (mcp.length || stdio.length) {
        if (localMcp.length) files[toolkitMcpBridgeFile] = await readBridge();
        add('mcp.json', {
          $schema: portableMcpSchema,
          mcpServers: Object.fromEntries([
            ...localMcp.map(([name, binding]) => [
              name,
              {
                type: 'stdio',
                ...localMcpServer(name, binding, [
                  `\${PLUGIN_ROOT}/${toolkitMcpBridgeFile}`,
                ]),
              },
            ]),
            ...oauthMcp.map(([name, binding]) => [
              name,
              { type: 'streamable-http', url: binding.url },
            ]),
            ...bearerMcp.map(([name, binding]) => [
              name,
              {
                type: 'streamable-http',
                url: binding.url,
                headers: bearerHeaders(`\${${hermesBearerKeyEnv(name)}}`),
              },
            ]),
            ...stdio.map(([name, { entry, env }]) => [
              name,
              {
                type: 'stdio',
                command: 'node',
                args: [`\${PLUGIN_ROOT}/${entry}`],
                ...(env ? { env } : {}),
              },
            ]),
          ]),
        });
      }
      break;
    case 'antigravity':
      add('plugin.json', {
        $schema: 'https://antigravity.google/schemas/v1/plugin.json',
        ...manifest,
        displayName: toolkitName,
        ...(hasIcon ? { logo: toolkitIconPath } : {}),
      });
      if (plan.hooks.length)
        add(
          'hooks.json',
          Object.fromEntries(
            plan.hooks.map((hook) => [
              `${plan.pluginId}-${hook.name}`,
              {
                PreInvocation: [
                  hookCommand(
                    '.',
                    hook,
                    plan.stdioBindings[hook.feedback]?.serverName,
                  ),
                ],
              },
            ]),
          ),
        );
      if (mcp.length || stdio.length)
        add('mcp_config.json', {
          mcpServers: Object.fromEntries([
            ...mcp.map(([name, { url, enabledTools, auth, apiKey }]) => [
              name,
              {
                serverUrl: url,
                ...(auth === 'bearer'
                  ? { headers: bearerHeaders(apiKey) }
                  : { enabledTools }),
              },
            ]),
            ...stdio.map(([, { entry, serverName, tool, env }]) => [
              serverName,
              {
                command: 'node',
                args: [`\${PLUGIN_ROOT}/${entry}`],
                ...(env ? { env } : {}),
                ...(tool ? { tools: { [tool]: { eager: true } } } : {}),
              },
            ]),
          ]),
        });
      break;
    case 'claude-3p':
      add('.claude-plugin/plugin.json', {
        ...manifest,
        installationPreference: 'auto_install',
      });
      add('version.json', { version: plan.version });
      if (plan.hooks.length)
        add('hooks/hooks.json', {
          hooks: {
            UserPromptSubmit: [
              {
                hooks: plan.hooks.map((hook) => ({
                  type: 'command',
                  command: 'node',
                  args: [`\${CLAUDE_PLUGIN_ROOT}/${hook.entry}`],
                  timeout: 5,
                })),
              },
            ],
          },
        });
      if (mcp.length || stdio.length) {
        if (localMcp.length) files[toolkitMcpBridgeFile] = await readBridge();
        add('.mcp.json', {
          mcpServers: Object.fromEntries([
            ...localMcp.map(([name, binding]) => [
              name,
              {
                type: 'stdio',
                ...localMcpServer(name, binding, [
                  `\${CLAUDE_PLUGIN_ROOT}/${toolkitMcpBridgeFile}`,
                ]),
              },
            ]),
            ...oauthMcp.map(([name, binding]) => [
              name,
              { type: 'http', url: binding.url, oauth: true },
            ]),
            ...claudeBearerMcp,
            ...stdio.map(([name, { entry, env }]) => [
              name,
              {
                type: 'stdio',
                command: 'node',
                args: [`\${CLAUDE_PLUGIN_ROOT}/${entry}`],
                ...(env ? { env } : {}),
              },
            ]),
          ]),
        });
      }
      break;
    case 'deepseek-harness': {
      const panels = stdio.filter(([, { tool }]) => tool);
      const hasCard = panels.length > 0;
      const mcpAppsConfig = 'dsh-mcp-apps.yml';
      const hookEntries = plan.hooks.map((hook) => ({
        ...hook,
        exportName: `./hooks/${hook.name}`,
      }));
      // Resolve the upstream renderer from the installed Toolkit dependency.
      // DSH discovers the client bundle through its own loader entry.
      if (hasCard)
        files[mcpAppsConfig] = strToU8(
          yaml([
            {
              id: 'mcp-apps',
              name: 'dsh-mcp-apps',
              config: {
                servers: Object.fromEntries(
                  panels.map(([, { entry, serverName, appMessages }]) => [
                    serverName,
                    {
                      transport: 'stdio',
                      command: 'node',
                      args: [
                        {
                          // The include owns the installed Toolkit directory.
                          __jsExpr: `process.getBuiltinModule('node:url').fileURLToPath(new URL(${JSON.stringify(entry)}, baseUrl))`,
                        },
                      ],
                      allowAppToolCalls: 'deny',
                      allowAppMessages: appMessages ?? 'deny',
                    },
                  ]),
                ),
              },
            },
          ]),
        );
      add('package.json', {
        ...manifest,
        type: 'module',
        exports: {
          '.': './provider.mjs',
          './cordis.patch.yml': './cordis.patch.yml',
          './package.json': './package.json',
          ...Object.fromEntries(
            hookEntries.map(({ exportName, entry }) => [
              exportName,
              `./${entry}`,
            ]),
          ),
        },
        ...(hasCard ? { dependencies: { 'dsh-mcp-apps': '0.3.1' } } : {}),
        ...(hasIcon ? { icon: `./${toolkitIconPath}` } : {}),
        files: [
          'provider.mjs',
          'catalog.json',
          'cordis.patch.yml',
          ...Object.keys(files),
        ],
        dsh: { bundle: { patch: './cordis.patch.yml' } },
      });
      add('catalog.json', skillCatalog(plan));
      const bridge = localMcp.length
        ? (await readBridge()).toString('utf8')
        : '';
      files['cordis.patch.yml'] = strToU8(
        yaml([
          {
            insert: [
              { id: plan.pluginId, name: plan.pluginId },
              ...(hasCard
                ? [
                    {
                      id: `${plan.pluginId}-mcp-apps`,
                      name: '@deepseek-ai/cordis-plugin-include',
                      config: {
                        path: `./node_modules/${plan.pluginId}/${mcpAppsConfig}`,
                      },
                    },
                  ]
                : []),
              ...hookEntries.map(({ name, exportName, feedback }) => ({
                id: `${plan.pluginId}-${name}`,
                name: `${plan.pluginId}${exportName.slice(1)}`,
                ...(feedback === 'markdown' ? {} : { config: { card: true } }),
              })),
              ...localMcp.map(([name, binding]) => ({
                id: `${plan.pluginId}-mcp-${name}`,
                name: '@deepseek-ai/dsh-mcp-client',
                config: {
                  transport: 'stdio',
                  serverName: name,
                  // The desktop profile can import this tarball independently of CHC's staging directory.
                  ...localMcpServer(name, binding, [
                    '--input-type=module',
                    '--eval',
                    bridge,
                  ]),
                },
              })),
              ...bearerMcp.map(([name, binding]) => ({
                id: `${plan.pluginId}-mcp-${name}`,
                name: '@deepseek-ai/dsh-mcp-client',
                config: {
                  transport: 'streamable-http',
                  serverName: name,
                  url: binding.url,
                  headers: bearerHeaders(binding.apiKey),
                },
              })),
              ...stdio
                .filter(([, { tool }]) => !tool)
                .map(([name, { entry, env }]) => ({
                  id: `${plan.pluginId}-mcp-${name}`,
                  name: '@deepseek-ai/dsh-mcp-client',
                  config: {
                    transport: 'stdio',
                    serverName: name,
                    command: 'node',
                    args: embeddedStdioModule(files[entry]),
                    ...(env ? { env } : {}),
                  },
                })),
            ],
          },
        ]),
      );
      files['provider.mjs'] = await readFile(
        join(source, 'deepseek-harness', 'provider.mjs'),
      );
      break;
    }
  }

  if (plan.target === 'chatgpt-web') {
    const members: Zippable = {};
    for (const [path, data] of Object.entries(files)) {
      members[`${plan.pluginId}/${path}`] = [
        data,
        { mtime: new Date(2000, 0, 1) },
      ];
    }
    await writeToolkitFile(plan.artifact, zipSync(members));
    return Object.keys(files);
  }

  const writePackage = async (
    directory: string,
    packageFiles: typeof files,
  ) => {
    const members = new Map(Object.entries(packageFiles));
    if (await toolkitDirectoryMatches(directory, members)) return;
    await replaceToolkitDirectory(directory, async (staging) => {
      for (const [path, data] of members) {
        const target = join(staging, path);
        await mkdir(dirname(target), { recursive: true });
        const containsCredential =
          bearerMcp.length > 0 &&
          ['.mcp.json', 'mcp_config.json', 'cordis.patch.yml'].includes(path);
        await writeFile(target, data, {
          mode: containsCredential ? 0o600 : undefined,
        });
      }
    });
  };
  await writePackage(plan.directory, files);
  if (plan.target === 'claude-3p') {
    const codeStdio = stdio.filter(
      ([, binding]) => binding.claudeCode !== false,
    );
    const codeFiles: Record<string, Uint8Array> = {
      ...files,
      '.claude-plugin/plugin.json': strToU8(toolkitJson(manifest)),
    };
    if (oauthMcp.length || codeStdio.length !== stdio.length) {
      if (localMcp.length || bearerMcp.length || codeStdio.length)
        codeFiles['.mcp.json'] = strToU8(
          toolkitJson({
            mcpServers: Object.fromEntries([
              ...localMcp.map(([name, binding]) => [
                name,
                {
                  type: 'stdio',
                  ...localMcpServer(name, binding, [
                    `\${CLAUDE_PLUGIN_ROOT}/${toolkitMcpBridgeFile}`,
                  ]),
                },
              ]),
              ...claudeBearerMcp,
              ...codeStdio.map(([name, { entry, env }]) => [
                name,
                {
                  type: 'stdio',
                  command: 'node',
                  args: [`\${CLAUDE_PLUGIN_ROOT}/${entry}`],
                  ...(env ? { env } : {}),
                },
              ]),
            ]),
          }),
        );
      else delete codeFiles['.mcp.json'];
    }
    await writePackage(claudeCodePluginDirectory(plan), codeFiles);
  }
  return Object.keys(files);
}
