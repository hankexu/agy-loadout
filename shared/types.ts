export type McpTransportType = 'stdio' | 'http';

export interface McpServerConfig {
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  serverUrl?: string;
  url?: string;
  headers?: Record<string, string>;
  [key: string]: unknown;
}

export interface KeyValuePreview {
  key: string;
  maskedValue: string;
  sensitive: boolean;
}

export interface MaskedMcpServerInfo {
  name: string;
  status: 'global' | 'optional';
  transport: McpTransportType;
  summary: string;
  command?: string;
  args?: string[];
  url?: string;
  env: KeyValuePreview[];
  headers: KeyValuePreview[];
}

export interface SkillInfo {
  name: string;
  title: string;
  description: string;
  status: 'global' | 'optional';
  path: string;
}

export interface PluginInfo {
  dir: string;
  name: string;
  description: string;
  status: 'global' | 'optional';
  isSelf: boolean;
  skillCount: number;
  mcpCount: number;
  ruleCount: number;
  skillNames: string[];
  mcpNames: string[];
  path: string;
}

export interface SavedProjectSummary {
  path: string;
  name: string;
  exists: boolean;
  mountedOptionalPluginsCount: number;
  mountedOptionalSkillsCount: number;
  nativePluginsCount: number;
  nativeSkillsCount: number;
}

export interface ProjectNativePlugin {
  dir: string;
  name: string;
  description: string;
  mcpNames: string[];
  skillNames: string[];
  isManagedLocalMcp: boolean;
}

export interface ProjectNativeSkill {
  name: string;
  description: string;
}

export interface ProjectDetail {
  path: string;
  name: string;
  exists: boolean;
  enabledOptionalPlugins: string[];
  enabledOptionalSkills: string[];
  nativePlugins: ProjectNativePlugin[];
  nativeSkills: ProjectNativeSkill[];
  hasOtherPluginEntries: boolean;
  hasOtherSkillEntries: boolean;
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string | null;
  hasUpdate: boolean;
  releaseUrl: string;
  releaseNotes: string;
  publishedAt: string | null;
  checkedAt: string | null;
  autoCheck: boolean;
  autoUpdate: boolean;
  status: 'idle' | 'up_to_date' | 'update_available' | 'updated' | 'error';
  error?: string;
}

export interface GlobalSnapshot {
  language: string;
  update: UpdateInfo;
  counts: {
    globalMcps: number;
    globalSkills: number;
    globalPlugins: number;
    optionalMcps: number;
    optionalSkills: number;
    optionalPlugins: number;
  };
  mcps: MaskedMcpServerInfo[];
  skills: SkillInfo[];
  plugins: PluginInfo[];
  projects: SavedProjectSummary[];
  paths: {
    geminiConfigDir: string;
    optionalPluginsDir: string;
    optionalSkillsDir: string;
  };
}

export interface AddMcpInput {
  name: string;
  transport: McpTransportType;
  scope?: 'global' | 'optional';
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
}
