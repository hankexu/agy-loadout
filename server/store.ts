import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AddMcpInput,
  GlobalSnapshot,
  KeyValuePreview,
  MaskedMcpServerInfo,
  McpServerConfig,
  PluginInfo,
  ProjectDetail,
  ProjectNativePlugin,
  ProjectNativeSkill,
  SavedProjectSummary,
  SkillInfo,
} from '../shared/types.js';
import {
  atomicWriteJson,
  backupFileOnce,
  ensureDir,
  expandHome,
  maskSecretValue,
  moveDirSafe,
  normalizeSafeName,
  parseSkillFrontmatter,
  readJsonSafe,
} from './fs-utils.js';
import { PluginUpdater } from './updater.js';

interface McpConfigFile {
  mcpServers?: Record<string, McpServerConfig>;
  [key: string]: unknown;
}

interface ManifestEntry {
  path: string;
  include_only?: string[];
  exclude?: string[];
  [key: string]: unknown;
}

interface CustomizationManifest {
  inherits?: ManifestEntry[];
  entries?: ManifestEntry[];
  [key: string]: unknown;
}

interface ProjectsStoreFile {
  projects: Array<{ path: string; name?: string }>;
}

const SELF_PLUGIN_DIR = 'agy-loadout';
const MCP_WRAPPER_MARKER = '.agy-loadout-mcp.json';
const OPTIONAL_PLUGINS_REL = '~/.gemini/optional-plugins';
const OPTIONAL_SKILLS_REL = '~/.gemini/optional-skills';

export interface LoadoutStoreOptions {
  homeDir?: string;
  dataDir?: string;
  installDir?: string;
  currentVersion?: string;
  releaseApiUrl?: string;
  downloadBaseUrl?: string;
}

export class LoadoutStore {
  readonly homeDir: string;
  readonly dataDir: string;
  readonly geminiConfigDir: string;
  readonly globalMcpConfigPath: string;
  readonly globalSkillsDir: string;
  readonly globalPluginsDir: string;
  readonly agyProjectsDir: string;
  readonly optionalPluginsDir: string;
  readonly optionalSkillsDir: string;
  readonly projectsStorePath: string;
  readonly settingsPath: string;
  readonly updater: PluginUpdater;

  constructor(options: LoadoutStoreOptions = {}) {
    this.homeDir = options.homeDir || os.homedir();
    this.geminiConfigDir = path.join(this.homeDir, '.gemini', 'config');
    this.globalMcpConfigPath = path.join(this.geminiConfigDir, 'mcp_config.json');
    this.globalSkillsDir = path.join(this.geminiConfigDir, 'skills');
    this.globalPluginsDir = path.join(this.geminiConfigDir, 'plugins');
    this.agyProjectsDir = path.join(this.geminiConfigDir, 'projects');
    this.optionalPluginsDir = path.join(this.homeDir, '.gemini', 'optional-plugins');
    this.optionalSkillsDir = path.join(this.homeDir, '.gemini', 'optional-skills');
    this.dataDir =
      options.dataDir || path.join(this.homeDir, '.gemini', 'antigravity', 'plugin-data', 'agy-loadout');
    this.projectsStorePath = path.join(this.dataDir, 'projects.json');
    this.settingsPath = path.join(this.dataDir, 'settings.json');
    this.updater = new PluginUpdater({
      settingsPath: this.settingsPath,
      installDir: options.installDir || path.join(this.globalPluginsDir, SELF_PLUGIN_DIR),
      currentVersion: options.currentVersion,
      releaseApiUrl: options.releaseApiUrl,
      downloadBaseUrl: options.downloadBaseUrl,
    });
  }

  getLanguage(): string {
    const settings = readJsonSafe<{ language?: string }>(this.settingsPath, {});
    return typeof settings.language === 'string' && settings.language.trim()
      ? settings.language.trim()
      : 'auto';
  }

  setLanguage(language: string): GlobalSnapshot {
    const settings = readJsonSafe<Record<string, unknown>>(this.settingsPath, {});
    atomicWriteJson(this.settingsPath, { ...settings, language: language.trim() || 'auto' });
    return this.getSnapshot();
  }

  getSnapshot(): GlobalSnapshot {
    const mcps = this.listMcps();
    const skills = this.listSkills();
    const plugins = this.listPlugins();
    const projects = this.listProjects();

    return {
      language: this.getLanguage(),
      update: this.updater.getUpdateInfo(),
      counts: {
        globalMcps: mcps.filter((m) => m.status === 'global').length,
        globalSkills: skills.filter((s) => s.status === 'global').length,
        globalPlugins: plugins.filter((p) => p.status === 'global').length,
        optionalMcps: mcps.filter((m) => m.status === 'optional').length,
        optionalSkills: skills.filter((s) => s.status === 'optional').length,
        optionalPlugins: plugins.filter((p) => p.status === 'optional').length,
      },
      mcps,
      skills,
      plugins,
      projects,
      paths: {
        geminiConfigDir: this.geminiConfigDir,
        optionalPluginsDir: this.optionalPluginsDir,
        optionalSkillsDir: this.optionalSkillsDir,
      },
    };
  }

  // -------------------------
  // MCP Servers
  // -------------------------

  listMcps(): MaskedMcpServerInfo[] {
    const result: MaskedMcpServerInfo[] = [];

    const globalCfg = readJsonSafe<McpConfigFile>(this.globalMcpConfigPath, {});
    const globalServers = globalCfg.mcpServers || {};
    for (const [name, cfg] of Object.entries(globalServers)) {
      if (cfg && typeof cfg === 'object') {
        result.push(this.formatMcpInfo(name, cfg, 'global'));
      }
    }

    for (const dirName of this.listSubdirs(this.optionalPluginsDir)) {
      const dirPath = path.join(this.optionalPluginsDir, dirName);
      if (!this.isManagedMcpWrapper(dirPath)) continue;
      const cfgFile = readJsonSafe<McpConfigFile>(path.join(dirPath, 'mcp_config.json'), {});
      const servers = cfgFile.mcpServers || {};
      const entry = servers[dirName] || Object.values(servers)[0];
      if (entry && typeof entry === 'object') {
        result.push(this.formatMcpInfo(dirName, entry, 'optional'));
      }
    }

    return result.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'global' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  toggleGlobalMcp(rawName: string, enable: boolean): GlobalSnapshot {
    const name = normalizeSafeName(rawName);
    const globalCfg = readJsonSafe<McpConfigFile>(this.globalMcpConfigPath, { mcpServers: {} });
    const servers = { ...(globalCfg.mcpServers || {}) };
    const wrapperDir = path.join(this.optionalPluginsDir, name);

    if (!enable) {
      const existing = servers[name];
      if (!existing) {
        throw new Error(`Global MCP server "${name}" not found.`);
      }
      if (fs.existsSync(wrapperDir)) {
        throw new Error(`Optional entry "${name}" already exists in ${this.optionalPluginsDir}.`);
      }
      this.writeMcpWrapperPlugin(wrapperDir, name, existing);
      delete servers[name];
      backupFileOnce(this.globalMcpConfigPath);
      atomicWriteJson(this.globalMcpConfigPath, { ...globalCfg, mcpServers: servers });
    } else {
      if (!this.isManagedMcpWrapper(wrapperDir)) {
        throw new Error(`Optional MCP server "${name}" not found.`);
      }
      if (servers[name]) {
        throw new Error(`Global MCP server "${name}" already exists.`);
      }
      const wrapperCfg = readJsonSafe<McpConfigFile>(path.join(wrapperDir, 'mcp_config.json'), {});
      const wrapperServers = wrapperCfg.mcpServers || {};
      const entry = wrapperServers[name] || Object.values(wrapperServers)[0];
      if (!entry) {
        throw new Error(`No MCP server config found inside ${wrapperDir}.`);
      }
      servers[name] = entry;
      backupFileOnce(this.globalMcpConfigPath);
      atomicWriteJson(this.globalMcpConfigPath, { ...globalCfg, mcpServers: servers });
      fs.rmSync(wrapperDir, { recursive: true, force: true });
    }

    return this.getSnapshot();
  }

  addMcp(input: AddMcpInput): GlobalSnapshot {
    const name = normalizeSafeName(input.name);
    const scope = input.scope || 'global';
    const config = this.buildMcpServerConfig(input);

    const globalCfg = readJsonSafe<McpConfigFile>(this.globalMcpConfigPath, { mcpServers: {} });
    const servers = { ...(globalCfg.mcpServers || {}) };
    const wrapperDir = path.join(this.optionalPluginsDir, name);

    if (servers[name] || fs.existsSync(wrapperDir)) {
      throw new Error(`An MCP server or optional plugin named "${name}" already exists.`);
    }

    if (scope === 'global') {
      servers[name] = config;
      backupFileOnce(this.globalMcpConfigPath);
      atomicWriteJson(this.globalMcpConfigPath, { ...globalCfg, mcpServers: servers });
    } else {
      this.writeMcpWrapperPlugin(wrapperDir, name, config);
    }

    return this.getSnapshot();
  }

  deleteMcp(rawName: string, scope: 'global' | 'optional'): GlobalSnapshot {
    const name = normalizeSafeName(rawName);
    if (scope === 'global') {
      const globalCfg = readJsonSafe<McpConfigFile>(this.globalMcpConfigPath, { mcpServers: {} });
      const servers = { ...(globalCfg.mcpServers || {}) };
      if (!servers[name]) {
        throw new Error(`Global MCP server "${name}" not found.`);
      }
      delete servers[name];
      backupFileOnce(this.globalMcpConfigPath);
      atomicWriteJson(this.globalMcpConfigPath, { ...globalCfg, mcpServers: servers });
    } else {
      const wrapperDir = path.join(this.optionalPluginsDir, name);
      if (!this.isManagedMcpWrapper(wrapperDir)) {
        throw new Error(`Optional MCP server "${name}" not found.`);
      }
      fs.rmSync(wrapperDir, { recursive: true, force: true });
    }
    return this.getSnapshot();
  }

  // -------------------------
  // Skills
  // -------------------------

  listSkills(): SkillInfo[] {
    const items: SkillInfo[] = [];

    for (const dirName of this.listSubdirs(this.globalSkillsDir)) {
      const dirPath = path.join(this.globalSkillsDir, dirName);
      const { title, description } = parseSkillFrontmatter(path.join(dirPath, 'SKILL.md'), dirName);
      items.push({ name: dirName, title, description, status: 'global', path: dirPath });
    }

    for (const dirName of this.listSubdirs(this.optionalSkillsDir)) {
      const dirPath = path.join(this.optionalSkillsDir, dirName);
      const { title, description } = parseSkillFrontmatter(path.join(dirPath, 'SKILL.md'), dirName);
      items.push({ name: dirName, title, description, status: 'optional', path: dirPath });
    }

    return items.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'global' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  toggleGlobalSkill(rawName: string, enable: boolean): GlobalSnapshot {
    const name = normalizeSafeName(rawName);
    const globalPath = path.join(this.globalSkillsDir, name);
    const optionalPath = path.join(this.optionalSkillsDir, name);

    if (!enable) {
      moveDirSafe(globalPath, optionalPath);
    } else {
      moveDirSafe(optionalPath, globalPath);
    }
    return this.getSnapshot();
  }

  deleteSkill(rawName: string, scope: 'global' | 'optional'): GlobalSnapshot {
    const name = normalizeSafeName(rawName);
    const baseDir = scope === 'global' ? this.globalSkillsDir : this.optionalSkillsDir;
    const targetPath = path.join(baseDir, name);
    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isDirectory()) {
      throw new Error(`Skill "${name}" not found in ${scope} skills.`);
    }
    fs.rmSync(targetPath, { recursive: true, force: true });
    return this.getSnapshot();
  }

  // -------------------------
  // Plugins
  // -------------------------

  listPlugins(): PluginInfo[] {
    const items: PluginInfo[] = [];

    for (const dirName of this.listSubdirs(this.globalPluginsDir)) {
      const dirPath = path.join(this.globalPluginsDir, dirName);
      if (!fs.existsSync(path.join(dirPath, 'plugin.json'))) continue;
      items.push(this.inspectPluginDir(dirName, dirPath, 'global'));
    }

    for (const dirName of this.listSubdirs(this.optionalPluginsDir)) {
      const dirPath = path.join(this.optionalPluginsDir, dirName);
      if (this.isManagedMcpWrapper(dirPath)) continue;
      if (!fs.existsSync(path.join(dirPath, 'plugin.json'))) continue;
      items.push(this.inspectPluginDir(dirName, dirPath, 'optional'));
    }

    return items.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'global' ? -1 : 1;
      return a.dir.localeCompare(b.dir);
    });
  }

  toggleGlobalPlugin(rawDir: string, enable: boolean): GlobalSnapshot {
    const dir = normalizeSafeName(rawDir);
    if (dir === SELF_PLUGIN_DIR) {
      throw new Error('Cannot move AGY Loadout itself out of global plugins.');
    }
    const globalPath = path.join(this.globalPluginsDir, dir);
    const optionalPath = path.join(this.optionalPluginsDir, dir);

    if (!enable) {
      moveDirSafe(globalPath, optionalPath);
    } else {
      moveDirSafe(optionalPath, globalPath);
    }
    return this.getSnapshot();
  }

  // -------------------------
  // Projects (auto-discovered from ~/.gemini/config/projects + optional saved overrides)
  // -------------------------

  listProjects(): SavedProjectSummary[] {
    const discovered = this.discoverAntigravityProjects();
    const byPath = new Map<string, { path: string; name?: string; mtimeMs: number }>();

    for (const item of discovered) {
      byPath.set(item.path, item);
    }

    const store = readJsonSafe<ProjectsStoreFile>(this.projectsStorePath, { projects: [] });
    const savedList = Array.isArray(store.projects) ? store.projects : [];
    for (const entry of savedList) {
      const resolved = path.resolve(expandHome(entry.path.trim(), this.homeDir));
      if (!byPath.has(resolved)) {
        byPath.set(resolved, { path: resolved, name: entry.name, mtimeMs: 0 });
      }
    }

    const sorted = Array.from(byPath.values()).sort((a, b) => {
      if (b.mtimeMs !== a.mtimeMs) return b.mtimeMs - a.mtimeMs;
      return (a.name || a.path).localeCompare(b.name || b.path);
    });

    return sorted.map((entry) => this.summarizeProject(entry.path, entry.name));
  }

  private discoverAntigravityProjects(): Array<{
    path: string;
    name: string;
    mtimeMs: number;
    isSidecar: boolean;
  }> {
    if (!fs.existsSync(this.agyProjectsDir)) return [];

    const byPath = new Map<
      string,
      { path: string; name: string; mtimeMs: number; isSidecar: boolean }
    >();

    let files: fs.Dirent[] = [];
    try {
      files = fs
        .readdirSync(this.agyProjectsDir, { withFileTypes: true })
        .filter((d) => d.isFile() && d.name.endsWith('.json'));
    } catch {
      return [];
    }

    for (const file of files) {
      const filePath = path.join(this.agyProjectsDir, file.name);
      const data = readJsonSafe<Record<string, unknown>>(filePath, {});
      const projectResources = data.projectResources as
        | { resources?: Array<Record<string, unknown>> }
        | undefined;
      const resources = Array.isArray(projectResources?.resources)
        ? projectResources.resources
        : [];
      if (resources.length === 0) continue;

      const isSidecar = Boolean(data.sidecar);
      const rawName = typeof data.name === 'string' ? data.name.trim() : '';
      let mtimeMs = 0;
      try {
        mtimeMs = fs.statSync(filePath).mtimeMs;
      } catch {
        mtimeMs = 0;
      }

      for (const res of resources) {
        const uri = this.extractFolderUri(res);
        if (!uri) continue;
        const localPath = this.uriToLocalPath(uri);
        if (!localPath) continue;

        const resolved = path.resolve(localPath);
        const displayName = rawName || path.basename(resolved) || resolved;
        const existing = byPath.get(resolved);

        if (!existing) {
          byPath.set(resolved, { path: resolved, name: displayName, mtimeMs, isSidecar });
        } else {
          // Prefer non-sidecar workspace entry name over sidecar entry pointing to same folder
          const preferNew = existing.isSidecar && !isSidecar;
          byPath.set(resolved, {
            path: resolved,
            name: preferNew ? displayName : existing.name,
            mtimeMs: Math.max(existing.mtimeMs, mtimeMs),
            isSidecar: existing.isSidecar && isSidecar,
          });
        }
      }
    }

    return Array.from(byPath.values());
  }

  private extractFolderUri(resource: Record<string, unknown>): string | null {
    if (typeof resource.folderUri === 'string' && resource.folderUri.trim()) {
      return resource.folderUri.trim();
    }
    const gitFolder = resource.gitFolder as Record<string, unknown> | undefined;
    if (gitFolder && typeof gitFolder.folderUri === 'string' && gitFolder.folderUri.trim()) {
      return gitFolder.folderUri.trim();
    }
    const workspaceFolder = resource.workspaceFolder as Record<string, unknown> | undefined;
    if (
      workspaceFolder &&
      typeof workspaceFolder.folderUri === 'string' &&
      workspaceFolder.folderUri.trim()
    ) {
      return workspaceFolder.folderUri.trim();
    }
    return null;
  }

  private uriToLocalPath(uri: string): string | null {
    if (uri.startsWith('file://')) {
      try {
        return fileURLToPath(uri);
      } catch {
        return decodeURIComponent(uri.replace(/^file:\/\//, ''));
      }
    }
    if (uri.startsWith('/') || uri.startsWith('~/')) {
      return expandHome(uri, this.homeDir);
    }
    return null;
  }

  addProject(rawProjectPath: string, customName?: string): {
    snapshot: GlobalSnapshot;
    project: ProjectDetail;
  } {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Directory does not exist: ${resolved}`);
    }

    const store = readJsonSafe<ProjectsStoreFile>(this.projectsStorePath, { projects: [] });
    const projects = Array.isArray(store.projects) ? [...store.projects] : [];
    const existingIdx = projects.findIndex((p) => path.resolve(p.path) === resolved);
    const label = customName?.trim() || path.basename(resolved) || resolved;

    if (existingIdx >= 0) {
      projects[existingIdx] = { path: resolved, name: label };
    } else {
      projects.push({ path: resolved, name: label });
    }

    atomicWriteJson(this.projectsStorePath, { projects });
    return {
      snapshot: this.getSnapshot(),
      project: this.getProjectDetail(resolved),
    };
  }

  removeProject(rawProjectPath: string): GlobalSnapshot {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    const store = readJsonSafe<ProjectsStoreFile>(this.projectsStorePath, { projects: [] });
    const projects = (Array.isArray(store.projects) ? store.projects : []).filter(
      (p) => path.resolve(p.path) !== resolved,
    );
    atomicWriteJson(this.projectsStorePath, { projects });
    return this.getSnapshot();
  }

  getProjectDetail(rawProjectPath: string): ProjectDetail {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    const discovered = this.discoverAntigravityProjects().find((p) => p.path === resolved);
    const store = readJsonSafe<ProjectsStoreFile>(this.projectsStorePath, { projects: [] });
    const saved = (store.projects || []).find((p) => path.resolve(p.path) === resolved);
    const name = discovered?.name || saved?.name || path.basename(resolved) || resolved;
    const exists = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory();

    if (!exists) {
      return {
        path: resolved,
        name,
        exists: false,
        enabledOptionalPlugins: [],
        enabledOptionalSkills: [],
        nativePlugins: [],
        nativeSkills: [],
        hasOtherPluginEntries: false,
        hasOtherSkillEntries: false,
      };
    }

    const pluginsManifestPath = path.join(resolved, '.agents', 'plugins.json');
    const skillsManifestPath = path.join(resolved, '.agents', 'skills.json');

    const pluginsRead = this.readOptionalSelection(pluginsManifestPath, OPTIONAL_PLUGINS_REL, this.optionalPluginsDir);
    const skillsRead = this.readOptionalSelection(skillsManifestPath, OPTIONAL_SKILLS_REL, this.optionalSkillsDir);

    const nativePluginsDir = path.join(resolved, '.agents', 'plugins');
    const nativePlugins: ProjectNativePlugin[] = [];
    for (const dirName of this.listSubdirs(nativePluginsDir)) {
      const dirPath = path.join(nativePluginsDir, dirName);
      if (!fs.existsSync(path.join(dirPath, 'plugin.json'))) continue;
      const info = this.inspectPluginDir(dirName, dirPath, 'optional');
      nativePlugins.push({
        dir: dirName,
        name: info.name,
        description: info.description,
        mcpNames: info.mcpNames,
        skillNames: info.skillNames,
        isManagedLocalMcp: this.isManagedMcpWrapper(dirPath),
      });
    }

    const nativeSkillsDir = path.join(resolved, '.agents', 'skills');
    const nativeSkills: ProjectNativeSkill[] = [];
    for (const dirName of this.listSubdirs(nativeSkillsDir)) {
      const dirPath = path.join(nativeSkillsDir, dirName);
      const { description } = parseSkillFrontmatter(path.join(dirPath, 'SKILL.md'), dirName);
      nativeSkills.push({ name: dirName, description });
    }

    return {
      path: resolved,
      name,
      exists: true,
      enabledOptionalPlugins: pluginsRead.selected,
      enabledOptionalSkills: skillsRead.selected,
      nativePlugins: nativePlugins.sort((a, b) => a.dir.localeCompare(b.dir)),
      nativeSkills: nativeSkills.sort((a, b) => a.name.localeCompare(b.name)),
      hasOtherPluginEntries: pluginsRead.hasOther,
      hasOtherSkillEntries: skillsRead.hasOther,
    };
  }

  toggleProjectOptionalItem(
    rawProjectPath: string,
    kind: 'plugin' | 'skill',
    rawItemName: string,
    enabled: boolean,
  ): { snapshot: GlobalSnapshot; project: ProjectDetail } {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Project directory does not exist: ${resolved}`);
    }
    const itemName = normalizeSafeName(rawItemName);

    const manifestPath = path.join(
      resolved,
      '.agents',
      kind === 'plugin' ? 'plugins.json' : 'skills.json',
    );
    const repoRelPath = kind === 'plugin' ? OPTIONAL_PLUGINS_REL : OPTIONAL_SKILLS_REL;
    const repoAbsPath = kind === 'plugin' ? this.optionalPluginsDir : this.optionalSkillsDir;

    const manifest = readJsonSafe<CustomizationManifest>(manifestPath, {});
    const entries = Array.isArray(manifest.entries) ? [...manifest.entries] : [];

    const matchIdx = entries.findIndex((e) => this.isSameRepoPath(e.path, repoRelPath, repoAbsPath));
    const currentSet = new Set<string>(
      matchIdx >= 0 && Array.isArray(entries[matchIdx].include_only)
        ? entries[matchIdx].include_only!
        : [],
    );

    if (enabled) {
      currentSet.add(itemName);
    } else {
      currentSet.delete(itemName);
    }

    const sorted = Array.from(currentSet).sort();

    if (sorted.length === 0) {
      if (matchIdx >= 0) {
        entries.splice(matchIdx, 1);
      }
    } else if (matchIdx >= 0) {
      entries[matchIdx] = {
        ...entries[matchIdx],
        path: entries[matchIdx].path || repoRelPath,
        include_only: sorted,
      };
    } else {
      entries.push({
        path: repoRelPath,
        include_only: sorted,
      });
    }

    const nextManifest: CustomizationManifest = { ...manifest };
    if (entries.length > 0) {
      nextManifest.entries = entries;
    } else {
      delete nextManifest.entries;
    }

    const hasRemainingKeys = Object.keys(nextManifest).length > 0;
    if (!hasRemainingKeys) {
      if (fs.existsSync(manifestPath)) {
        fs.unlinkSync(manifestPath);
      }
    } else {
      atomicWriteJson(manifestPath, nextManifest);
    }

    return {
      snapshot: this.getSnapshot(),
      project: this.getProjectDetail(resolved),
    };
  }

  scopeGlobalItemToProject(
    rawProjectPath: string,
    kind: 'mcp' | 'plugin' | 'skill',
    rawId: string,
    enableForProject: boolean,
  ): { snapshot: GlobalSnapshot; project: ProjectDetail } {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Project directory does not exist: ${resolved}`);
    }

    if (kind === 'mcp') {
      this.toggleGlobalMcp(rawId, false);
    } else if (kind === 'plugin') {
      this.toggleGlobalPlugin(rawId, false);
    } else {
      this.toggleGlobalSkill(rawId, false);
    }

    if (enableForProject) {
      return this.toggleProjectOptionalItem(
        resolved,
        kind === 'skill' ? 'skill' : 'plugin',
        rawId,
        true,
      );
    }

    return {
      snapshot: this.getSnapshot(),
      project: this.getProjectDetail(resolved),
    };
  }

  addProjectLocalMcp(
    rawProjectPath: string,
    input: AddMcpInput,
  ): { snapshot: GlobalSnapshot; project: ProjectDetail } {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Project directory does not exist: ${resolved}`);
    }
    const name = normalizeSafeName(input.name);
    const pluginDir = path.join(resolved, '.agents', 'plugins', name);
    if (fs.existsSync(pluginDir)) {
      throw new Error(`Project plugin "${name}" already exists in .agents/plugins/.`);
    }
    const config = this.buildMcpServerConfig(input);
    this.writeMcpWrapperPlugin(pluginDir, name, config);
    return {
      snapshot: this.getSnapshot(),
      project: this.getProjectDetail(resolved),
    };
  }

  deleteProjectLocalMcp(
    rawProjectPath: string,
    rawName: string,
  ): { snapshot: GlobalSnapshot; project: ProjectDetail } {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    const name = normalizeSafeName(rawName);
    const pluginDir = path.join(resolved, '.agents', 'plugins', name);
    if (!this.isManagedMcpWrapper(pluginDir)) {
      throw new Error(`Project-local MCP "${name}" not found or not managed by AGY Loadout.`);
    }
    fs.rmSync(pluginDir, { recursive: true, force: true });
    return {
      snapshot: this.getSnapshot(),
      project: this.getProjectDetail(resolved),
    };
  }

  deleteProjectSkill(
    rawProjectPath: string,
    rawName: string,
  ): { snapshot: GlobalSnapshot; project: ProjectDetail } {
    const resolved = path.resolve(expandHome(rawProjectPath.trim(), this.homeDir));
    const name = normalizeSafeName(rawName);
    const skillDir = path.join(resolved, '.agents', 'skills', name);
    if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
      throw new Error(`Project skill "${name}" not found in .agents/skills/.`);
    }
    fs.rmSync(skillDir, { recursive: true, force: true });
    return {
      snapshot: this.getSnapshot(),
      project: this.getProjectDetail(resolved),
    };
  }

  // -------------------------
  // Helpers
  // -------------------------

  private listSubdirs(dirPath: string): string[] {
    if (!fs.existsSync(dirPath)) return [];
    try {
      return fs
        .readdirSync(dirPath, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
        .map((d) => d.name);
    } catch {
      return [];
    }
  }

  private isManagedMcpWrapper(dirPath: string): boolean {
    return fs.existsSync(path.join(dirPath, MCP_WRAPPER_MARKER));
  }

  private writeMcpWrapperPlugin(dirPath: string, name: string, config: McpServerConfig): void {
    ensureDir(dirPath);
    atomicWriteJson(path.join(dirPath, 'plugin.json'), {
      name,
      description: `Optional MCP server "${name}" managed by AGY Loadout.`,
    });
    atomicWriteJson(path.join(dirPath, 'mcp_config.json'), {
      mcpServers: {
        [name]: config,
      },
    });
    atomicWriteJson(path.join(dirPath, MCP_WRAPPER_MARKER), {
      managedBy: 'agy-loadout',
      mcpName: name,
      updatedAt: new Date().toISOString(),
    });
  }

  private buildMcpServerConfig(input: AddMcpInput): McpServerConfig {
    if (input.transport === 'stdio') {
      const command = (input.command || '').trim();
      if (!command) {
        throw new Error('Stdio MCP server requires a command.');
      }
      const cfg: McpServerConfig = { command };
      if (input.args && input.args.length > 0) {
        cfg.args = input.args;
      }
      if (input.env && Object.keys(input.env).length > 0) {
        cfg.env = input.env;
      }
      return cfg;
    } else {
      const url = (input.url || '').trim();
      if (!url || !/^https?:\/\//i.test(url)) {
        throw new Error('HTTP MCP server requires a valid http(s) URL.');
      }
      const cfg: McpServerConfig = { serverUrl: url };
      if (input.headers && Object.keys(input.headers).length > 0) {
        cfg.headers = input.headers;
      }
      return cfg;
    }
  }

  private formatMcpInfo(
    name: string,
    cfg: McpServerConfig,
    status: 'global' | 'optional',
  ): MaskedMcpServerInfo {
    const httpUrl = typeof cfg.serverUrl === 'string' ? cfg.serverUrl : typeof cfg.url === 'string' ? cfg.url : undefined;
    const isHttp = Boolean(httpUrl && !cfg.command);
    const transport = isHttp ? 'http' : 'stdio';

    const env: KeyValuePreview[] = [];
    if (cfg.env && typeof cfg.env === 'object') {
      for (const [k, v] of Object.entries(cfg.env)) {
        const { maskedValue, sensitive } = maskSecretValue(k, String(v ?? ''));
        env.push({ key: k, maskedValue, sensitive });
      }
    }

    const headers: KeyValuePreview[] = [];
    if (cfg.headers && typeof cfg.headers === 'object') {
      for (const [k, v] of Object.entries(cfg.headers)) {
        const { maskedValue, sensitive } = maskSecretValue(k, String(v ?? ''));
        headers.push({ key: k, maskedValue, sensitive });
      }
    }

    const args = Array.isArray(cfg.args) ? cfg.args.map(String) : undefined;
    const summary = isHttp
      ? httpUrl || ''
      : [cfg.command || '', ...(args || [])].join(' ').trim();

    return {
      name,
      status,
      transport,
      summary,
      command: cfg.command,
      args,
      url: httpUrl,
      env,
      headers,
    };
  }

  private inspectPluginDir(
    dirName: string,
    dirPath: string,
    status: 'global' | 'optional',
  ): PluginInfo {
    const manifest = readJsonSafe<Record<string, unknown>>(path.join(dirPath, 'plugin.json'), {});
    const name =
      (typeof manifest.displayName === 'string' && manifest.displayName.trim()) ||
      (typeof manifest.name === 'string' && manifest.name.trim()) ||
      dirName;
    const description =
      typeof manifest.description === 'string' ? manifest.description.trim() : '';

    const skillNames = this.listSubdirs(path.join(dirPath, 'skills'));
    const mcpCfg = readJsonSafe<McpConfigFile>(path.join(dirPath, 'mcp_config.json'), {});
    const mcpNames = Object.keys(mcpCfg.mcpServers || {});

    let ruleCount = 0;
    const rulesDir = path.join(dirPath, 'rules');
    if (fs.existsSync(rulesDir)) {
      try {
        ruleCount = fs
          .readdirSync(rulesDir, { withFileTypes: true })
          .filter((d) => d.isFile() && d.name.endsWith('.md')).length;
      } catch {
        ruleCount = 0;
      }
    }

    return {
      dir: dirName,
      name,
      description,
      status,
      isSelf: dirName === SELF_PLUGIN_DIR,
      skillCount: skillNames.length,
      mcpCount: mcpNames.length,
      ruleCount,
      skillNames,
      mcpNames,
      path: dirPath,
    };
  }

  private summarizeProject(projectPath: string, customName?: string): SavedProjectSummary {
    const detail = this.getProjectDetail(projectPath);
    return {
      path: detail.path,
      name: customName || detail.name,
      exists: detail.exists,
      mountedOptionalPluginsCount: detail.enabledOptionalPlugins.length,
      mountedOptionalSkillsCount: detail.enabledOptionalSkills.length,
      nativePluginsCount: detail.nativePlugins.length,
      nativeSkillsCount: detail.nativeSkills.length,
    };
  }

  private isSameRepoPath(entryPath: string | undefined, rel: string, abs: string): boolean {
    if (!entryPath) return false;
    const trimmed = entryPath.trim().replace(/\/+$/, '');
    if (trimmed === rel) return true;
    return path.resolve(expandHome(trimmed, this.homeDir)) === path.resolve(abs);
  }

  private readOptionalSelection(
    manifestPath: string,
    repoRelPath: string,
    repoAbsPath: string,
  ): { selected: string[]; hasOther: boolean } {
    const manifest = readJsonSafe<CustomizationManifest>(manifestPath, {});
    const entries = Array.isArray(manifest.entries) ? manifest.entries : [];
    const inherits = Array.isArray(manifest.inherits) ? manifest.inherits : [];

    let selected: string[] = [];
    let otherCount = inherits.length;

    for (const entry of entries) {
      if (this.isSameRepoPath(entry.path, repoRelPath, repoAbsPath)) {
        if (Array.isArray(entry.include_only)) {
          selected = entry.include_only.map(String);
        }
      } else {
        otherCount += 1;
      }
    }

    return { selected, hasOther: otherCount > 0 };
  }
}
