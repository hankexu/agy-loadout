import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { UpdateInfo } from '../shared/types.js';
import { atomicWriteJson, readJsonSafe } from './fs-utils.js';

export const DEFAULT_REPO_SLUG = 'hankexu/agy-loadout';
export const FALLBACK_VERSION = '0.2.1';
const CHECK_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface PersistedUpdateState {
  autoCheck?: boolean;
  autoUpdate?: boolean;
  latestVersion?: string | null;
  releaseUrl?: string;
  releaseNotes?: string;
  publishedAt?: string | null;
  checkedAt?: string | null;
}

export interface UpdaterOptions {
  settingsPath: string;
  installDir: string;
  currentVersion?: string;
  repoSlug?: string;
  releaseApiUrl?: string;
  downloadBaseUrl?: string;
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);

  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export class PluginUpdater {
  readonly settingsPath: string;
  readonly installDir: string;
  readonly repoSlug: string;
  readonly releaseApiUrl: string;
  readonly downloadBaseUrl: string;
  private readonly explicitVersion?: string;
  private lastStatus: UpdateInfo['status'] = 'idle';
  private lastError?: string;

  constructor(options: UpdaterOptions) {
    this.settingsPath = options.settingsPath;
    this.installDir = options.installDir;
    this.explicitVersion = options.currentVersion;
    this.repoSlug = options.repoSlug || process.env.AGY_LOADOUT_REPO_SLUG || DEFAULT_REPO_SLUG;
    this.releaseApiUrl =
      options.releaseApiUrl ||
      process.env.AGY_LOADOUT_RELEASE_API_URL ||
      `https://api.github.com/repos/${this.repoSlug}/releases/latest`;
    this.downloadBaseUrl =
      options.downloadBaseUrl ||
      process.env.AGY_LOADOUT_DOWNLOAD_BASE_URL ||
      `https://github.com/${this.repoSlug}/releases/latest/download`;
  }

  getCurrentVersion(): string {
    if (this.explicitVersion) return this.explicitVersion;
    const manifest = readJsonSafe<{ version?: string }>(
      path.join(this.installDir, 'plugin.json'),
      {},
    );
    return typeof manifest.version === 'string' && manifest.version.trim()
      ? manifest.version.trim()
      : FALLBACK_VERSION;
  }

  private readState(): PersistedUpdateState {
    const all = readJsonSafe<Record<string, unknown>>(this.settingsPath, {});
    const upd = (all.update || {}) as PersistedUpdateState;
    return {
      autoCheck: typeof upd.autoCheck === 'boolean' ? upd.autoCheck : true,
      autoUpdate: typeof upd.autoUpdate === 'boolean' ? upd.autoUpdate : false,
      latestVersion: typeof upd.latestVersion === 'string' ? upd.latestVersion : null,
      releaseUrl:
        typeof upd.releaseUrl === 'string' && upd.releaseUrl
          ? upd.releaseUrl
          : `https://github.com/${this.repoSlug}/releases`,
      releaseNotes: typeof upd.releaseNotes === 'string' ? upd.releaseNotes : '',
      publishedAt: typeof upd.publishedAt === 'string' ? upd.publishedAt : null,
      checkedAt: typeof upd.checkedAt === 'string' ? upd.checkedAt : null,
    };
  }

  private writeState(patch: Partial<PersistedUpdateState>): PersistedUpdateState {
    const all = readJsonSafe<Record<string, unknown>>(this.settingsPath, {});
    const prev = this.readState();
    const next: PersistedUpdateState = { ...prev, ...patch };
    atomicWriteJson(this.settingsPath, { ...all, update: next });
    return next;
  }

  getUpdateInfo(): UpdateInfo {
    const currentVersion = this.getCurrentVersion();
    const state = this.readState();
    const latestVersion = state.latestVersion ?? null;
    const hasUpdate = Boolean(latestVersion && compareSemver(latestVersion, currentVersion) > 0);

    let status = this.lastStatus;
    if (status === 'idle' && latestVersion) {
      status = hasUpdate ? 'update_available' : 'up_to_date';
    }

    return {
      currentVersion,
      latestVersion,
      hasUpdate,
      releaseUrl: state.releaseUrl || `https://github.com/${this.repoSlug}/releases`,
      releaseNotes: state.releaseNotes || '',
      publishedAt: state.publishedAt ?? null,
      checkedAt: state.checkedAt ?? null,
      autoCheck: state.autoCheck ?? true,
      autoUpdate: state.autoUpdate ?? false,
      status,
      ...(this.lastError ? { error: this.lastError } : {}),
    };
  }

  setSettings(patch: { autoCheck?: boolean; autoUpdate?: boolean }): UpdateInfo {
    this.writeState(patch);
    return this.getUpdateInfo();
  }

  async checkForUpdates(options: { force?: boolean } = {}): Promise<UpdateInfo> {
    const state = this.readState();
    const force = Boolean(options.force);

    if (!force && !state.autoCheck) {
      return this.getUpdateInfo();
    }

    if (!force && state.checkedAt) {
      const elapsed = Date.now() - Date.parse(state.checkedAt);
      if (Number.isFinite(elapsed) && elapsed < CHECK_TTL_MS) {
        return this.getUpdateInfo();
      }
    }

    this.lastError = undefined;
    try {
      const resolved = await this.fetchLatestReleaseMeta();
      const latestVersion = resolved.latestVersion;
      const nowIso = new Date().toISOString();

      this.writeState({
        latestVersion,
        releaseUrl: resolved.releaseUrl || `https://github.com/${this.repoSlug}/releases`,
        releaseNotes: resolved.releaseNotes,
        publishedAt: resolved.publishedAt,
        checkedAt: nowIso,
      });

      const currentVersion = this.getCurrentVersion();
      const hasUpdate = Boolean(latestVersion && compareSemver(latestVersion, currentVersion) > 0);
      this.lastStatus = hasUpdate ? 'update_available' : 'up_to_date';

      if (hasUpdate && state.autoUpdate) {
        return await this.applyUpdate();
      }

      return this.getUpdateInfo();
    } catch (err: unknown) {
      this.lastStatus = 'error';
      this.lastError = err instanceof Error ? err.message : String(err);
      return this.getUpdateInfo();
    }
  }

  private async fetchLatestReleaseMeta(): Promise<{
    latestVersion: string | null;
    releaseUrl: string;
    releaseNotes: string;
    publishedAt: string | null;
  }> {
    const apiHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': `agy-loadout/${this.getCurrentVersion()}`,
    };
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (token) {
      apiHeaders.Authorization = `Bearer ${token}`;
    }

    // 1. Try GitHub REST API first (provides full release notes & published date)
    let apiError: Error | null = null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(this.releaseApiUrl, {
        headers: apiHeaders,
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (res.ok) {
        const data = (await res.json()) as {
          tag_name?: string;
          html_url?: string;
          body?: string;
          published_at?: string;
        };
        const latestVersion = (data.tag_name || '').trim().replace(/^v/i, '') || null;
        return {
          latestVersion,
          releaseUrl: data.html_url || `https://github.com/${this.repoSlug}/releases`,
          releaseNotes: typeof data.body === 'string' ? data.body.slice(0, 4000) : '',
          publishedAt: data.published_at || null,
        };
      }
      apiError = new Error(`GitHub API returned HTTP ${res.status}`);
    } catch (err: unknown) {
      apiError = err instanceof Error ? err : new Error(String(err));
    }

    // 2. Fallback: GitHub web /releases/latest redirect (no API rate limit!)
    const webLatestUrl = `https://github.com/${this.repoSlug}/releases/latest`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const webRes = await fetch(webLatestUrl, {
      method: 'HEAD',
      redirect: 'manual',
      headers: {
        'User-Agent': `agy-loadout/${this.getCurrentVersion()}`,
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    const location = webRes.headers.get('location') || webRes.url || '';
    const tagMatch = location.match(/\/releases\/tag\/([^/?#]+)/i);
    if (tagMatch && tagMatch[1]) {
      const rawTag = decodeURIComponent(tagMatch[1]);
      return {
        latestVersion: rawTag.replace(/^v/i, ''),
        releaseUrl: location.startsWith('http')
          ? location
          : `https://github.com/${this.repoSlug}/releases/tag/${rawTag}`,
        releaseNotes: '',
        publishedAt: null,
      };
    }

    throw apiError || new Error(`Unable to determine latest release from ${webLatestUrl}`);
  }

  async applyUpdate(): Promise<UpdateInfo> {
    this.lastError = undefined;
    const isWin = process.platform === 'win32';
    const assetName = isWin ? 'agy-loadout.zip' : 'agy-loadout.tar.gz';
    const assetUrl = `${this.downloadBaseUrl}/${assetName}`;
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-loadout-update-'));

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      const res = await fetch(assetUrl, {
        headers: {
          'User-Agent': `agy-loadout/${this.getCurrentVersion()}`,
        },
        redirect: 'follow',
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (!res.ok) {
        throw new Error(`Failed to download ${assetName} (HTTP ${res.status})`);
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1024) {
        throw new Error(`Downloaded ${assetName} appears incomplete (${buf.length} bytes).`);
      }

      const archivePath = path.join(tmpDir, assetName);
      const extractDir = path.join(tmpDir, 'extracted');
      fs.writeFileSync(archivePath, buf);
      fs.mkdirSync(extractDir, { recursive: true });

      if (isWin) {
        execFileSync(
          'powershell',
          [
            '-NoProfile',
            '-Command',
            `Expand-Archive -Path '${archivePath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`,
          ],
          { stdio: 'pipe' },
        );
      } else {
        execFileSync('tar', ['-xzf', archivePath, '-C', extractDir], { stdio: 'pipe' });
      }

      // Validate critical files before touching live installation
      const requiredFiles = ['plugin.json', 'mcp_config.json', 'dist/server.mjs', 'dist/app.html'];
      for (const rel of requiredFiles) {
        if (!fs.existsSync(path.join(extractDir, rel))) {
          throw new Error(`Update archive missing required file: ${rel}`);
        }
      }

      fs.mkdirSync(this.installDir, { recursive: true });
      fs.cpSync(extractDir, this.installDir, { recursive: true, force: true });

      if (!isWin) {
        const startSh = path.join(this.installDir, 'bin', 'start.sh');
        if (fs.existsSync(startSh)) {
          fs.chmodSync(startSh, 0o755);
        }
      }

      const newManifest = readJsonSafe<{ version?: string }>(
        path.join(this.installDir, 'plugin.json'),
        {},
      );
      if (newManifest.version) {
        this.writeState({ latestVersion: newManifest.version.replace(/^v/i, '') });
      }

      this.lastStatus = 'updated';
      void this.triggerRefreshBestEffort();
      return this.getUpdateInfo();
    } catch (err: unknown) {
      this.lastStatus = 'error';
      this.lastError = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  private async triggerRefreshBestEffort(): Promise<void> {
    const token = process.env.ANTIGRAVITY_CSRF_TOKEN;
    if (!token) return;
    const addr = process.env.ANTIGRAVITY_LS_ADDRESS || 'localhost:5387';
    try {
      await fetch(
        `http://${addr}/exa.language_server_pb.LanguageServerService/RefreshMcpServers`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-codeium-csrf-token': token,
          },
          body: JSON.stringify({ serverName: 'agy-loadout_loadout' }),
        },
      );
    } catch {
      // ignore if language server is not reachable from subprocess
    }
  }
}
