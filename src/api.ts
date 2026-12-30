import type { HealthData, MeData, PairingStart, StatsData } from './auth/types';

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
        reject(new ApiError(0, 'Not available'));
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
      const msg = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : 'Not available';
      throw new ApiError(res.status, msg || 'Not available');
    }
    if (data && typeof data === 'object' && 'error' in data) {
      throw new ApiError(res.status, 'Not available');
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, 'Not available');
  } finally {
    if (timer) clearTimeout(timer);
  }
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

export function startPairing(): Promise<PairingStart> {
  return request<PairingStart>('/pair/start', { method: 'POST', body: '{}' });
}

export function claimPairing(pairingId: string): Promise<{ token: string }> {
  return request<{ token: string }>(
    '/pair/claim',
    {
      method: 'POST',
      body: JSON.stringify({ pairing_id: pairingId }),
    },
    undefined,
    6000,
  );
}

export function revokeToken(token: string): Promise<{ revoked: boolean }> {
  return request<{ revoked: boolean }>('/pair/revoke', { method: 'POST', body: '{}' }, token, 5000);
}
