export type SupportedLocale =
  | 'zh-CN'
  | 'zh-TW'
  | 'en'
  | 'ja'
  | 'ko'
  | 'es'
  | 'pt'
  | 'fr'
  | 'de'
  | 'ru'
  | 'ar';

export interface LanguageOption {
  code: 'auto' | SupportedLocale;
  nativeLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'auto', nativeLabel: 'Auto' },
  { code: 'zh-CN', nativeLabel: '简体中文' },
  { code: 'zh-TW', nativeLabel: '繁體中文' },
  { code: 'en', nativeLabel: 'English' },
  { code: 'ja', nativeLabel: '日本語' },
  { code: 'ko', nativeLabel: '한국어' },
  { code: 'es', nativeLabel: 'Español' },
  { code: 'pt', nativeLabel: 'Português' },
  { code: 'fr', nativeLabel: 'Français' },
  { code: 'de', nativeLabel: 'Deutsch' },
  { code: 'ru', nativeLabel: 'Русский' },
  { code: 'ar', nativeLabel: 'العربية' },
];

export interface Messages {
  appSubtitle: string;
  statGlobalMcp: string;
  statGlobalSkill: string;
  statGlobalPlugin: string;
  refresh: string;
  refreshing: string;
  tabGlobal: string;
  tabProjects: string;
  tabAbout: string;
  close: string;
  loadingConfig: string;
  langAuto: string;

  // Global tab
  searchNameOrDesc: string;
  addMcp: string;
  emptyMcps: string;
  emptySkills: string;
  emptyPlugins: string;
  badgeGlobalEnabled: string;
  badgeOptionalRepo: string;
  badgeThisPlugin: string;
  switchDisableMcpTitle: string;
  switchEnableMcpTitle: string;
  switchDisableSkillTitle: string;
  switchEnableSkillTitle: string;
  confirmDelete: string;
  cancel: string;
  delete: string;
  pluginScopeHint: string;
  protectedLabel: string;
  moveToOptional: string;
  moveToGlobal: string;

  // Projects tab
  allProjects: string;
  autoSynced: string;
  searchProjects: string;
  noProjectsFound: string;
  noMatchingProjects: string;
  dirMissing: string;
  mountedCount: string;
  nativeAgentsCount: string;
  selectProjectHint: string;
  dirNotExistBanner: string;
  addProjectMcp: string;
  addProjectMcpTitle: string;
  nonDestructiveBanner: string;
  writesToPluginsJson: string;
  writesToSkillsJson: string;
  emptyProjectMcps: string;
  emptyProjectSkills: string;
  emptyProjectPlugins: string;
  badgeProjectLocalMcp: string;
  badgeProjectNativeSkill: string;
  badgeProjectNativePlugin: string;
  badgePerProject: string;
  badgeGlobalActive: string;
  onlyThisProject: string;
  onlyThisProjectTitle: string;
  moveToOptionalTitle: string;

  // Modal
  modalAddMcpTitle: string;
  fieldName: string;
  fieldNamePlaceholder: string;
  fieldNameHint: string;
  fieldScope: string;
  scopeGlobalOption: string;
  scopeOptionalOption: string;
  fieldTransport: string;
  transportStdio: string;
  transportHttp: string;
  fieldCommand: string;
  fieldCommandPlaceholder: string;
  fieldArgs: string;
  fieldEnv: string;
  fieldUrl: string;
  fieldHeaders: string;
  saving: string;
  confirmAdd: string;

  // Notices
  noticeMcpEnabled: string;
  noticeMcpDisabled: string;
  noticeMcpAdded: string;
  noticeMcpDeleted: string;
  noticeSkillEnabled: string;
  noticeSkillDisabled: string;
  noticeSkillDeleted: string;
  noticePluginEnabled: string;
  noticePluginDisabled: string;
  noticeProjectItemEnabled: string;
  noticeProjectItemDisabled: string;
  noticeScopedOnlyProject: string;
  noticeScopedOptional: string;
  noticeProjectMcpAdded: string;
  noticeProjectMcpDeleted: string;
  noticeProjectSkillDeleted: string;

  // Update
  updateTitle: string;
  updateCurrentVersion: string;
  updateLatestVersion: string;
  updateCheckNow: string;
  updateChecking: string;
  updateApplyNow: string;
  updateUpdating: string;
  updateUpToDate: string;
  updateAvailableBanner: string;
  updateInstalledBanner: string;
  updateAutoCheck: string;
  updateAutoCheckDesc: string;
  updateAutoUpdate: string;
  updateAutoUpdateDesc: string;
  updateReleaseNotes: string;
  updateViewRelease: string;
  updateLastChecked: string;

  // About
  aboutAuthor: string;
  aboutRepo: string;
  aboutLicense: string;
  aboutOpenGithub: string;
  aboutPaths: string;
}
