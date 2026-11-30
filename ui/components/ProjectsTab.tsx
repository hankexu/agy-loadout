import React, { useMemo, useState } from 'react';
import type { AddMcpInput, GlobalSnapshot, ProjectDetail } from '../../shared/types';
import type { Translator } from '../i18n';
import { AddMcpModal } from './AddMcpModal';

interface ProjectsTabProps {
  snapshot: GlobalSnapshot;
  selectedProjectPath: string | null;
  projectDetail: ProjectDetail | null;
  busy: boolean;
  t: Translator;
  onSelectProject: (projectPath: string) => Promise<void>;
  onToggleProjectItem: (
    projectPath: string,
    kind: 'plugin' | 'skill',
    itemName: string,
    enabled: boolean,
  ) => Promise<void>;
  onScopeGlobalToProject: (
    projectPath: string,
    kind: 'mcp' | 'plugin' | 'skill',
    id: string,
    enableForProject: boolean,
  ) => Promise<void>;
  onAddProjectMcp: (projectPath: string, input: AddMcpInput) => Promise<void>;
  onDeleteProjectMcp: (projectPath: string, name: string) => Promise<void>;
  onDeleteProjectSkill: (projectPath: string, name: string) => Promise<void>;
}

export const ProjectsTab: React.FC<ProjectsTabProps> = ({
  snapshot,
  selectedProjectPath,
  projectDetail,
  busy,
  t,
  onSelectProject,
  onToggleProjectItem,
  onScopeGlobalToProject,
  onAddProjectMcp,
  onDeleteProjectMcp,
  onDeleteProjectSkill,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddLocalMcp, setShowAddLocalMcp] = useState(false);
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return snapshot.projects;
    return snapshot.projects.filter(
      (p) => p.name.toLowerCase().includes(q) || p.path.toLowerCase().includes(q),
    );
  }, [snapshot.projects, searchQuery]);

  const optionalMcps = useMemo(
    () => snapshot.mcps.filter((m) => m.status === 'optional'),
    [snapshot.mcps],
  );
  const globalMcps = useMemo(
    () => snapshot.mcps.filter((m) => m.status === 'global'),
    [snapshot.mcps],
  );

  const optionalSkills = useMemo(
    () => snapshot.skills.filter((s) => s.status === 'optional'),
    [snapshot.skills],
  );
  const globalSkills = useMemo(
    () => snapshot.skills.filter((s) => s.status === 'global'),
    [snapshot.skills],
  );

  const optionalPlugins = useMemo(
    () => snapshot.plugins.filter((p) => p.status === 'optional'),
    [snapshot.plugins],
  );
  const globalPlugins = useMemo(
    () => snapshot.plugins.filter((p) => p.status === 'global'),
    [snapshot.plugins],
  );

  const nativeLocalMcps = useMemo(
    () => (projectDetail?.nativePlugins || []).filter((p) => p.isManagedLocalMcp),
    [projectDetail],
  );
  const nativeOtherPlugins = useMemo(
    () => (projectDetail?.nativePlugins || []).filter((p) => !p.isManagedLocalMcp),
    [projectDetail],
  );

  return (
    <div className="projects-layout">
      {/* Left sidebar: auto-discovered projects */}
      <div className="panel">
        <div className="panel-title">
          <span>
            {t('allProjects')} ({snapshot.projects.length})
          </span>
          <span className="form-hint">{t('autoSynced')}</span>
        </div>
        <input
          className="input"
          placeholder={t('searchProjects')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        {filteredProjects.length === 0 ? (
          <div className="empty-state">
            {snapshot.projects.length === 0 ? t('noProjectsFound') : t('noMatchingProjects')}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filteredProjects.map((proj) => {
              const isSelected = selectedProjectPath === proj.path;
              const mountedCount = proj.mountedOptionalPluginsCount + proj.mountedOptionalSkillsCount;
              return (
                <div
                  key={proj.path}
                  className={`project-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectProject(proj.path)}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="item-title-row">
                      <span className="item-name">{proj.name}</span>
                      {!proj.exists && <span className="badge badge-warn">{t('dirMissing')}</span>}
                    </div>
                    <div className="project-path" title={proj.path}>
                      {proj.path}
                    </div>
                    <div className="kv-row">
                      <span className="kv-chip">
                        {t('mountedCount')}: {mountedCount}
                      </span>
                      {proj.nativePluginsCount + proj.nativeSkillsCount > 0 && (
                        <span className="kv-chip">
                          {t('nativeAgentsCount')}: {proj.nativePluginsCount + proj.nativeSkillsCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right pane: 3 separate sections for MCP, Skills, and Plugins */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {!projectDetail ? (
          <div className="panel">
            <div className="empty-state">{t('selectProjectHint')}</div>
          </div>
        ) : !projectDetail.exists ? (
          <div className="panel">
            <div className="banner banner-error">
              {t('dirNotExistBanner', { path: projectDetail.path })}
            </div>
          </div>
        ) : (
          <>
            {/* Project header card */}
            <div className="panel">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <h3 className="panel-title">{projectDetail.name}</h3>
                  <div className="project-path">{projectDetail.path}</div>
                </div>
                <button
                  className="btn btn-sm btn-primary"
                  disabled={busy}
                  onClick={() => setShowAddLocalMcp(true)}
                >
                  {t('addProjectMcp')}
                </button>
              </div>

              {(projectDetail.hasOtherPluginEntries || projectDetail.hasOtherSkillEntries) && (
                <div className="banner banner-info">{t('nonDestructiveBanner')}</div>
              )}
            </div>

            {/* Section 1: MCP Servers */}
            <div className="panel">
              <div className="panel-title">
                <span>
                  MCP Servers ({optionalMcps.length + globalMcps.length + nativeLocalMcps.length})
                </span>
                <span className="form-hint">{t('writesToPluginsJson')}</span>
              </div>

              {optionalMcps.length === 0 &&
              globalMcps.length === 0 &&
              nativeLocalMcps.length === 0 ? (
                <div className="empty-state">{t('emptyProjectMcps')}</div>
              ) : (
                <>
                  {nativeLocalMcps.map((np) => (
                    <div key={`local-mcp-${np.dir}`} className="item-card">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-name">{np.name}</span>
                          <span className="badge badge-info">{t('badgeProjectLocalMcp')}</span>
                        </div>
                        {np.description && <div className="item-desc">{np.description}</div>}
                      </div>
                      <button
                        className="btn btn-sm btn-danger"
                        disabled={busy}
                        onClick={() => onDeleteProjectMcp(projectDetail.path, np.dir)}
                      >
                        {t('delete')}
                      </button>
                    </div>
                  ))}

                  {optionalMcps.map((mcp) => {
                    const checked = projectDetail.enabledOptionalPlugins.includes(mcp.name);
                    return (
                      <label key={`opt-mcp-${mcp.name}`} className="checkbox-row">
                        <div className="checkbox-left">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={busy}
                            onChange={(e) =>
                              onToggleProjectItem(projectDetail.path, 'plugin', mcp.name, e.target.checked)
                            }
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="item-title-row">
                              <span className="item-name">{mcp.name}</span>
                              <span className="badge badge-info">{mcp.transport.toUpperCase()}</span>
                              <span className="badge badge-optional">{t('badgePerProject')}</span>
                            </div>
                            {mcp.summary && <div className="item-code">{mcp.summary}</div>}
                          </div>
                        </div>
                      </label>
                    );
                  })}

                  {globalMcps.map((mcp) => (
                    <div key={`glb-mcp-${mcp.name}`} className="item-card muted">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-name">{mcp.name}</span>
                          <span className="badge badge-info">{mcp.transport.toUpperCase()}</span>
                          <span className="badge badge-global">{t('badgeGlobalActive')}</span>
                        </div>
                        {mcp.summary && <div className="item-code">{mcp.summary}</div>}
                      </div>
                      <div className="item-actions">
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={busy}
                          title={t('onlyThisProjectTitle')}
                          onClick={() =>
                            onScopeGlobalToProject(projectDetail.path, 'mcp', mcp.name, true)
                          }
                        >
                          {t('onlyThisProject')}
                        </button>
                        <button
                          className="btn btn-sm"
                          disabled={busy}
                          title={t('moveToOptionalTitle')}
                          onClick={() =>
                            onScopeGlobalToProject(projectDetail.path, 'mcp', mcp.name, false)
                          }
                        >
                          {t('moveToOptional')}
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Section 2: Skills */}
            <div className="panel">
              <div className="panel-title">
                <span>
                  Skills (
                  {optionalSkills.length + globalSkills.length + projectDetail.nativeSkills.length})
                </span>
                <span className="form-hint">{t('writesToSkillsJson')}</span>
              </div>

              {optionalSkills.length === 0 &&
              globalSkills.length === 0 &&
              projectDetail.nativeSkills.length === 0 ? (
                <div className="empty-state">{t('emptyProjectSkills')}</div>
              ) : (
                <>
                  {projectDetail.nativeSkills.map((ns) => (
                    <div key={`native-skill-${ns.name}`} className="item-card">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-name">{ns.name}</span>
                          <span className="badge badge-info">{t('badgeProjectNativeSkill')}</span>
                        </div>
                        {ns.description && <div className="item-desc">{ns.description}</div>}
                      </div>
                      <div className="item-actions">
                        {confirmDeleteSkill === ns.name ? (
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              className="btn btn-sm btn-danger"
                              disabled={busy}
                              onClick={async () => {
                                await onDeleteProjectSkill(projectDetail.path, ns.name);
                                setConfirmDeleteSkill(null);
                              }}
                            >
                              {t('confirmDelete')}
                            </button>
                            <button
                              className="btn btn-sm"
                              onClick={() => setConfirmDeleteSkill(null)}
                            >
                              {t('cancel')}
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn btn-sm btn-danger"
                            disabled={busy}
                            onClick={() => setConfirmDeleteSkill(ns.name)}
                          >
                            {t('delete')}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {optionalSkills.map((skill) => {
                    const checked = projectDetail.enabledOptionalSkills.includes(skill.name);
                    return (
                      <label key={`opt-s-${skill.name}`} className="checkbox-row">
                        <div className="checkbox-left">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={busy}
                            onChange={(e) =>
                              onToggleProjectItem(projectDetail.path, 'skill', skill.name, e.target.checked)
                            }
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="item-title-row">
                              <span className="item-name">{skill.title}</span>
                              {skill.title !== skill.name && (
                                <span className="item-code">{skill.name}</span>
                              )}
                              <span className="badge badge-optional">{t('badgePerProject')}</span>
                            </div>
                            {skill.description && <div className="item-desc">{skill.description}</div>}
                          </div>
                        </div>
                      </label>
                    );
                  })}

                  {globalSkills.map((skill) => (
                    <div key={`glb-s-${skill.name}`} className="item-card muted">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-name">{skill.title}</span>
                          {skill.title !== skill.name && (
                            <span className="item-code">{skill.name}</span>
                          )}
                          <span className="badge badge-global">{t('badgeGlobalActive')}</span>
                        </div>
                        {skill.description && <div className="item-desc">{skill.description}</div>}
                      </div>
                      <div className="item-actions">
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={busy}
                          title={t('onlyThisProjectTitle')}
                          onClick={() =>
                            onScopeGlobalToProject(projectDetail.path, 'skill', skill.name, true)
                          }
                        >
                          {t('onlyThisProject')}
                        </button>
                        <button
                          className="btn btn-sm"
                          disabled={busy}
                          title={t('moveToOptionalTitle')}
                          onClick={() =>
                            onScopeGlobalToProject(projectDetail.path, 'skill', skill.name, false)
                          }
                        >
                          {t('moveToOptional')}
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Section 3: Plugins */}
            <div className="panel">
              <div className="panel-title">
                <span>
                  Plugins (
                  {optionalPlugins.length + globalPlugins.length + nativeOtherPlugins.length})
                </span>
                <span className="form-hint">{t('writesToPluginsJson')}</span>
              </div>

              {optionalPlugins.length === 0 &&
              globalPlugins.length === 0 &&
              nativeOtherPlugins.length === 0 ? (
                <div className="empty-state">{t('emptyProjectPlugins')}</div>
              ) : (
                <>
                  {nativeOtherPlugins.map((np) => (
                    <div key={`native-plugin-${np.dir}`} className="item-card">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-name">{np.name}</span>
                          <span className="badge badge-info">{t('badgeProjectNativePlugin')}</span>
                        </div>
                        {np.description && <div className="item-desc">{np.description}</div>}
                      </div>
                    </div>
                  ))}

                  {optionalPlugins.map((plugin) => {
                    const checked = projectDetail.enabledOptionalPlugins.includes(plugin.dir);
                    return (
                      <label key={`opt-p-${plugin.dir}`} className="checkbox-row">
                        <div className="checkbox-left">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={busy}
                            onChange={(e) =>
                              onToggleProjectItem(projectDetail.path, 'plugin', plugin.dir, e.target.checked)
                            }
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="item-title-row">
                              <span className="item-name">{plugin.name}</span>
                              <span className="item-code">{plugin.dir}</span>
                              <span className="badge badge-optional">{t('badgePerProject')}</span>
                            </div>
                            {plugin.description && <div className="item-desc">{plugin.description}</div>}
                            <div className="kv-row">
                              <span className="kv-chip">MCP: {plugin.mcpCount}</span>
                              <span className="kv-chip">Skills: {plugin.skillCount}</span>
                              <span className="kv-chip">Rules: {plugin.ruleCount}</span>
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })}

                  {globalPlugins.map((plugin) => (
                    <div key={`glb-p-${plugin.dir}`} className="item-card muted">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-name">{plugin.name}</span>
                          <span className="item-code">{plugin.dir}</span>
                          <span className="badge badge-global">{t('badgeGlobalActive')}</span>
                          {plugin.isSelf && (
                            <span className="badge badge-warn">{t('badgeThisPlugin')}</span>
                          )}
                        </div>
                        {plugin.description && <div className="item-desc">{plugin.description}</div>}
                        <div className="kv-row">
                          <span className="kv-chip">MCP: {plugin.mcpCount}</span>
                          <span className="kv-chip">Skills: {plugin.skillCount}</span>
                          <span className="kv-chip">Rules: {plugin.ruleCount}</span>
                        </div>
                      </div>
                      <div className="item-actions">
                        {plugin.isSelf ? (
                          <span className="form-hint">{t('protectedLabel')}</span>
                        ) : (
                          <>
                            <button
                              className="btn btn-sm btn-primary"
                              disabled={busy}
                              title={t('onlyThisProjectTitle')}
                              onClick={() =>
                                onScopeGlobalToProject(projectDetail.path, 'plugin', plugin.dir, true)
                              }
                            >
                              {t('onlyThisProject')}
                            </button>
                            <button
                              className="btn btn-sm"
                              disabled={busy}
                              title={t('moveToOptionalTitle')}
                              onClick={() =>
                                onScopeGlobalToProject(projectDetail.path, 'plugin', plugin.dir, false)
                              }
                            >
                              {t('moveToOptional')}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </div>

      {showAddLocalMcp && projectDetail && (
        <AddMcpModal
          title={t('addProjectMcpTitle', { name: projectDetail.name })}
          t={t}
          onClose={() => setShowAddLocalMcp(false)}
          onSubmit={(input) => onAddProjectMcp(projectDetail.path, input)}
        />
      )}
    </div>
  );
};
