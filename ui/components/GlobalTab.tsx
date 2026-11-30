import React, { useMemo, useState } from 'react';
import type { AddMcpInput, GlobalSnapshot } from '../../shared/types';
import type { Translator } from '../i18n';
import { AddMcpModal } from './AddMcpModal';

type SubTab = 'mcps' | 'skills' | 'plugins';

interface GlobalTabProps {
  snapshot: GlobalSnapshot;
  busy: boolean;
  t: Translator;
  onToggleMcp: (name: string, enable: boolean) => Promise<void>;
  onAddMcp: (input: AddMcpInput) => Promise<void>;
  onDeleteMcp: (name: string, scope: 'global' | 'optional') => Promise<void>;
  onToggleSkill: (name: string, enable: boolean) => Promise<void>;
  onDeleteSkill: (name: string, scope: 'global' | 'optional') => Promise<void>;
  onTogglePlugin: (dir: string, enable: boolean) => Promise<void>;
}

export const GlobalTab: React.FC<GlobalTabProps> = ({
  snapshot,
  busy,
  t,
  onToggleMcp,
  onAddMcp,
  onDeleteMcp,
  onToggleSkill,
  onDeleteSkill,
  onTogglePlugin,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('mcps');
  const [query, setQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredMcps = useMemo(
    () =>
      snapshot.mcps.filter(
        (m) =>
          !normalizedQuery ||
          m.name.toLowerCase().includes(normalizedQuery) ||
          m.summary.toLowerCase().includes(normalizedQuery),
      ),
    [snapshot.mcps, normalizedQuery],
  );

  const filteredSkills = useMemo(
    () =>
      snapshot.skills.filter(
        (s) =>
          !normalizedQuery ||
          s.name.toLowerCase().includes(normalizedQuery) ||
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.description.toLowerCase().includes(normalizedQuery),
      ),
    [snapshot.skills, normalizedQuery],
  );

  const filteredPlugins = useMemo(
    () =>
      snapshot.plugins.filter(
        (p) =>
          !normalizedQuery ||
          p.dir.toLowerCase().includes(normalizedQuery) ||
          p.name.toLowerCase().includes(normalizedQuery) ||
          p.description.toLowerCase().includes(normalizedQuery),
      ),
    [snapshot.plugins, normalizedQuery],
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="toolbar">
        <div className="tab-group">
          <button
            className={`tab-btn ${subTab === 'mcps' ? 'active' : ''}`}
            onClick={() => setSubTab('mcps')}
          >
            MCP Servers ({snapshot.mcps.length})
          </button>
          <button
            className={`tab-btn ${subTab === 'skills' ? 'active' : ''}`}
            onClick={() => setSubTab('skills')}
          >
            Skills ({snapshot.skills.length})
          </button>
          <button
            className={`tab-btn ${subTab === 'plugins' ? 'active' : ''}`}
            onClick={() => setSubTab('plugins')}
          >
            Plugins ({snapshot.plugins.length})
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
          <input
            className="input search-box"
            placeholder={t('searchNameOrDesc')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {subTab === 'mcps' && (
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)} disabled={busy}>
              {t('addMcp')}
            </button>
          )}
        </div>
      </div>

      {subTab === 'mcps' && (
        <div className="card-list">
          {filteredMcps.length === 0 ? (
            <div className="empty-state">{t('emptyMcps')}</div>
          ) : (
            filteredMcps.map((mcp) => {
              const delKey = `mcp:${mcp.status}:${mcp.name}`;
              return (
                <div
                  key={delKey}
                  className={`item-card ${mcp.status === 'optional' ? 'muted' : ''}`}
                >
                  <div className="item-main">
                    <div className="item-title-row">
                      <span className="item-name">{mcp.name}</span>
                      <span className={`badge ${mcp.status === 'global' ? 'badge-global' : 'badge-optional'}`}>
                        {mcp.status === 'global' ? t('badgeGlobalEnabled') : t('badgeOptionalRepo')}
                      </span>
                      <span className="badge badge-info">{mcp.transport.toUpperCase()}</span>
                    </div>
                    {mcp.summary && <div className="item-code">{mcp.summary}</div>}
                    {(mcp.env.length > 0 || mcp.headers.length > 0) && (
                      <div className="kv-row">
                        {mcp.env.map((item) => (
                          <span key={`env-${item.key}`} className="kv-chip">
                            {item.sensitive ? '🔒 ' : ''}
                            {item.key}={item.maskedValue}
                          </span>
                        ))}
                        {mcp.headers.map((item) => (
                          <span key={`hdr-${item.key}`} className="kv-chip">
                            {item.sensitive ? '🔒 ' : ''}
                            {item.key}: {item.maskedValue}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="item-actions">
                    <label
                      className="switch"
                      title={
                        mcp.status === 'global'
                          ? t('switchDisableMcpTitle')
                          : t('switchEnableMcpTitle')
                      }
                    >
                      <input
                        type="checkbox"
                        checked={mcp.status === 'global'}
                        disabled={busy}
                        onChange={(e) => onToggleMcp(mcp.name, e.target.checked)}
                      />
                      <span className="slider" />
                    </label>

                    {confirmDeleteKey === delKey ? (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={busy}
                          onClick={async () => {
                            await onDeleteMcp(mcp.name, mcp.status);
                            setConfirmDeleteKey(null);
                          }}
                        >
                          {t('confirmDelete')}
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => setConfirmDeleteKey(null)}
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn btn-sm btn-danger"
                        disabled={busy}
                        onClick={() => setConfirmDeleteKey(delKey)}
                      >
                        {t('delete')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'skills' && (
        <div className="card-list">
          {filteredSkills.length === 0 ? (
            <div className="empty-state">{t('emptySkills')}</div>
          ) : (
            filteredSkills.map((skill) => {
              const delKey = `skill:${skill.status}:${skill.name}`;
              return (
                <div
                  key={delKey}
                  className={`item-card ${skill.status === 'optional' ? 'muted' : ''}`}
                >
                  <div className="item-main">
                    <div className="item-title-row">
                      <span className="item-name">{skill.title}</span>
                      {skill.title !== skill.name && (
                        <span className="item-code">{skill.name}</span>
                      )}
                      <span className={`badge ${skill.status === 'global' ? 'badge-global' : 'badge-optional'}`}>
                        {skill.status === 'global' ? t('badgeGlobalEnabled') : t('badgeOptionalRepo')}
                      </span>
                    </div>
                    {skill.description && <div className="item-desc">{skill.description}</div>}
                  </div>
                  <div className="item-actions">
                    <label
                      className="switch"
                      title={
                        skill.status === 'global'
                          ? t('switchDisableSkillTitle')
                          : t('switchEnableSkillTitle')
                      }
                    >
                      <input
                        type="checkbox"
                        checked={skill.status === 'global'}
                        disabled={busy}
                        onChange={(e) => onToggleSkill(skill.name, e.target.checked)}
                      />
                      <span className="slider" />
                    </label>

                    {confirmDeleteKey === delKey ? (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={busy}
                          onClick={async () => {
                            await onDeleteSkill(skill.name, skill.status);
                            setConfirmDeleteKey(null);
                          }}
                        >
                          {t('confirmDelete')}
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => setConfirmDeleteKey(null)}
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn btn-sm btn-danger"
                        disabled={busy}
                        onClick={() => setConfirmDeleteKey(delKey)}
                      >
                        {t('delete')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'plugins' && (
        <div className="card-list">
          <div className="banner banner-info">
            <span>{t('pluginScopeHint')}</span>
          </div>
          {filteredPlugins.length === 0 ? (
            <div className="empty-state">{t('emptyPlugins')}</div>
          ) : (
            filteredPlugins.map((plugin) => (
              <div
                key={`${plugin.status}:${plugin.dir}`}
                className={`item-card ${plugin.status === 'optional' ? 'muted' : ''}`}
              >
                <div className="item-main">
                  <div className="item-title-row">
                    <span className="item-name">{plugin.name}</span>
                    <span className="item-code">{plugin.dir}</span>
                    <span className={`badge ${plugin.status === 'global' ? 'badge-global' : 'badge-optional'}`}>
                      {plugin.status === 'global' ? t('badgeGlobalEnabled') : t('badgeOptionalRepo')}
                    </span>
                    {plugin.isSelf && <span className="badge badge-warn">{t('badgeThisPlugin')}</span>}
                  </div>
                  {plugin.description && <div className="item-desc">{plugin.description}</div>}
                  <div className="kv-row">
                    <span className="kv-chip">MCP: {plugin.mcpCount}</span>
                    <span className="kv-chip">Skills: {plugin.skillCount}</span>
                    <span className="kv-chip">Rules: {plugin.ruleCount}</span>
                  </div>
                </div>
                <div className="item-actions">
                  <button
                    className="btn btn-sm"
                    disabled={busy || plugin.isSelf}
                    onClick={() => onTogglePlugin(plugin.dir, plugin.status === 'optional')}
                  >
                    {plugin.isSelf
                      ? t('protectedLabel')
                      : plugin.status === 'global'
                        ? t('moveToOptional')
                        : t('moveToGlobal')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showAddModal && (
        <AddMcpModal
          title={t('modalAddMcpTitle')}
          showScopeSelector
          t={t}
          onClose={() => setShowAddModal(false)}
          onSubmit={onAddMcp}
        />
      )}
    </div>
  );
};
