import type { HealthData, MeData, PairingStart, StatsData } from './auth/types';

export const API_BASE = 'https://panel.deizzen.net/api';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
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
  return request<{ token: string }>('/pair/claim', {
    method: 'POST',
    body: JSON.stringify({ pairing_id: pairingId }),
  });
}

export function revokeToken(token: string): Promise<{ revoked: boolean }> {
  return request<{ revoked: boolean }>('/pair/revoke', { method: 'POST', body: '{}' }, token);
}
