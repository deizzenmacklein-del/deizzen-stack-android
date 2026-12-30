import type { HealthData, MeData, StatsData } from './auth/types';

export const API_BASE = 'https://panel.deizzen.net/api';

// Every request must settle: a slow or hung network never blocks the UI.
const DEFAULT_TIMEOUT_MS = 10000;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        try {
          controller.abort();
        } catch {
          // ignore
        }
        reject(new ApiError(0, 'offline'));
      }, timeoutMs);
    });
    const res = await Promise.race([
      fetch(`${API_BASE}${path}`, { ...init, headers, signal: controller.signal }),
      timeout,
    ]);
    let data: unknown = null;
    try {
      data = await Promise.race([res.json(), timeout]);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      data = null;
    }
    if (!res.ok) {
      const msg = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : '';
      throw new ApiError(res.status, msg || 'server_error');
    }
    if (data && typeof data === 'object' && 'error' in data) {
      throw new ApiError(res.status, String((data as { error: unknown }).error));
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, 'offline');
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface AuthResult {
  token: string;
  me: MeData;
}

export function fetchHealth(): Promise<HealthData> {
  return request<HealthData>('/health');
}

export function fetchMe(token: string): Promise<MeData> {
  return request<MeData>('/me', {}, token);
}

export function fetchStats(token: string): Promise<StatsData> {
  return request<StatsData>('/stats', {}, token);
}

export function fetchUnread(token: string): Promise<{ unread: number }> {
  return request<{ unread: number }>('/notifications/unread', {}, token);
}

export function appSignup(username: string, password: string): Promise<AuthResult> {
  return request<AuthResult>('/app/signup', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function appLogin(username: string, password: string): Promise<AuthResult> {
  return request<AuthResult>('/app/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function appLogout(token: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/app/logout', { method: 'POST', body: '{}' }, token, 5000);
}

export function updateProfileName(token: string, name: string): Promise<{ me: MeData }> {
  return request<{ me: MeData }>('/app/profile', { method: 'POST', body: JSON.stringify({ name }) }, token);
}

export function importAppId(token: string, appId: string): Promise<{ me: MeData }> {
  return request<{ me: MeData }>('/app/import', { method: 'POST', body: JSON.stringify({ app_id: appId }) }, token);
}

export function revokeToken(token: string): Promise<{ revoked: boolean }> {
  return request<{ revoked: boolean }>('/pair/revoke', { method: 'POST', body: '{}' }, token, 5000);
}
