// Nơi duy nhất của console gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint).
import type { AttemptWork, ClassDetail, ClassMistakes, ClassProgress, ClassSummary, Me, Report, StudentWork } from '@gsec/content';
import type { AiRow, AuditRow, DueRecordings, ExtraTask, FormDetail, FormLayer, FormRow, Library, MonitorPage, MonitorSummary, PreviewResponse, PreviewStep, ProblemRow, SettingKey, SettingsView, TaskDetail, TaskDoc, ZaloRow } from '@gsec/content/private';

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

type Method = 'GET' | 'POST' | 'DELETE';

async function send(method: Method, path: string, body?: unknown): Promise<Response> {
  const file = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': file ? 'application/octet-stream' : 'application/json' },
      ...(body === undefined ? {} : { body: file ? body : JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, 'offline');
  }
  if (res.ok) return res;
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  throw new ApiError(res.status, typeof data.error === 'string' ? data.error : 'http', data);
}

const call = async <T>(method: Method, path: string, body?: unknown): Promise<T> => (await send(method, path, body)).json().catch(() => ({})) as Promise<T>;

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
  /** 3 số cuối SĐT phụ huynh; API không trả cả số. */
  phoneEnd: string | null;
  zaloConsentAt: number | null;
  recordingConsentAt: number | null;
  createdAt: number;
}

export interface Profile {
  fullName: string;
  /** null xóa số, bỏ trống giữ số cũ. */
  parentPhone?: string | null;
  zaloConsent: boolean;
  recordingConsent: boolean;
}

/** Chuỗi truy vấn, bỏ ô trống. */
const query = (q: Record<string, string | null | undefined>) => {
  const s = new URLSearchParams(Object.entries(q).filter((x): x is [string, string] => Boolean(x[1]))).toString();
  return s && `?${s}`;
};
const unitQuery = (unit: number | null) => (unit === null ? '' : `?unit=${unit}`);

export const api = {
  me: () => call<Me>('GET', '/api/me'),
  login: (login: string, password: string, totp?: string) =>
    call<Me>('POST', '/api/auth/login', totp ? { login, password, totp } : { login, password }),
  logout: () => call<{ ok: true }>('POST', '/api/auth/logout'),
  changePassword: (current: string, next: string) => call<Me>('POST', '/api/auth/password', { current, next }),
  totpSetup: () => call<{ secret: string; uri: string }>('POST', '/api/admin/totp/setup'),
  totpEnable: (code: string) => call<{ ok: true }>('POST', '/api/admin/totp/enable', { code }),
  accounts: () => call<{ accounts: Account[] }>('GET', '/api/admin/accounts'),
  createAccount: (a: { role: Role; username: string; email?: string; tempPassword: string } & Partial<Profile>) =>
    call<{ id: string }>('POST', '/api/admin/accounts', a),
  updateProfile: (id: string, p: Profile) => call<{ ok: true }>('POST', `/api/admin/accounts/${id}/profile`, p),
  resetPassword: (id: string, tempPassword: string) => call<{ ok: true }>('POST', `/api/admin/accounts/${id}/reset-password`, { tempPassword }),
  setStatus: (id: string, status: 'active' | 'disabled') => call<{ ok: true }>('POST', `/api/admin/accounts/${id}/status`, { status }),
  classes: () => call<{ classes: ClassSummary[] }>('GET', '/api/classes'),
  createClass: (c: { name: string; grade: number; teacherId?: string }) => call<{ id: string }>('POST', '/api/classes', c),
  classDetail: (id: string) => call<ClassDetail>('GET', `/api/classes/${id}`),
  setGrade: (id: string, grade: number) => call<{ ok: true }>('POST', `/api/classes/${id}/grade`, { grade }),
  invite: (id: string, username: string) => call<{ ok: true }>('POST', `/api/classes/${id}/invites`, { username }),
  cancelInvite: (id: string, inviteId: string) => call<{ ok: true }>('POST', `/api/classes/${id}/invites/${inviteId}/cancel`),
  removeStudent: (id: string, studentId: string) => call<{ ok: true }>('POST', `/api/classes/${id}/students/${studentId}/remove`),
  progress: (id: string, unit: number | null) => call<ClassProgress>('GET', `/api/classes/${id}/progress${unitQuery(unit)}`),
  mistakes: (id: string, unit: number | null) => call<ClassMistakes>('GET', `/api/classes/${id}/mistakes${unitQuery(unit)}`),
  studentWork: (id: string, studentId: string, unit: number | null) => call<StudentWork>('GET', `/api/classes/${id}/students/${studentId}${unitQuery(unit)}`),
  attemptWork: (id: string, studentId: string, attemptId: string) => call<AttemptWork>('GET', `/api/classes/${id}/students/${studentId}/attempts/${attemptId}`),
  /** Tải một bản ghi âm; máy chủ ghi nhật ký người nghe. `n` là số câu, đếm từ 1. */
  recording: async (id: string, studentId: string, attemptId: string, n: number) => (await send('GET', `/api/classes/${id}/students/${studentId}/attempts/${attemptId}/recordings/${n}`)).blob(),
  report: (id: string, studentId: string, code: string) => call<Report>('GET', `/api/classes/${id}/students/${studentId}/reports/${code}`),
  tasks: () => call<Library>('GET', '/api/admin/tasks'),
  task: (id: string) => call<TaskDetail>('GET', `/api/admin/tasks/${id}`),
  createTask: (doc: TaskDoc) => call<{ id: string }>('POST', '/api/admin/tasks', { doc }),
  /** `base` là `updatedAt` của bản đang mở; bài đã đổi ở nơi khác thì lỗi 409. */
  saveDraft: (id: string, base: number, doc: TaskDoc) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/draft`, { base, doc }),
  publishWith: (id: string, partnerId: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/publish-with/${partnerId}`),
  reviewed: (id: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/reviewed`),
  setArchived: (id: string, archived: boolean) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/${archived ? 'archive' : 'restore'}`),
  removeTask: (id: string) => call<{ ok: true }>('DELETE', `/api/admin/tasks/${id}`),
  changeCode: (id: string, code: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/code`, { code }),
  setUnit: (u: { grade: number; unit: number; name: string; aiNotes: string }) => call<{ ok: true }>('POST', '/api/admin/units', u),
  setLesson: (l: { grade: number; unit: number; lesson: number; title: string }) => call<{ ok: true }>('POST', '/api/admin/lessons', l),
  uploadAudio: (id: string, file: Blob) => call<{ file: string }>('POST', `/api/admin/tasks/${id}/audio`, file),
  audio: async (file: string) => (await send('GET', `/api/audio/${encodeURIComponent(file)}`)).blob(),
  /** `layer`: chữ và tham số Task Form đang soạn. */
  preview: (doc: TaskDoc, state: unknown, step: PreviewStep, layer?: FormLayer) => call<PreviewResponse>('POST', '/api/admin/preview', { doc, state, step, layer }),
  tryPhrases: (text: string, groups: string[][]) => call<{ hits: (string | null)[] }>('POST', '/api/admin/try-phrases', { text, groups }),
  suggestCorrections: (items: { prompt: string; expect: { label: string; phrases: string[] }[] }[]) => call<{ corrections: { en: string; vi: string }[] }>('POST', '/api/admin/corrections', { items }),
  publish: (id: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/publish`),
  unpublish: (id: string) => call<{ ok: true }>('POST', `/api/admin/tasks/${id}/unpublish`),
  forms: () => call<{ forms: FormRow[] }>('GET', '/api/admin/forms'),
  form: (id: string) => call<FormDetail>('GET', `/api/admin/forms/${id}`),
  /** `version`, `rev` của bản đang mở; đã đổi ở nơi khác thì lỗi 409. */
  saveForm: (id: string, base: { version: number; rev: number }, layer: FormLayer) => call<{ ok: true }>('POST', `/api/admin/forms/${id}/draft`, { version: base.version, rev: base.rev, texts: layer.texts, params: layer.params }),
  publishForm: (id: string, base: { version: number; rev: number }) => call<{ ok: true }>('POST', `/api/admin/forms/${id}/publish`, { version: base.version, rev: base.rev }),
  extras: () => call<{ tasks: ExtraTask[] }>('GET', '/api/admin/extras'),
  settings: () => call<SettingsView>('GET', '/api/admin/settings'),
  saveSetting: (key: SettingKey, base: number | null, value: Record<string, unknown>) => call<{ ok: true }>('POST', '/api/admin/settings', { key, base, value }),
  monitor: () => call<MonitorSummary>('GET', '/api/admin/monitor/summary'),
  problems: (all: boolean, before: string | null) => call<MonitorPage<ProblemRow>>('GET', `/api/admin/monitor/problems${query({ all: all ? '1' : null, before })}`),
  setProblemDone: (id: string, done: boolean) => call<{ ok: true }>('POST', `/api/admin/monitor/problems/${id}`, { done }),
  zaloLog: (status: string, before: string | null) => call<MonitorPage<ZaloRow>>('GET', `/api/admin/monitor/zalo${query({ status, before })}`),
  aiLog: (all: boolean, before: string | null) => call<MonitorPage<AiRow>>('GET', `/api/admin/monitor/ai${query({ all: all ? '1' : null, before })}`),
  dueRecordings: () => call<DueRecordings>('GET', '/api/admin/monitor/recordings'),
  auditLog: (group: string, before: string | null) => call<MonitorPage<AuditRow>>('GET', `/api/admin/monitor/audit${query({ group, before })}`),
};

export type Api = typeof api;
