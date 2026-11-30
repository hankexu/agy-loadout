import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const distServer = path.join(repoRoot, 'dist', 'server.mjs');
const distHtml = path.join(repoRoot, 'dist', 'app.html');
if (!fs.existsSync(distServer) || !fs.existsSync(distHtml)) {
  console.error('Missing build artifacts in dist/. Run "npm run build" first.');
  process.exit(1);
}

const releaseDir = path.join(repoRoot, 'release');
fs.rmSync(releaseDir, { recursive: true, force: true });
fs.mkdirSync(releaseDir, { recursive: true });

function stageCommon(stageDir) {
  fs.mkdirSync(path.join(stageDir, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(stageDir, 'dist'), { recursive: true });
  fs.copyFileSync(path.join(repoRoot, 'plugin', 'plugin.json'), path.join(stageDir, 'plugin.json'));
  fs.copyFileSync(
    path.join(repoRoot, 'plugin', 'assets', 'logo.svg'),
    path.join(stageDir, 'assets', 'logo.svg'),
  );
  fs.copyFileSync(distServer, path.join(stageDir, 'dist', 'server.mjs'));
  fs.copyFileSync(distHtml, path.join(stageDir, 'dist', 'app.html'));
}

// 1. Unix archive (macOS / Linux): uses bin/start.sh
const unixStage = path.join(releaseDir, 'unix');
stageCommon(unixStage);
fs.mkdirSync(path.join(unixStage, 'bin'), { recursive: true });
fs.copyFileSync(
  path.join(repoRoot, 'plugin', 'mcp_config.json'),
  path.join(unixStage, 'mcp_config.json'),
);
const startSh = path.join(unixStage, 'bin', 'start.sh');
fs.copyFileSync(path.join(repoRoot, 'plugin', 'bin', 'start.sh'), startSh);
fs.chmodSync(startSh, 0o755);

const tarOut = path.join(releaseDir, 'agy-loadout.tar.gz');
execFileSync('tar', ['-czf', tarOut, '-C', unixStage, '.']);

// 2. Windows archive: native node entrypoint (no bash required)
const winStage = path.join(releaseDir, 'win');
stageCommon(winStage);
fs.writeFileSync(
  path.join(winStage, 'mcp_config.json'),
  `${JSON.stringify(
    {
      mcpServers: {
        loadout: {
          command: 'node',
          args: ['${PLUGIN_ROOT}/dist/server.mjs', '--data-dir=${PLUGIN_DATA}'],
        },
      },
    },
    null,
    2,
  )}\n`,
  'utf8',
);

const zipOut = path.join(releaseDir, 'agy-loadout.zip');
execFileSync('zip', ['-rq', zipOut, '.'], { cwd: winStage });

fs.rmSync(unixStage, { recursive: true, force: true });
fs.rmSync(winStage, { recursive: true, force: true });

console.log(`Packaged:\n  - ${tarOut}\n  - ${zipOut}`);
