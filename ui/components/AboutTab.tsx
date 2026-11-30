import React from 'react';
import type { GlobalSnapshot } from '../../shared/types';
import type { Translator } from '../i18n';

const REPO_URL = 'https://github.com/hankexu/agy-loadout';
const AUTHOR_URL = 'https://github.com/hankexu';
const AUTHOR_NAME = 'hankexu';

interface AboutTabProps {
  snapshot: GlobalSnapshot;
  checking: boolean;
  updating: boolean;
  canOpenLinks: boolean;
  t: Translator;
  onCheckNow: () => Promise<void>;
  onApplyUpdate: () => Promise<void>;
  onToggleSetting: (patch: { autoCheck?: boolean; autoUpdate?: boolean }) => Promise<void>;
  onOpenLink: (url: string) => void;
}

export const AboutTab: React.FC<AboutTabProps> = ({
  snapshot,
  checking,
  updating,
  canOpenLinks,
  t,
  onCheckNow,
  onApplyUpdate,
  onToggleSetting,
  onOpenLink,
}) => {
  const { update, paths } = snapshot;
  const busy = checking || updating;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* About & Author card */}
      <div className="panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div className="brand">
            <div className="brand-icon">AL</div>
            <div>
              <div className="item-title-row">
                <span className="brand-title">AGY Loadout</span>
                <span className="badge badge-info">v{update.currentVersion}</span>
              </div>
              <div className="brand-sub">{t('appSubtitle')}</div>
            </div>
          </div>

          {canOpenLinks && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onOpenLink(REPO_URL)}
            >
              {t('aboutOpenGithub')}
            </button>
          )}
        </div>

        <div className="card-list">
          <div className="item-card">
            <div className="item-main">
              <div className="item-title-row">
                <span className="form-label">{t('aboutAuthor')}</span>
              </div>
              <div className="item-title-row">
                <span className="item-name">{AUTHOR_NAME}</span>
                <span className="item-code">{AUTHOR_URL}</span>
              </div>
            </div>
            {canOpenLinks && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onOpenLink(AUTHOR_URL)}
              >
                GitHub
              </button>
            )}
          </div>

          <div className="item-card">
            <div className="item-main">
              <div className="item-title-row">
                <span className="form-label">{t('aboutRepo')}</span>
              </div>
              <div className="item-code">{REPO_URL}</div>
            </div>
            {canOpenLinks && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onOpenLink(REPO_URL)}
              >
                {t('aboutOpenGithub')}
              </button>
            )}
          </div>

          <div className="item-card">
            <div className="item-main">
              <div className="item-title-row">
                <span className="form-label">{t('aboutLicense')}</span>
                <span className="badge badge-optional">MIT</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Updates & Settings panel */}
      <div className="panel">
        <div className="panel-title">
          <span>{t('updateTitle')}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-sm" disabled={busy} onClick={onCheckNow}>
              {checking ? t('updateChecking') : t('updateCheckNow')}
            </button>
            {update.hasUpdate && update.status !== 'updated' && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={busy}
                onClick={onApplyUpdate}
              >
                {updating ? t('updateUpdating') : t('updateApplyNow')}
              </button>
            )}
          </div>
        </div>

        <div className="item-card">
          <div className="item-main">
            <div className="item-title-row">
              <span className="item-name">
                {t('updateCurrentVersion')}: v{update.currentVersion}
              </span>
              {update.status === 'updated' && update.latestVersion ? (
                <span className="badge badge-global">v{update.latestVersion}</span>
              ) : update.hasUpdate && update.latestVersion ? (
                <span className="badge badge-warn">
                  {t('updateLatestVersion')}: v{update.latestVersion}
                </span>
              ) : update.latestVersion ? (
                <span className="badge badge-global">{t('updateUpToDate')}</span>
              ) : null}
            </div>
            {update.checkedAt && (
              <div className="form-hint">
                {t('updateLastChecked')}: {new Date(update.checkedAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {update.status === 'error' && update.error && (
          <div className="banner banner-error">{update.error}</div>
        )}

        {update.status === 'updated' && update.latestVersion && (
          <div className="banner banner-success">
            {t('updateInstalledBanner', { version: update.latestVersion })}
          </div>
        )}

        <div className="item-card">
          <div className="item-main">
            <div className="item-name">{t('updateAutoCheck')}</div>
            <div className="item-desc">{t('updateAutoCheckDesc')}</div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={update.autoCheck}
              disabled={busy}
              onChange={(e) => onToggleSetting({ autoCheck: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="item-card">
          <div className="item-main">
            <div className="item-name">{t('updateAutoUpdate')}</div>
            <div className="item-desc">{t('updateAutoUpdateDesc')}</div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={update.autoUpdate}
              disabled={busy}
              onChange={(e) => onToggleSetting({ autoUpdate: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        {update.releaseNotes && (
          <div className="section-block">
            <div className="panel-title">
              <span>{t('updateReleaseNotes')}</span>
              {canOpenLinks && update.releaseUrl && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenLink(update.releaseUrl)}
                >
                  {t('updateViewRelease')}
                </button>
              )}
            </div>
            <pre className="release-notes">{update.releaseNotes}</pre>
          </div>
        )}
      </div>

      {/* Local Config Directories */}
      <div className="panel">
        <div className="panel-title">
          <span>{t('aboutPaths')}</span>
        </div>
        <div className="kv-row" style={{ flexDirection: 'column', gap: 6 }}>
          <div className="item-code">{paths.geminiConfigDir}</div>
          <div className="item-code">{paths.optionalPluginsDir}</div>
          <div className="item-code">{paths.optionalSkillsDir}</div>
        </div>
      </div>
    </div>
  );
};
