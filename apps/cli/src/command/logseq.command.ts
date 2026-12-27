import { homedir } from 'node:os';
import { defineCommand } from 'citty';
import {
  callLocal,
  serveLogseq,
} from '../../../../ai-toolkit/logseq/local.mjs';
import {
  chcConfigPath,
  readConfig,
  toolkitGatewayUrl,
} from '../domain/chc-config-store';
import {
  localGraph,
  logseqLocation,
  logseqServers,
} from '../domain/logseq-mcp';
import {
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  registerCommandGroup,
} from './command-discovery';

const status = defineCommand({
  meta: {
    name: 'status',
    description: 'Show each graph route before distributing the toolkit',
  },
  args: { json: { type: 'boolean', description: 'Print JSON' } },
  async run({ args }) {
    const home = homedir();
    const config = await readConfig(chcConfigPath(home));
    const routes = await Promise.all(
      logseqServers.map(async (server) => {
        const graph = server.graph;
        try {
          const { root, setting } = await logseqLocation(server, config, home);
          return root
            ? { graph, setting, mode: 'local', root, fallback: 'cthu' }
            : {
                graph,
                setting,
                mode: 'remote',
                url: toolkitGatewayUrl,
                server: 'cthu',
                prefix: `${server.name}_`,
              };
        } catch (error) {
          process.exitCode = 1;
          return {
            graph,
            mode: 'unavailable',
            error:
              error instanceof Error ? error.message : 'Invalid configuration',
          };
        }
      }),
    );
    console.log(
      args.json
        ? JSON.stringify(routes)
        : routes
            .map((r) =>
              [r.graph, r.mode, r.root ?? r.url ?? r.error].join('  '),
            )
            .join('\n'),
    );
  },
});

function localCommand(name: 'mcp' | 'call') {
  return defineCommand({
    meta: {
      name,
      description:
        name === 'mcp'
          ? 'Serve one local graph over MCP stdio'
          : 'Run a local tool with JSON arguments from stdin',
    },
    args: {
      graph: {
        type: 'string',
        required: true,
        description: 'reading or tech-learning',
      },
      ...(name === 'call'
        ? {
            tool: {
              type: 'string' as const,
              required: true,
              description: 'Local tool name',
            },
          }
        : {}),
    },
    async run({ args }) {
      const server = logseqServers.find((s) => s.graph === args.graph);
      if (!server)
        throw new Error('Use --graph reading or --graph tech-learning.');
      const home = homedir();
      const root = await localGraph(
        server,
        await readConfig(chcConfigPath(home)),
        home,
      );
      if (!root)
        throw new Error(`No local graph selected. Check ${server.localKey}.`);
      const options = { root, graph: server.graph };
      if (name === 'mcp') return serveLogseq(options);
      let raw = '';
      if (!process.stdin.isTTY) {
        process.stdin.setEncoding('utf8');
        for await (const chunk of process.stdin) raw += chunk;
      }
      const result = await callLocal(
        options,
        String(args.tool),
        JSON.parse(raw.trim() || '{}'),
      );
      console.log(JSON.stringify(result));
      if (result && typeof result === 'object' && 'error' in result)
        process.exitCode = 1;
    },
  });
}
const registrations: readonly CliCommandRegistration[] = [
  {
    name: 'status',
    command: status,
    visibility: 'public',
    bareBehavior: 'run',
  },
  {
    name: 'mcp',
    command: localCommand('mcp'),
    visibility: 'public',
    bareBehavior: 'run',
  },
  {
    name: 'call',
    command: localCommand('call'),
    visibility: 'public',
    bareBehavior: 'run',
  },
];
export const logseqCommand = registerCommandGroup(
  defineCommand({
    meta: {
      name: 'logseq',
      description: 'Inspect OneDrive graphs and run local Logseq MCP tools',
    },
    subCommands: buildRegisteredSubCommands(registrations),
  }),
  registrations,
);
