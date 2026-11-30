import React, { useState } from 'react';
import type { AddMcpInput, McpTransportType } from '../../shared/types';
import type { Translator } from '../i18n';

interface AddMcpModalProps {
  title: string;
  showScopeSelector?: boolean;
  t: Translator;
  onClose: () => void;
  onSubmit: (input: AddMcpInput) => Promise<void>;
}

function parseKeyValueLines(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    const colonIdx = trimmed.indexOf(':');
    const sepIdx =
      eqIdx > 0 && (colonIdx < 0 || eqIdx < colonIdx)
        ? eqIdx
        : colonIdx > 0
          ? colonIdx
          : -1;
    if (sepIdx > 0) {
      const key = trimmed.slice(0, sepIdx).trim();
      const value = trimmed.slice(sepIdx + 1).trim();
      if (key) result[key] = value;
    }
  }
  return result;
}

export const AddMcpModal: React.FC<AddMcpModalProps> = ({
  title,
  showScopeSelector = false,
  t,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [transport, setTransport] = useState<McpTransportType>('stdio');
  const [scope, setScope] = useState<'global' | 'optional'>('global');
  const [command, setCommand] = useState('');
  const [argsText, setArgsText] = useState('');
  const [envText, setEnvText] = useState('');
  const [url, setUrl] = useState('');
  const [headersText, setHeadersText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload: AddMcpInput = {
        name: name.trim(),
        transport,
        ...(showScopeSelector ? { scope } : {}),
      };
      if (transport === 'stdio') {
        payload.command = command.trim();
        const parsedArgs = argsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (parsedArgs.length > 0) payload.args = parsedArgs;
        const parsedEnv = parseKeyValueLines(envText);
        if (Object.keys(parsedEnv).length > 0) payload.env = parsedEnv;
      } else {
        payload.url = url.trim();
        const parsedHeaders = parseKeyValueLines(headersText);
        if (Object.keys(parsedHeaders).length > 0) payload.headers = parsedHeaders;
      }
      await onSubmit(payload);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h3 className="panel-title">{title}</h3>

        {error && <div className="banner banner-error">{error}</div>}

        <div className="form-field">
          <label className="form-label">{t('fieldName')}</label>
          <input
            className="input"
            placeholder={t('fieldNamePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <span className="form-hint">{t('fieldNameHint')}</span>
        </div>

        {showScopeSelector && (
          <div className="form-field">
            <label className="form-label">{t('fieldScope')}</label>
            <select
              className="select"
              value={scope}
              onChange={(e) => setScope(e.target.value as 'global' | 'optional')}
            >
              <option value="global">{t('scopeGlobalOption')}</option>
              <option value="optional">{t('scopeOptionalOption')}</option>
            </select>
          </div>
        )}

        <div className="form-field">
          <label className="form-label">{t('fieldTransport')}</label>
          <div className="tab-group">
            <button
              type="button"
              className={`tab-btn ${transport === 'stdio' ? 'active' : ''}`}
              onClick={() => setTransport('stdio')}
            >
              {t('transportStdio')}
            </button>
            <button
              type="button"
              className={`tab-btn ${transport === 'http' ? 'active' : ''}`}
              onClick={() => setTransport('http')}
            >
              {t('transportHttp')}
            </button>
          </div>
        </div>

        {transport === 'stdio' ? (
          <>
            <div className="form-field">
              <label className="form-label">{t('fieldCommand')}</label>
              <input
                className="input"
                placeholder={t('fieldCommandPlaceholder')}
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">{t('fieldArgs')}</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder={'-y\n@modelcontextprotocol/server-filesystem\n/path/to/dir'}
                value={argsText}
                onChange={(e) => setArgsText(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label">{t('fieldEnv')}</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="API_KEY=your-secret-key"
                value={envText}
                onChange={(e) => setEnvText(e.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <div className="form-field">
              <label className="form-label">{t('fieldUrl')}</label>
              <input
                className="input"
                type="url"
                placeholder="https://example.com/mcp"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">{t('fieldHeaders')}</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Authorization: Bearer xxxxx"
                value={headersText}
                onChange={(e) => setHeadersText(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? t('saving') : t('confirmAdd')}
          </button>
        </div>
      </form>
    </div>
  );
};
