import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import type { GlobalSnapshot, ProjectDetail } from '../shared/types';

export interface ToolPayload {
  snapshot?: GlobalSnapshot;
  project?: ProjectDetail;
  initialProjectPath?: string;
}

export class LoadoutClient {
  readonly app: App;
  private connected = false;
  private onHostLocale?: (locale: string) => void;

  constructor(handlers: {
    onInitialPayload: (payload: ToolPayload) => void;
    onError: (msg: string) => void;
    onHostLocale?: (locale: string) => void;
  }) {
    this.onHostLocale = handlers.onHostLocale;
    this.app = new App({ name: 'AGY Loadout', version: '0.1.0' }, {});

    this.app.ontoolresult = (result) => {
      if (result.isError) {
        const text = result.content
          ?.map((c) => ('text' in c ? c.text : ''))
          .filter(Boolean)
          .join('\n');
        handlers.onError(text || 'Failed to load AGY Loadout.');
        return;
      }
      if (result.structuredContent) {
        handlers.onInitialPayload(result.structuredContent as unknown as ToolPayload);
      }
    };

    this.app.onhostcontextchanged = (ctx) => {
      if (ctx.theme) applyDocumentTheme(ctx.theme);
      if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
      if (ctx.locale && this.onHostLocale) this.onHostLocale(ctx.locale);
    };
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    await this.app.connect();
    this.connected = true;
    const ctx = this.app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    if (ctx?.locale && this.onHostLocale) this.onHostLocale(ctx.locale);
  }

  canOpenLinks(): boolean {
    try {
      return Boolean(this.app.getHostCapabilities()?.openLinks);
    } catch {
      return false;
    }
  }

  async openLink(url: string): Promise<void> {
    if (this.canOpenLinks()) {
      await this.app.openLink({ url });
    }
  }

  async callTool<T = ToolPayload>(name: string, args: Record<string, unknown> = {}): Promise<T> {
    const result = await this.app.callServerTool({ name, arguments: args });
    if (result.isError) {
      const text = result.content
        ?.map((c) => ('text' in c ? c.text : ''))
        .filter(Boolean)
        .join('\n');
      throw new Error(text || `Tool "${name}" failed.`);
    }
    return (result.structuredContent ?? {}) as T;
  }
}
