import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const targetDir =
  process.env.AGY_LOADOUT_INSTALL_DIR ||
  path.join(os.homedir(), '.gemini', 'config', 'plugins', 'agy-loadout');

const distServer = path.join(repoRoot, 'dist', 'server.mjs');
const distHtml = path.join(repoRoot, 'dist', 'app.html');

if (!fs.existsSync(distServer) || !fs.existsSync(distHtml)) {
  console.error('Missing build artifacts in dist/. Run "npm run build" first.');
  process.exit(1);
}

fs.mkdirSync(path.join(targetDir, 'assets'), { recursive: true });
fs.mkdirSync(path.join(targetDir, 'dist'), { recursive: true });

fs.copyFileSync(
  path.join(repoRoot, 'plugin', 'plugin.json'),
  path.join(targetDir, 'plugin.json'),
);
fs.copyFileSync(
  path.join(repoRoot, 'plugin', 'assets', 'logo.svg'),
  path.join(targetDir, 'assets', 'logo.svg'),
);
fs.copyFileSync(distServer, path.join(targetDir, 'dist', 'server.mjs'));
fs.copyFileSync(distHtml, path.join(targetDir, 'dist', 'app.html'));

if (process.platform === 'win32') {
  const winConfig = {
    mcpServers: {
      loadout: {
        command: 'node',
        args: ['${PLUGIN_ROOT}/dist/server.mjs', '--data-dir=${PLUGIN_DATA}'],
      },
    },
  };
  fs.writeFileSync(
    path.join(targetDir, 'mcp_config.json'),
    `${JSON.stringify(winConfig, null, 2)}\n`,
    'utf8',
  );
} else {
  fs.mkdirSync(path.join(targetDir, 'bin'), { recursive: true });
  fs.copyFileSync(
    path.join(repoRoot, 'plugin', 'mcp_config.json'),
    path.join(targetDir, 'mcp_config.json'),
  );
  const startShTarget = path.join(targetDir, 'bin', 'start.sh');
  fs.copyFileSync(path.join(repoRoot, 'plugin', 'bin', 'start.sh'), startShTarget);
  fs.chmodSync(startShTarget, 0o755);
}

console.log(`Installed agy-loadout plugin to ${targetDir}`);
