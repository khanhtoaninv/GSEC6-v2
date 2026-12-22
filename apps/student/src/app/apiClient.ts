// Nơi duy nhất của app gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint).
import type { Answer, ClassPreview, CurrentAttempt, Finish, FirstResponse, KeepResponse, Me, MyClasses, OpenTask, ReadResponse, RepairResponse, Report, TaskList, TranscribeResponse, UnitResponse } from '@gsec/content';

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

async function send(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Response> {
  const audio = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': audio ? 'audio/wav' : 'application/json' },
      ...(body === undefined ? {} : { body: audio ? body : JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, 'offline');
  }
  if (res.ok) return res;
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  throw new ApiError(res.status, typeof data.error === 'string' ? data.error : 'http', data);
}

const call = async <T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> => (await send(method, path, body)).json().catch(() => ({})) as Promise<T>;

export const api = {
  me: () => call<Me>('GET', '/api/me'),
  login: (login: string, password: string) => call<Me>('POST', '/api/auth/login', { login, password }),
  logout: () => call<{ ok: true }>('POST', '/api/auth/logout'),
  changePassword: (current: string, next: string) => call<Me>('POST', '/api/auth/password', { current, next }),
  tasks: () => call<TaskList>('GET', '/api/tasks'),
  open: (code: string) => call<OpenTask>('GET', `/api/tasks/${encodeURIComponent(code)}`),
  /** Bài làm dở để mở tiếp khi vào lại App; không có thì null. */
  current: async () => (await call<CurrentAttempt>('GET', '/api/attempts/current')).attempt,
  /** `reset`: học sinh bấm Reset, máy chủ xóa bài đã lưu cho mã sau. */
  start: (code: string, reset = false) => call<{ attemptId: string }>('POST', '/api/attempts', { code, reset }),
  first: (id: string, answers: Answer[], unchecked = false) => call<FirstResponse>('POST', `/api/attempts/${id}/first`, { answers, unchecked }),
  repair: (id: string, item: number, answer: Answer) => call<RepairResponse>('POST', `/api/attempts/${id}/repair`, { item, answer }),
  unit: (id: string, item: number, answer: string, mode: 'speak' | 'type') => call<UnitResponse>('POST', `/api/attempts/${id}/unit`, { item, answer, mode }),
  transcribe: (id: string, item: number, wav: Blob) => call<TranscribeResponse>('POST', `/api/attempts/${id}/transcribe?item=${item}`, wav),
  read: (id: string, item: number, wav: Blob) => call<ReadResponse>('POST', `/api/attempts/${id}/read?item=${item}`, wav),
  keep: (id: string, item: number, unchecked: boolean, work?: { answer: string; mode: 'speak' | 'type' }) => call<KeepResponse>('POST', `/api/attempts/${id}/keep`, { item, unchecked, ...work }),
  save: (id: string, choice: string, other?: string) =>
    call<Finish>('POST', `/api/attempts/${id}/save`, other === undefined ? { choice } : { choice, other }),
  /** Tệp audio của bài nghe. */
  audio: async (file: string) => (await send('GET', `/api/audio/${encodeURIComponent(file)}`)).blob(),
  report: (code: string) => call<Report>('GET', `/api/reports/${encodeURIComponent(code)}`),
  classes: () => call<MyClasses>('GET', '/api/my/classes'),
  previewClass: (code: string) => call<ClassPreview>('POST', '/api/my/classes/preview', { code }),
  joinClass: (code: string) => call<{ ok: true }>('POST', '/api/my/classes/join', { code }),
  leaveClass: (id: string) => call<{ ok: true }>('POST', `/api/my/classes/${id}/leave`),
  answerInvite: (id: string, answer: 'accept' | 'decline') => call<{ ok: true }>('POST', `/api/my/invites/${id}/${answer}`),
  /** "Báo lỗi": trả số lần còn gửi được trong ngày. */
  reportProblem: (p: { text: string; code: string | null; version: string }) => call<{ left: number }>('POST', '/api/problems', p),
  abandon: (id: string) => call<{ ok: true }>('POST', `/api/attempts/${id}/abandon`),
};

export type Api = typeof api;
