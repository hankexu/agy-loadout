import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

function createTempHome() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-loadout-test-'));
  const configDir = path.join(tmp, '.gemini', 'config');
  fs.mkdirSync(path.join(configDir, 'skills', 'demo-skill'), { recursive: true });
  fs.mkdirSync(path.join(configDir, 'plugins', 'demo-plugin', 'skills', 'sub-skill'), {
    recursive: true,
  });
  fs.mkdirSync(path.join(configDir, 'plugins', 'agy-loadout'), { recursive: true });

  fs.writeFileSync(
    path.join(configDir, 'mcp_config.json'),
    JSON.stringify(
      {
        mcpServers: {
          myapi: {
            serverUrl: 'https://api.example.com/mcp',
            headers: {
              Authorization: 'Bearer sk-super-secret-token-12345',
              'X-Team': 'platform',
            },
          },
        },
      },
      null,
      2,
    ),
  );

  fs.writeFileSync(
    path.join(configDir, 'skills', 'demo-skill', 'SKILL.md'),
    '---\nname: Demo Skill\ndescription: A helpful demo skill\n---\n# Demo\n',
  );

  fs.writeFileSync(
    path.join(configDir, 'plugins', 'demo-plugin', 'plugin.json'),
    JSON.stringify({ name: 'demo-plugin', description: 'Demo plugin bundle' }),
  );
  fs.writeFileSync(
    path.join(configDir, 'plugins', 'agy-loadout', 'plugin.json'),
    JSON.stringify({ name: 'agy-loadout', displayName: 'AGY Loadout' }),
  );

  return tmp;
}

function sendJsonRpc(child, id, method, params = {}) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const onData = (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed.id === id) {
            child.stdout.off('data', onData);
            resolve(parsed);
          }
        } catch {
          // ignore non-json lines
        }
      }
    };
    child.stdout.on('data', onData);
    child.once('error', reject);
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
}

test('MCP server protocol, visibility, global toggles, and non-destructive project edits', async () => {
  const tmpHome = createTempHome();
  const dataDir = path.join(tmpHome, 'plugin-data');
  const projectDir = path.join(tmpHome, 'my-project');
  fs.mkdirSync(path.join(projectDir, '.agents'), { recursive: true });

  // Pre-seed custom hand-written entries & inherits in project .agents/plugins.json
  const pluginsJsonPath = path.join(projectDir, '.agents', 'plugins.json');
  fs.writeFileSync(
    pluginsJsonPath,
    JSON.stringify(
      {
        inherits: [{ path: '/shared/team-plugins.json' }],
        entries: [{ path: 'local/custom-plugins' }],
      },
      null,
      2,
    ),
  );

  // Seed ~/.gemini/config/projects/*.json to verify automatic project discovery & deduplication
  const projectsMetaDir = path.join(tmpHome, '.gemini', 'config', 'projects');
  fs.mkdirSync(projectsMetaDir, { recursive: true });
  fs.writeFileSync(
    path.join(projectsMetaDir, 'p1.json'),
    JSON.stringify({
      id: 'p1',
      name: 'my-project',
      projectResources: {
        resources: [{ gitFolder: { folderUri: `file://${projectDir}` } }],
      },
    }),
  );
  fs.writeFileSync(
    path.join(projectsMetaDir, 'p2-sidecar.json'),
    JSON.stringify({
      id: 'p2',
      name: 'some-sidecar-job',
      projectResources: {
        resources: [{ folderUri: `file://${projectDir}` }],
      },
      sidecar: { sidecarId: 'some-sidecar-job' },
    }),
  );
  fs.writeFileSync(
    path.join(projectsMetaDir, 'p3-virtual.json'),
    JSON.stringify({
      id: 'p3',
      name: 'virtual-sidecar',
      projectResources: {},
    }),
  );

  const serverPath = path.join(repoRoot, 'dist', 'server.mjs');
  assert.ok(fs.existsSync(serverPath), 'dist/server.mjs must exist before running tests');

  const child = spawn(process.execPath, [serverPath, `--data-dir=${dataDir}`], {
    env: { ...process.env, HOME: tmpHome },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  try {
    // 1. Initialize
    const initRes = await sendJsonRpc(child, 1, 'initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' },
    });
    assert.ok(initRes.result.serverInfo.name === 'agy-loadout');

    // 2. List tools & verify visibility boundary
    const toolsRes = await sendJsonRpc(child, 2, 'tools/list');
    const tools = toolsRes.result.tools;
    const modelVisible = tools.filter(
      (t) => !(t._meta?.ui?.visibility?.length === 1 && t._meta.ui.visibility[0] === 'app'),
    );
    assert.equal(modelVisible.length, 1);
    assert.equal(modelVisible[0].name, 'open_loadout');
    assert.equal(modelVisible[0]._meta.ui.resourceUri, 'ui://agy-loadout/app.html');
    assert.equal(modelVisible[0]._meta['com.google.antigravity/ui'].entrypoints.length, 2);

    // 3. Read UI resource
    const resRead = await sendJsonRpc(child, 3, 'resources/read', {
      uri: 'ui://agy-loadout/app.html',
    });
    assert.equal(resRead.result.contents[0].mimeType, 'text/html;profile=mcp-app');
    assert.ok(resRead.result.contents[0].text.includes('<div id="root">'));

    // 4. Open loadout & verify masked secret
    const openRes = await sendJsonRpc(child, 4, 'tools/call', {
      name: 'open_loadout',
      arguments: {},
    });
    const snap1 = openRes.result.structuredContent.snapshot;
    assert.equal(snap1.counts.globalMcps, 1);
    assert.equal(snap1.counts.globalSkills, 1);
    assert.equal(snap1.projects.length, 1);
    assert.equal(snap1.projects[0].name, 'my-project');
    assert.equal(snap1.projects[0].path, projectDir);
    const myapi = snap1.mcps.find((m) => m.name === 'myapi');
    const authHeader = myapi.headers.find((h) => h.key === 'Authorization');
    assert.equal(authHeader.sensitive, true);
    assert.ok(!authHeader.maskedValue.includes('super-secret'));

    // 5. Disable global MCP -> moves to optional-plugins & creates backup
    const disableRes = await sendJsonRpc(child, 5, 'tools/call', {
      name: 'loadout_toggle_global_mcp',
      arguments: { name: 'myapi', enable: false },
    });
    assert.equal(disableRes.result.structuredContent.snapshot.counts.globalMcps, 0);
    assert.equal(disableRes.result.structuredContent.snapshot.counts.optionalMcps, 1);
    assert.ok(fs.existsSync(path.join(tmpHome, '.gemini', 'config', 'mcp_config.json.agy-loadout.bak')));

    // 6. Add project & enable optional MCP myapi -> non-destructive merge
    await sendJsonRpc(child, 6, 'tools/call', {
      name: 'loadout_add_project',
      arguments: { projectPath: projectDir },
    });
    const mountRes = await sendJsonRpc(child, 7, 'tools/call', {
      name: 'loadout_toggle_project_item',
      arguments: { projectPath: projectDir, kind: 'plugin', itemName: 'myapi', enabled: true },
    });
    assert.deepEqual(mountRes.result.structuredContent.project.enabledOptionalPlugins, ['myapi']);
    const writtenPluginsJson = JSON.parse(fs.readFileSync(pluginsJsonPath, 'utf8'));
    assert.equal(writtenPluginsJson.inherits.length, 1);
    assert.equal(writtenPluginsJson.entries.length, 2);
    assert.deepEqual(writtenPluginsJson.entries[1], {
      path: '~/.gemini/optional-plugins',
      include_only: ['myapi'],
    });

    // 7. Uncheck optional MCP -> removes optional-plugins entry cleanly while preserving custom entry
    await sendJsonRpc(child, 8, 'tools/call', {
      name: 'loadout_toggle_project_item',
      arguments: { projectPath: projectDir, kind: 'plugin', itemName: 'myapi', enabled: false },
    });
    const cleanedPluginsJson = JSON.parse(fs.readFileSync(pluginsJsonPath, 'utf8'));
    assert.equal(cleanedPluginsJson.entries.length, 1);
    assert.equal(cleanedPluginsJson.entries[0].path, 'local/custom-plugins');

    // 8. Protect self plugin from being moved
    const selfMove = await sendJsonRpc(child, 9, 'tools/call', {
      name: 'loadout_toggle_global_plugin',
      arguments: { dir: 'agy-loadout', enable: false },
    });
    assert.equal(selfMove.result.isError, true);

    // 9. Re-enable global MCP -> restores exact secret intact
    await sendJsonRpc(child, 10, 'tools/call', {
      name: 'loadout_toggle_global_mcp',
      arguments: { name: 'myapi', enable: true },
    });
    const restoredGlobal = JSON.parse(
      fs.readFileSync(path.join(tmpHome, '.gemini', 'config', 'mcp_config.json'), 'utf8'),
    );
    assert.equal(
      restoredGlobal.mcpServers.myapi.headers.Authorization,
      'Bearer sk-super-secret-token-12345',
    );
    // 10. One-click scope global plugin to current project only
    const scopeRes = await sendJsonRpc(child, 11, 'tools/call', {
      name: 'loadout_scope_to_project',
      arguments: {
        projectPath: projectDir,
        kind: 'plugin',
        id: 'demo-plugin',
        enableForProject: true,
      },
    });
    assert.equal(scopeRes.result.isError, undefined);
    assert.equal(
      scopeRes.result.structuredContent.snapshot.plugins.find((p) => p.dir === 'demo-plugin')
        .status,
      'optional',
    );
    assert.deepEqual(scopeRes.result.structuredContent.project.enabledOptionalPlugins, [
      'demo-plugin',
    ]);

    // 11. Delete global skill
    const delSkillRes = await sendJsonRpc(child, 12, 'tools/call', {
      name: 'loadout_delete_skill',
      arguments: { name: 'demo-skill', scope: 'global' },
    });
    assert.equal(delSkillRes.result.isError, undefined);
    assert.equal(delSkillRes.result.structuredContent.snapshot.counts.globalSkills, 0);
    assert.equal(
      fs.existsSync(path.join(tmpHome, '.gemini', 'config', 'skills', 'demo-skill')),
      false,
    );

    // 12. Persist language preference
    const langRes = await sendJsonRpc(child, 13, 'tools/call', {
      name: 'loadout_set_language',
      arguments: { language: 'ar' },
    });
    assert.equal(langRes.result.isError, undefined);
    assert.equal(langRes.result.structuredContent.snapshot.language, 'ar');

    // 13. Persist update settings
    const updRes = await sendJsonRpc(child, 14, 'tools/call', {
      name: 'loadout_set_update_settings',
      arguments: { autoCheck: false, autoUpdate: true },
    });
    assert.equal(updRes.result.isError, undefined);
    assert.equal(updRes.result.structuredContent.update.autoCheck, false);
    assert.equal(updRes.result.structuredContent.update.autoUpdate, true);
  } finally {
    child.kill();
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});
