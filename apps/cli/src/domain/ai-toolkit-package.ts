import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { strToU8, unzipSync, type Zippable, zipSync } from 'fflate';
import {
  replaceToolkitDirectory,
  toolkitDirectoryMatches,
  toolkitJson,
  writeToolkitFile,
} from '../infra/ai-toolkit-files';
import { type ToolkitPlan, toolkitIconPath, toolkitName } from './ai-toolkit';

const portableSchema =
  'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const description = 'CthuTool workflows distributed to supported AI tools.';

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

  switch (plan.target) {
    case 'chatgpt-desktop': {
      const mcpServers = Object.fromEntries(
        Object.entries(plan.codexBindings).map(([name, binding]) => [
          name,
          { url: binding.url },
        ]),
      );
      const hasMcp = Object.keys(mcpServers).length > 0;
      if (hasMcp) add('.mcp.json', { mcpServers });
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
    case 'chatgpt-web':
      add('plugin.json', {
        $schema: portableSchema,
        ...manifest,
        extensions: {
          'com.openai': {
            interface: {
              displayName: toolkitName,
              shortDescription: 'CthuTool workflows',
              ...openAiIcon,
            },
          },
        },
      });
      break;
    case 'hermes':
      add('plugin.json', { $schema: portableSchema, ...manifest });
      break;
    case 'antigravity':
      add('plugin.json', {
        $schema: 'https://antigravity.google/schemas/v1/plugin.json',
        ...manifest,
        displayName: toolkitName,
        ...(hasIcon ? { logo: toolkitIconPath } : {}),
      });
      break;
    case 'claude-3p':
      add('.claude-plugin/plugin.json', {
        ...manifest,
        installationPreference: 'auto_install',
      });
      add('version.json', { version: plan.version });
      break;
    case 'deepseek-harness':
      add('package.json', {
        ...manifest,
        type: 'module',
        exports: {
          '.': './provider.mjs',
          './cordis.patch.yml': './cordis.patch.yml',
          './package.json': './package.json',
        },
        ...(hasIcon ? { icon: `./${toolkitIconPath}` } : {}),
        files: [
          'provider.mjs',
          'catalog.json',
          'cordis.patch.yml',
          'skills/',
          ...(hasIcon ? [toolkitIconPath] : []),
        ],
        dsh: { bundle: { patch: './cordis.patch.yml' } },
      });
      add(
        'catalog.json',
        plan.skills.map(({ name, description }) => ({ name, description })),
      );
      files['cordis.patch.yml'] = strToU8(
        `- insert:\n    - id: ${plan.pluginId}\n      name: ${plan.pluginId}\n`,
      );
      files['provider.mjs'] = await readFile(
        join(source, 'deepseek-harness', 'provider.mjs'),
      );
      break;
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
    return;
  }

  const members = new Map(Object.entries(files));
  if (await toolkitDirectoryMatches(plan.directory, members)) return;
  await replaceToolkitDirectory(plan.directory, async (directory) => {
    for (const [path, data] of members) {
      const target = join(directory, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, data);
    }
  });
}
