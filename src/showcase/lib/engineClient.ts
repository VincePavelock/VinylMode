/**
 * Live connection to the private VinylCode engine through its secure HTTP gateway.
 * Contract: docs/ENGINE_INTERFACE.md. The endpoint and access token are entered at
 * run time on the engineer's Mac. The token is kept in this tab's session storage
 * only, never in code, builds or the repository.
 */
import type {
  EngineConnection,
  EngineJobRequest,
  EngineJobStatus,
  EngineRenderManifest,
} from '../../models/engine';
import { validateRenderManifest } from '../../models/engine';

const ENDPOINT_KEY = 'vinylmode-showcase-engine-endpoint';
const TOKEN_KEY = 'vinylmode-showcase-engine-token';

export function loadEngineSettings() {
  return {
    endpoint: localStorage.getItem(ENDPOINT_KEY) ?? '',
    hasToken: !!sessionStorage.getItem(TOKEN_KEY),
  };
}

export function saveEngineSettings(endpoint: string, token?: string) {
  localStorage.setItem(ENDPOINT_KEY, endpoint.trim());
  if (token !== undefined) {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  }
}

export function engineEndpointAllowed(url: string): string | null {
  try {
    const u = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
    if (u.protocol !== 'https:' && !(local && u.protocol === 'http:'))
      return 'Use HTTPS (plain HTTP is allowed only for localhost).';
    if (u.username || u.password) return 'Do not put credentials in the URL.';
    return null;
  } catch {
    return 'Enter a valid URL.';
  }
}

export class HttpEngineConnection implements EngineConnection {
  readonly connectivity = 'live' as const;
  constructor(private readonly base: string) {}

  private headers(): HeadersInit {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private url(path: string) {
    return this.base.replace(/\/+$/, '') + path;
  }

  private async json<T>(res: Response): Promise<T> {
    if (!res.ok) throw new Error(`Engine responded ${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  }

  async health(): Promise<{ ok: boolean; engineVersion?: string }> {
    return this.json(await fetch(this.url('/v1/health'), { headers: this.headers() }));
  }

  async submit(request: EngineJobRequest, master: Blob): Promise<EngineJobStatus> {
    const body = new FormData();
    body.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }));
    body.append('master', master, request.master.fileName);
    return this.json(await fetch(this.url('/v1/jobs'), { method: 'POST', headers: this.headers(), body }));
  }

  async status(jobId: string): Promise<EngineJobStatus> {
    return this.json(await fetch(this.url(`/v1/jobs/${encodeURIComponent(jobId)}`), { headers: this.headers() }));
  }

  async fetchRender(jobId: string): Promise<{ manifest: EngineRenderManifest; audio: Blob }> {
    const id = encodeURIComponent(jobId);
    const manifest = await this.json<EngineRenderManifest>(
      await fetch(this.url(`/v1/jobs/${id}/manifest`), { headers: this.headers() }),
    );
    const errors = validateRenderManifest(manifest);
    if (errors.length) throw new Error(`Engine manifest rejected: ${errors.join(' ')}`);
    const res = await fetch(this.url(`/v1/jobs/${id}/render`), { headers: this.headers() });
    if (!res.ok) throw new Error(`Render download failed: ${res.status}`);
    return { manifest, audio: await res.blob() };
  }
}
