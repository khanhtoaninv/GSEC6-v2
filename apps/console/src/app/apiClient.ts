// Nơi duy nhất của console gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint).
import type { Me } from '@gsec/content';

export class ApiError extends Error {
  override name = 'ApiError';
  constructor(
    readonly status: number,
    readonly code: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(`${status} ${code}`);
  }
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, 'offline');
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new ApiError(res.status, typeof data.error === 'string' ? data.error : 'http', data);
  return data as T;
}

export type Role = 'student' | 'teacher' | 'admin';

export interface Account {
  id: string;
  role: Role;
  username: string;
  email: string | null;
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  totpEnabled: boolean;
  fullName: string | null;
  createdAt: number;
}

export interface AdminTask {
  id: string;
  code: string;
  title: string;
  formId: string;
  status: 'draft' | 'published';
  archived: boolean;
  version: number;
  provisional: boolean;
  issues: { level: string; message: string }[];
}

export const api = {
  me: () => call<Me>('GET', '/api/me'),
  login: (login: string, password: string, totp?: string) =>
    call<Me>('POST', '/api/auth/login', totp ? { login, password, totp } : { login, password }),
  logout: () => call<{ ok: true }>('POST', '/api/auth/logout'),
  changePassword: (current: string, next: string) => call<Me>('POST', '/api/auth/password', { current, next }),
  totpSetup: () => call<{ secret: string; uri: string }>('POST', '/api/admin/totp/setup'),
  totpEnable: (code: string) => call<{ ok: true }>('POST', '/api/admin/totp/enable', { code }),
  accounts: () => call<{ accounts: Account[] }>('GET', '/api/admin/accounts'),
  createAccount: (a: { role: Role; username: string; fullName?: string; email?: string; tempPassword: string }) =>
    call<{ id: string }>('POST', '/api/admin/accounts', a),
  resetPassword: (id: string, tempPassword: string) => call<{ ok: true }>('POST', `/api/admin/accounts/${id}/reset-password`, { tempPassword }),
  setStatus: (id: string, status: 'active' | 'disabled') => call<{ ok: true }>('POST', `/api/admin/accounts/${id}/status`, { status }),
  tasks: () => call<{ tasks: AdminTask[] }>('GET', '/api/admin/tasks'),
  publish: (id: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/publish`),
  unpublish: (id: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/unpublish`),
};

export type Api = typeof api;
