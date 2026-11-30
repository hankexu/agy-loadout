import React from 'react';
import type { UpdateInfo } from '../../shared/types';
import type { Translator } from '../i18n';

interface UpdateModalProps {
  update: UpdateInfo;
  checking: boolean;
  updating: boolean;
  canOpenLinks: boolean;
  t: Translator;
  onClose: () => void;
  onCheckNow: () => Promise<void>;
  onApplyUpdate: () => Promise<void>;
  onToggleSetting: (patch: { autoCheck?: boolean; autoUpdate?: boolean }) => Promise<void>;
  onOpenReleaseLink: (url: string) => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  update,
  checking,
  updating,
  canOpenLinks,
  t,
  onClose,
  onCheckNow,
  onApplyUpdate,
  onToggleSetting,
  onOpenReleaseLink,
}) => {
  const busy = checking || updating;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title">
          <span>{t('updateTitle')}</span>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            {t('close')}
          </button>
        </div>

        <div className="item-card">
          <div className="item-main">
            <div className="item-title-row">
              <span className="item-name">
                {t('updateCurrentVersion')}: v{update.currentVersion}
              </span>
              {update.status === 'updated' ? (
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

          <div className="item-actions">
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

        {update.status === 'error' && update.error && (
          <div className="banner banner-error">{update.error}</div>
        )}

        {update.status === 'updated' && update.latestVersion && (
          <div className="banner banner-success">
            {t('updateInstalledBanner', { version: update.latestVersion })}
          </div>
        )}

        {/* Settings */}
        <div className="section-block">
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
        </div>

        {/* Release Notes */}
        {update.releaseNotes && (
          <div className="section-block">
            <div className="panel-title">
              <span>{t('updateReleaseNotes')}</span>
              {canOpenLinks && update.releaseUrl && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenReleaseLink(update.releaseUrl)}
                >
                  {t('updateViewRelease')}
                </button>
              )}
            </div>
            <pre className="release-notes">{update.releaseNotes}</pre>
          </div>
        )}
      </div>
    </div>
  );
};
