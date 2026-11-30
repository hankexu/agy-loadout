import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AddMcpInput, GlobalSnapshot, ProjectDetail } from '../shared/types';
import {
  createTranslator,
  isRtlLocale,
  LANGUAGE_OPTIONS,
  resolveLocale,
} from './i18n';
import { LoadoutClient } from './mcpClient';
import { GlobalTab } from './components/GlobalTab';
import { ProjectsTab } from './components/ProjectsTab';
import { AboutTab } from './components/AboutTab';

type MainTab = 'global' | 'projects' | 'about';

export const App: React.FC = () => {
  const clientRef = useRef<LoadoutClient | null>(null);
  const [snapshot, setSnapshot] = useState<GlobalSnapshot | null>(null);
  const [hostLocale, setHostLocale] = useState<string | undefined>(undefined);
  const [languagePref, setLanguagePref] = useState<string>('auto');
  const [activeTab, setActiveTab] = useState<MainTab>('global');
  const [selectedProjectPath, setSelectedProjectPath] = useState<string | null>(null);
  const [projectDetail, setProjectDetail] = useState<ProjectDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const autoCheckedRef = useRef(false);

  const activeLocale = useMemo(
    () => resolveLocale(languagePref, hostLocale),
    [languagePref, hostLocale],
  );
  const t = useMemo(() => createTranslator(activeLocale), [activeLocale]);

  useEffect(() => {
    document.documentElement.lang = activeLocale;
    document.documentElement.dir = isRtlLocale(activeLocale) ? 'rtl' : 'ltr';
  }, [activeLocale]);

  const applySnapshot = useCallback((next: GlobalSnapshot) => {
    setSnapshot(next);
    if (next.language) {
      setLanguagePref(next.language);
    }
  }, []);

  const loadProjectDetail = useCallback(async (projectPath: string) => {
    const client = clientRef.current;
    if (!client) return;
    const res = await client.callTool<{ project: ProjectDetail }>('loadout_get_project_detail', {
      projectPath,
    });
    setSelectedProjectPath(res.project.path);
    setProjectDetail(res.project);
  }, []);

  const refreshAll = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;
    setBusy(true);
    setError(null);
    try {
      const res = await client.callTool<{ snapshot: GlobalSnapshot }>('loadout_get_snapshot');
      applySnapshot(res.snapshot);
      if (selectedProjectPath) {
        const pRes = await client.callTool<{ project: ProjectDetail }>(
          'loadout_get_project_detail',
          { projectPath: selectedProjectPath },
        );
        setProjectDetail(pRes.project);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [applySnapshot, selectedProjectPath]);

  useEffect(() => {
    let mounted = true;
    const client = new LoadoutClient({
      onHostLocale: (loc) => {
        if (mounted) setHostLocale(loc);
      },
      onInitialPayload: (payload) => {
        if (!mounted) return;
        if (payload.snapshot) {
          applySnapshot(payload.snapshot);
          if (payload.initialProjectPath) {
            setActiveTab('projects');
            void loadProjectDetail(payload.initialProjectPath);
          } else if (payload.snapshot.projects.length > 0 && !selectedProjectPath) {
            void loadProjectDetail(payload.snapshot.projects[0].path);
          }
        }
      },
      onError: (msg) => {
        if (mounted) setError(msg);
      },
    });
    clientRef.current = client;

    (async () => {
      try {
        await client.connect();
        setTimeout(async () => {
          if (!mounted) return;
          setSnapshot((prev) => {
            if (!prev) {
              void client
                .callTool<{ snapshot: GlobalSnapshot }>('loadout_get_snapshot')
                .then((res) => {
                  if (mounted) {
                    applySnapshot(res.snapshot);
                    if (res.snapshot.projects.length > 0) {
                      void loadProjectDetail(res.snapshot.projects[0].path);
                    }
                  }
                })
                .catch((err: unknown) => {
                  if (mounted) setError(err instanceof Error ? err.message : String(err));
                });
            }
            return prev;
          });
        }, 250);
      } catch (err: unknown) {
        if (mounted) setError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      mounted = false;
    };
  }, [applySnapshot, loadProjectDetail]);

  const runAction = useCallback(
    async (fn: () => Promise<void>, successMessage?: string) => {
      setBusy(true);
      setError(null);
      try {
        await fn();
        if (successMessage) setNotice(successMessage);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const handleLanguageChange = (nextLang: string) => {
    setLanguagePref(nextLang);
    void runAction(async () => {
      const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
        'loadout_set_language',
        { language: nextLang },
      );
      applySnapshot(res.snapshot);
    });
  };

  // Trigger non-blocking auto-check once after initial snapshot loads
  useEffect(() => {
    if (!snapshot || autoCheckedRef.current) return;
    autoCheckedRef.current = true;
    if (!snapshot.update?.autoCheck) return;
    const client = clientRef.current;
    if (!client) return;
    void client
      .callTool<{ snapshot: GlobalSnapshot }>('loadout_check_update', { force: false })
      .then((res) => {
        if (res.snapshot) applySnapshot(res.snapshot);
      })
      .catch(() => {
        // silent on background auto-check failure
      });
  }, [snapshot, applySnapshot]);

  const handleCheckUpdate = async () => {
    const client = clientRef.current;
    if (!client) return;
    setCheckingUpdate(true);
    setError(null);
    try {
      const res = await client.callTool<{ snapshot: GlobalSnapshot }>('loadout_check_update', {
        force: true,
      });
      if (res.snapshot) applySnapshot(res.snapshot);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleApplyUpdate = async () => {
    const client = clientRef.current;
    if (!client) return;
    setApplyingUpdate(true);
    setError(null);
    try {
      const res = await client.callTool<{ snapshot: GlobalSnapshot }>('loadout_apply_update', {});
      if (res.snapshot) {
        applySnapshot(res.snapshot);
        if (res.snapshot.update.latestVersion) {
          setNotice(t('updateInstalledBanner', { version: res.snapshot.update.latestVersion }));
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setApplyingUpdate(false);
    }
  };

  const handleToggleUpdateSetting = async (patch: { autoCheck?: boolean; autoUpdate?: boolean }) => {
    const client = clientRef.current;
    if (!client) return;
    setError(null);
    try {
      const res = await client.callTool<{ snapshot: GlobalSnapshot }>(
        'loadout_set_update_settings',
        patch,
      );
      if (res.snapshot) applySnapshot(res.snapshot);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleToggleMcp = (name: string, enable: boolean) =>
    runAction(
      async () => {
        const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
          'loadout_toggle_global_mcp',
          { name, enable },
        );
        applySnapshot(res.snapshot);
      },
      enable ? t('noticeMcpEnabled', { name }) : t('noticeMcpDisabled', { name }),
    );

  const handleAddMcp = (input: AddMcpInput) =>
    runAction(async () => {
      const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
        'loadout_add_mcp',
        input as unknown as Record<string, unknown>,
      );
      applySnapshot(res.snapshot);
    }, t('noticeMcpAdded', { name: input.name }));

  const handleDeleteMcp = (name: string, scope: 'global' | 'optional') =>
    runAction(async () => {
      const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
        'loadout_delete_mcp',
        { name, scope },
      );
      applySnapshot(res.snapshot);
    }, t('noticeMcpDeleted', { name }));

  const handleToggleSkill = (name: string, enable: boolean) =>
    runAction(
      async () => {
        const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
          'loadout_toggle_global_skill',
          { name, enable },
        );
        applySnapshot(res.snapshot);
      },
      enable ? t('noticeSkillEnabled', { name }) : t('noticeSkillDisabled', { name }),
    );

  const handleDeleteSkill = (name: string, scope: 'global' | 'optional') =>
    runAction(async () => {
      const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
        'loadout_delete_skill',
        { name, scope },
      );
      applySnapshot(res.snapshot);
    }, t('noticeSkillDeleted', { name }));

  const handleTogglePlugin = (dir: string, enable: boolean) =>
    runAction(
      async () => {
        const res = await clientRef.current!.callTool<{ snapshot: GlobalSnapshot }>(
          'loadout_toggle_global_plugin',
          { dir, enable },
        );
        applySnapshot(res.snapshot);
      },
      enable ? t('noticePluginEnabled', { name: dir }) : t('noticePluginDisabled', { name: dir }),
    );

  const handleSelectProject = (projectPath: string) =>
    runAction(async () => {
      await loadProjectDetail(projectPath);
    });

  const handleToggleProjectItem = (
    projectPath: string,
    kind: 'plugin' | 'skill',
    itemName: string,
    enabled: boolean,
  ) =>
    runAction(
      async () => {
        const res = await clientRef.current!.callTool<{
          snapshot: GlobalSnapshot;
          project: ProjectDetail;
        }>('loadout_toggle_project_item', { projectPath, kind, itemName, enabled });
        applySnapshot(res.snapshot);
        setProjectDetail(res.project);
      },
      enabled
        ? t('noticeProjectItemEnabled', { name: itemName })
        : t('noticeProjectItemDisabled', { name: itemName }),
    );

  const handleScopeGlobalToProject = (
    projectPath: string,
    kind: 'mcp' | 'plugin' | 'skill',
    id: string,
    enableForProject: boolean,
  ) =>
    runAction(
      async () => {
        const res = await clientRef.current!.callTool<{
          snapshot: GlobalSnapshot;
          project: ProjectDetail;
        }>('loadout_scope_to_project', { projectPath, kind, id, enableForProject });
        applySnapshot(res.snapshot);
        setProjectDetail(res.project);
      },
      enableForProject
        ? t('noticeScopedOnlyProject', { name: id })
        : t('noticeScopedOptional', { name: id }),
    );

  const handleAddProjectMcp = (projectPath: string, input: AddMcpInput) =>
    runAction(async () => {
      const res = await clientRef.current!.callTool<{
        snapshot: GlobalSnapshot;
        project: ProjectDetail;
      }>('loadout_add_project_mcp', {
        projectPath,
        ...(input as unknown as Record<string, unknown>),
      });
      applySnapshot(res.snapshot);
      setProjectDetail(res.project);
    }, t('noticeProjectMcpAdded', { name: input.name }));

  const handleDeleteProjectMcp = (projectPath: string, name: string) =>
    runAction(async () => {
      const res = await clientRef.current!.callTool<{
        snapshot: GlobalSnapshot;
        project: ProjectDetail;
      }>('loadout_delete_project_mcp', { projectPath, name });
      applySnapshot(res.snapshot);
      setProjectDetail(res.project);
    }, t('noticeProjectMcpDeleted', { name }));

  const handleDeleteProjectSkill = (projectPath: string, name: string) =>
    runAction(async () => {
      const res = await clientRef.current!.callTool<{
        snapshot: GlobalSnapshot;
        project: ProjectDetail;
      }>('loadout_delete_project_skill', { projectPath, name });
      applySnapshot(res.snapshot);
      setProjectDetail(res.project);
    }, t('noticeProjectSkillDeleted', { name }));

  return (
    <div className="app-shell">
      <header className="header-bar">
        <div className="brand">
          <div className="brand-icon">AL</div>
          <div>
            <h1 className="brand-title">AGY Loadout</h1>
            <div className="brand-sub">{t('appSubtitle')}</div>
          </div>
        </div>

        <div className="overview-stats">
          {snapshot && (
            <>
              <span className="stat-pill">
                {t('statGlobalMcp')} <strong>{snapshot.counts.globalMcps}</strong>
              </span>
              <span className="stat-pill">
                {t('statGlobalSkill')} <strong>{snapshot.counts.globalSkills}</strong>
              </span>
              <span className="stat-pill">
                {t('statGlobalPlugin')} <strong>{snapshot.counts.globalPlugins}</strong>
              </span>
              <button
                type="button"
                className={`version-btn ${snapshot.update.hasUpdate ? 'has-update' : ''}`}
                title={t('tabAbout')}
                onClick={() => setActiveTab('about')}
              >
                {snapshot.update.hasUpdate && <span className="update-dot" />}
                v{snapshot.update.currentVersion}
              </button>
            </>
          )}
          <select
            className="lang-select"
            aria-label="Language"
            value={languagePref}
            onChange={(e) => handleLanguageChange(e.target.value)}
            disabled={busy}
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.code === 'auto' ? `🌐 ${t('langAuto')}` : opt.nativeLabel}
              </option>
            ))}
          </select>
          <button className="btn btn-sm" onClick={refreshAll} disabled={busy}>
            {busy ? t('refreshing') : t('refresh')}
          </button>
        </div>
      </header>

      <div className="nav-tabs">
        <div className="tab-group">
          <button
            className={`tab-btn ${activeTab === 'global' ? 'active' : ''}`}
            onClick={() => setActiveTab('global')}
          >
            {t('tabGlobal')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
            onClick={() => setActiveTab('projects')}
          >
            {t('tabProjects')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'about' ? 'active' : ''}`}
            onClick={() => setActiveTab('about')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            {t('tabAbout')}
            {snapshot?.update.hasUpdate && snapshot.update.status !== 'updated' && (
              <span className="update-dot" />
            )}
          </button>
        </div>
      </div>

      {snapshot?.update.hasUpdate && snapshot.update.status !== 'updated' && snapshot.update.latestVersion && activeTab !== 'about' && (
        <div className="banner banner-info">
          <span>{t('updateAvailableBanner', { version: snapshot.update.latestVersion })}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-sm btn-primary"
              disabled={applyingUpdate}
              onClick={handleApplyUpdate}
            >
              {applyingUpdate ? t('updateUpdating') : t('updateApplyNow')}
            </button>
            <button className="btn btn-sm" onClick={() => setActiveTab('about')}>
              {t('tabAbout')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="banner banner-error">
          <span>{error}</span>
          <button className="btn btn-sm" onClick={() => setError(null)}>
            {t('close')}
          </button>
        </div>
      )}

      {notice && (
        <div className="banner banner-success">
          <span>{notice}</span>
          <button className="btn btn-sm" onClick={() => setNotice(null)}>
            {t('close')}
          </button>
        </div>
      )}

      {!snapshot ? (
        <div className="empty-state">{t('loadingConfig')}</div>
      ) : activeTab === 'global' ? (
        <GlobalTab
          snapshot={snapshot}
          busy={busy}
          t={t}
          onToggleMcp={handleToggleMcp}
          onAddMcp={handleAddMcp}
          onDeleteMcp={handleDeleteMcp}
          onToggleSkill={handleToggleSkill}
          onDeleteSkill={handleDeleteSkill}
          onTogglePlugin={handleTogglePlugin}
        />
      ) : activeTab === 'projects' ? (
        <ProjectsTab
          snapshot={snapshot}
          selectedProjectPath={selectedProjectPath}
          projectDetail={projectDetail}
          busy={busy}
          t={t}
          onSelectProject={handleSelectProject}
          onToggleProjectItem={handleToggleProjectItem}
          onScopeGlobalToProject={handleScopeGlobalToProject}
          onAddProjectMcp={handleAddProjectMcp}
          onDeleteProjectMcp={handleDeleteProjectMcp}
          onDeleteProjectSkill={handleDeleteProjectSkill}
        />
      ) : (
        <AboutTab
          snapshot={snapshot}
          checking={checkingUpdate}
          updating={applyingUpdate}
          canOpenLinks={Boolean(clientRef.current?.canOpenLinks())}
          t={t}
          onCheckNow={handleCheckUpdate}
          onApplyUpdate={handleApplyUpdate}
          onToggleSetting={handleToggleUpdateSetting}
          onOpenLink={(url) => void clientRef.current?.openLink(url)}
        />
      )}
    </div>
  );
};
