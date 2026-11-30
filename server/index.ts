import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { LoadoutStore } from './store.js';

const APP_URI = 'ui://agy-loadout/app.html';
const APP_MIME = 'text/html;profile=mcp-app';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseDataDirArg(): string | undefined {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--data-dir=')) {
      return arg.slice('--data-dir='.length);
    }
  }
  return process.env.AGY_LOADOUT_DATA_DIR || undefined;
}

function loadAppHtml(): string {
  const overridePath = process.env.AGY_LOADOUT_APP_HTML;
  const candidatePaths = [
    overridePath,
    path.join(__dirname, 'app.html'),
    path.resolve(__dirname, '../dist/app.html'),
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }
  throw new Error(`AGY Loadout UI bundle not found. Checked: ${candidatePaths.join(', ')}`);
}

const store = new LoadoutStore({ dataDir: parseDataDirArg() });

const server = new Server(
  { name: 'agy-loadout', version: '0.2.1' },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

const APP_ONLY_META = {
  ui: {
    visibility: ['app'],
  },
};

const ENTRYPOINT_META = {
  ui: {
    resourceUri: APP_URI,
  },
  'com.google.antigravity/ui': {
    entrypoints: [
      { type: 'aux_pane', title: 'AGY Loadout' },
      { type: 'global', title: 'AGY Loadout' },
    ],
  },
};

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: 'AGY Loadout',
      description: 'Interactive UI for managing global and per-project MCP Servers, Skills, and Plugins.',
      mimeType: APP_MIME,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource URI: ${request.params.uri}`);
  }
  const html = loadAppHtml();
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME,
        text: html,
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'open_loadout',
      title: 'AGY Loadout',
      description:
        'Open the AGY Loadout panel to manage global and per-project MCP Servers, Skills, and Plugins.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: {
            type: 'string',
            description: 'Optional project directory path to pre-select.',
          },
        },
      },
      _meta: ENTRYPOINT_META,
    },
    {
      name: 'loadout_get_snapshot',
      description: 'Fetch current global MCP, Skill, Plugin, and saved project state.',
      inputSchema: { type: 'object', properties: {} },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_set_language',
      description: 'Persist preferred UI language in plugin data.',
      inputSchema: {
        type: 'object',
        properties: {
          language: { type: 'string' },
        },
        required: ['language'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_check_update',
      description: 'Check GitHub Releases for a newer version of AGY Loadout.',
      inputSchema: {
        type: 'object',
        properties: {
          force: { type: 'boolean' },
        },
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_apply_update',
      description: 'Download and install the latest prebuilt release of AGY Loadout.',
      inputSchema: { type: 'object', properties: {} },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_set_update_settings',
      description: 'Update autoCheck and autoUpdate preferences.',
      inputSchema: {
        type: 'object',
        properties: {
          autoCheck: { type: 'boolean' },
          autoUpdate: { type: 'boolean' },
        },
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_toggle_global_mcp',
      description: 'Move an MCP server between global mcp_config.json and optional-plugins.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          enable: { type: 'boolean' },
        },
        required: ['name', 'enable'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_add_mcp',
      description: 'Add a new stdio or Streamable HTTP MCP server.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          transport: { type: 'string', enum: ['stdio', 'http'] },
          scope: { type: 'string', enum: ['global', 'optional'] },
          command: { type: 'string' },
          args: { type: 'array', items: { type: 'string' } },
          env: { type: 'object', additionalProperties: { type: 'string' } },
          url: { type: 'string' },
          headers: { type: 'object', additionalProperties: { type: 'string' } },
        },
        required: ['name', 'transport'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_delete_mcp',
      description: 'Delete a global or optional MCP server.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          scope: { type: 'string', enum: ['global', 'optional'] },
        },
        required: ['name', 'scope'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_toggle_global_skill',
      description: 'Move a skill between global skills and optional-skills.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          enable: { type: 'boolean' },
        },
        required: ['name', 'enable'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_delete_skill',
      description: 'Delete a global or optional skill directory.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          scope: { type: 'string', enum: ['global', 'optional'] },
        },
        required: ['name', 'scope'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_toggle_global_plugin',
      description: 'Move a plugin between global plugins and optional-plugins.',
      inputSchema: {
        type: 'object',
        properties: {
          dir: { type: 'string' },
          enable: { type: 'boolean' },
        },
        required: ['dir', 'enable'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_add_project',
      description: 'Add a project directory to saved projects.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
          name: { type: 'string' },
        },
        required: ['projectPath'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_remove_project',
      description: 'Remove a project from the saved projects list.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
        },
        required: ['projectPath'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_get_project_detail',
      description: 'Get per-project optional mounts and native .agents/ items.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
        },
        required: ['projectPath'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_toggle_project_item',
      description: 'Enable or disable an optional plugin/MCP or skill for a project.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
          kind: { type: 'string', enum: ['plugin', 'skill'] },
          itemName: { type: 'string' },
          enabled: { type: 'boolean' },
        },
        required: ['projectPath', 'kind', 'itemName', 'enabled'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_scope_to_project',
      description:
        'Move a global MCP, plugin, or skill to the optional repository and optionally enable it for the selected project.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
          kind: { type: 'string', enum: ['mcp', 'plugin', 'skill'] },
          id: { type: 'string' },
          enableForProject: { type: 'boolean' },
        },
        required: ['projectPath', 'kind', 'id', 'enableForProject'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_add_project_mcp',
      description: 'Create a project-exclusive MCP server under .agents/plugins/.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
          name: { type: 'string' },
          transport: { type: 'string', enum: ['stdio', 'http'] },
          command: { type: 'string' },
          args: { type: 'array', items: { type: 'string' } },
          env: { type: 'object', additionalProperties: { type: 'string' } },
          url: { type: 'string' },
          headers: { type: 'object', additionalProperties: { type: 'string' } },
        },
        required: ['projectPath', 'name', 'transport'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_delete_project_mcp',
      description: 'Delete a project-exclusive MCP server managed by AGY Loadout.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
          name: { type: 'string' },
        },
        required: ['projectPath', 'name'],
      },
      _meta: APP_ONLY_META,
    },
    {
      name: 'loadout_delete_project_skill',
      description: 'Delete a project-native skill directory under .agents/skills/.',
      inputSchema: {
        type: 'object',
        properties: {
          projectPath: { type: 'string' },
          name: { type: 'string' },
        },
        required: ['projectPath', 'name'],
      },
      _meta: APP_ONLY_META,
    },
  ],
}));

const AddMcpSchema = z.object({
  name: z.string(),
  transport: z.enum(['stdio', 'http']),
  scope: z.enum(['global', 'optional']).optional(),
  command: z.string().optional(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
  url: z.string().optional(),
  headers: z.record(z.string()).optional(),
});

function jsonResult(text: string, structuredContent: Record<string, unknown>) {
  return {
    content: [{ type: 'text' as const, text }],
    structuredContent,
  };
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: rawArgs } = request.params;
  const args = (rawArgs ?? {}) as Record<string, unknown>;

  try {
    switch (name) {
      case 'open_loadout': {
        const snapshot = store.getSnapshot();
        const initialProjectPath =
          typeof args.projectPath === 'string' && args.projectPath.trim()
            ? args.projectPath.trim()
            : undefined;
        return jsonResult(
          `Opened AGY Loadout (${snapshot.counts.globalMcps} global MCPs, ${snapshot.counts.globalSkills} global skills, ${snapshot.counts.globalPlugins} global plugins).`,
          { snapshot, initialProjectPath },
        );
      }

      case 'loadout_get_snapshot': {
        const snapshot = store.getSnapshot();
        return jsonResult('Loaded snapshot.', { snapshot });
      }

      case 'loadout_set_language': {
        const parsed = z.object({ language: z.string() }).parse(args);
        const snapshot = store.setLanguage(parsed.language);
        return jsonResult('Updated language.', { snapshot });
      }

      case 'loadout_check_update': {
        const parsed = z.object({ force: z.boolean().optional() }).parse(args);
        const update = await store.updater.checkForUpdates({ force: parsed.force });
        const snapshot = store.getSnapshot();
        return jsonResult('Checked for updates.', { snapshot, update });
      }

      case 'loadout_apply_update': {
        const update = await store.updater.applyUpdate();
        const snapshot = store.getSnapshot();
        return jsonResult('Applied update.', { snapshot, update });
      }

      case 'loadout_set_update_settings': {
        const parsed = z
          .object({
            autoCheck: z.boolean().optional(),
            autoUpdate: z.boolean().optional(),
          })
          .parse(args);
        const update = store.updater.setSettings(parsed);
        const snapshot = store.getSnapshot();
        return jsonResult('Updated update settings.', { snapshot, update });
      }

      case 'loadout_toggle_global_mcp': {
        const parsed = z.object({ name: z.string(), enable: z.boolean() }).parse(args);
        const snapshot = store.toggleGlobalMcp(parsed.name, parsed.enable);
        return jsonResult('Updated global MCP.', { snapshot });
      }

      case 'loadout_add_mcp': {
        const parsed = AddMcpSchema.parse(args);
        const snapshot = store.addMcp(parsed);
        return jsonResult('Added MCP server.', { snapshot });
      }

      case 'loadout_delete_mcp': {
        const parsed = z
          .object({ name: z.string(), scope: z.enum(['global', 'optional']) })
          .parse(args);
        const snapshot = store.deleteMcp(parsed.name, parsed.scope);
        return jsonResult('Deleted MCP server.', { snapshot });
      }

      case 'loadout_toggle_global_skill': {
        const parsed = z.object({ name: z.string(), enable: z.boolean() }).parse(args);
        const snapshot = store.toggleGlobalSkill(parsed.name, parsed.enable);
        return jsonResult('Updated global skill.', { snapshot });
      }

      case 'loadout_delete_skill': {
        const parsed = z
          .object({ name: z.string(), scope: z.enum(['global', 'optional']) })
          .parse(args);
        const snapshot = store.deleteSkill(parsed.name, parsed.scope);
        return jsonResult('Deleted skill.', { snapshot });
      }

      case 'loadout_toggle_global_plugin': {
        const parsed = z.object({ dir: z.string(), enable: z.boolean() }).parse(args);
        const snapshot = store.toggleGlobalPlugin(parsed.dir, parsed.enable);
        return jsonResult('Updated global plugin.', { snapshot });
      }

      case 'loadout_add_project': {
        const parsed = z
          .object({ projectPath: z.string(), name: z.string().optional() })
          .parse(args);
        const result = store.addProject(parsed.projectPath, parsed.name);
        return jsonResult('Added project.', result);
      }

      case 'loadout_remove_project': {
        const parsed = z.object({ projectPath: z.string() }).parse(args);
        const snapshot = store.removeProject(parsed.projectPath);
        return jsonResult('Removed project.', { snapshot });
      }

      case 'loadout_get_project_detail': {
        const parsed = z.object({ projectPath: z.string() }).parse(args);
        const project = store.getProjectDetail(parsed.projectPath);
        return jsonResult('Loaded project detail.', { project });
      }

      case 'loadout_toggle_project_item': {
        const parsed = z
          .object({
            projectPath: z.string(),
            kind: z.enum(['plugin', 'skill']),
            itemName: z.string(),
            enabled: z.boolean(),
          })
          .parse(args);
        const result = store.toggleProjectOptionalItem(
          parsed.projectPath,
          parsed.kind,
          parsed.itemName,
          parsed.enabled,
        );
        return jsonResult('Updated project item.', result);
      }

      case 'loadout_scope_to_project': {
        const parsed = z
          .object({
            projectPath: z.string(),
            kind: z.enum(['mcp', 'plugin', 'skill']),
            id: z.string(),
            enableForProject: z.boolean(),
          })
          .parse(args);
        const result = store.scopeGlobalItemToProject(
          parsed.projectPath,
          parsed.kind,
          parsed.id,
          parsed.enableForProject,
        );
        return jsonResult('Converted global item to per-project scope.', result);
      }

      case 'loadout_add_project_mcp': {
        const parsed = AddMcpSchema.extend({ projectPath: z.string() }).parse(args);
        const result = store.addProjectLocalMcp(parsed.projectPath, parsed);
        return jsonResult('Added project-local MCP.', result);
      }

      case 'loadout_delete_project_mcp': {
        const parsed = z.object({ projectPath: z.string(), name: z.string() }).parse(args);
        const result = store.deleteProjectLocalMcp(parsed.projectPath, parsed.name);
        return jsonResult('Deleted project-local MCP.', result);
      }

      case 'loadout_delete_project_skill': {
        const parsed = z.object({ projectPath: z.string(), name: z.string() }).parse(args);
        const result = store.deleteProjectSkill(parsed.projectPath, parsed.name);
        return jsonResult('Deleted project skill.', result);
      }

      default:
        return {
          isError: true,
          content: [{ type: 'text' as const, text: `Unknown tool: ${name}` }],
        };
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [{ type: 'text' as const, text: message }],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('agy-loadout server error:', err);
  process.exit(1);
});
