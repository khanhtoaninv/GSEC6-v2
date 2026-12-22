// Cấu hình trong bảng `settings` (lớp 1 của Spec 13.1c): nguồn dịch vụ, hạn mức, câu Coach chung, chữ trong tin Zalo.
// Màn Cấu hình của Admin và lệnh `pnpm services` dùng chung.
import { SERVICE_SOURCES, ServiceSources } from '@gsec/adapters';
import { CHAT_TEXTS } from '@gsec/content';
import { PARENT_TEXTS, PARENT_TEXT_MAX, changedTexts, checkTexts, type Issue, type SettingKey, type SettingsView } from '@gsec/content/private';
import { eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import * as schema from '../db/schema';
import { auditInsert } from './audit';
import { failsGuard, isDuplicate, type Db } from './db';

/** Hạn mức mỗi học sinh mỗi ngày (Q7 của GĐ3). */
export const Limits = z
  .object({
    aiPerTask: z.number().int().min(0).max(1000).default(30),
    aiPerDay: z.number().int().min(0).max(10_000).default(100),
    audioSecondsPerDay: z.number().int().min(0).max(86_400).default(900),
  })
  .strict();
export type Limits = z.infer<typeof Limits>;

export const SETTING_SERVICES = 'services';
export const SETTING_LIMITS = 'limits';
const SETTING_CHAT = 'chat';
const SETTING_PARENT = 'parent';

export interface ServiceConfig {
  sources: ServiceSources;
  limits: Limits;
}

/** Cấu hình hiện tại; giá trị hỏng thì ném lỗi thay vì lặng lẽ dùng mặc định. */
export async function serviceConfig(db: Db): Promise<ServiceConfig> {
  const rows = await db
    .select()
    .from(schema.settings)
    .where(inArray(schema.settings.key, [SETTING_SERVICES, SETTING_LIMITS]));
  const value = (key: string) => rows.find((r) => r.key === key)?.value ?? {};
  return { sources: ServiceSources.parse(value(SETTING_SERVICES)), limits: Limits.parse(value(SETTING_LIMITS)) };
}

const Texts = z.record(z.string(), z.string());

/** Chữ đã sửa của một mục. Hỏng thì dùng chữ mặc định: sai một câu chữ không được chặn đăng nhập hay việc gửi tin. */
async function editedTexts(db: Db, key: string): Promise<Record<string, string>> {
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, key) });
  return Texts.safeParse(row?.value ?? {}).data ?? {};
}
export const editedChatTexts = (db: Db) => editedTexts(db, SETTING_CHAT);
export const parentTexts = (db: Db) => editedTexts(db, SETTING_PARENT);

export async function settingsView(db: Db): Promise<SettingsView> {
  const { sources, limits } = await serviceConfig(db);
  const [rows, chat, parent] = await Promise.all([db.select({ key: schema.settings.key, at: schema.settings.updatedAt }).from(schema.settings), editedChatTexts(db), parentTexts(db)]);
  const savedAt = (key: SettingKey) => rows.find((r) => r.key === key)?.at ?? null;
  return {
    services: { value: sources, savedAt: savedAt('services') },
    limits: { value: limits, savedAt: savedAt('limits') },
    chat: { value: chat, savedAt: savedAt('chat') },
    parent: { value: parent, savedAt: savedAt('parent') },
    sources: SERVICE_SOURCES,
  };
}

type Checked = { ok: true; value: Record<string, unknown> } | { ok: false; issues: Issue[] };

function fromSchema(s: z.ZodType<Record<string, unknown>>, raw: unknown): Checked {
  const r = s.safeParse(raw);
  return r.success ? { ok: true, value: r.data } : { ok: false, issues: r.error.issues.map((i) => ({ level: 'error', path: i.path.join('.'), message: `Giá trị của "${i.path.join('.') || 'mục này'}" không hợp lệ.` })) };
}

function fromTexts(base: Parameters<typeof checkTexts>[0], raw: unknown, max?: number): Checked {
  const r = Texts.safeParse(raw);
  if (!r.success) return { ok: false, issues: [{ level: 'error', path: 'texts', message: 'Chữ không hợp lệ.' }] };
  const issues = checkTexts(base, r.data, max);
  return issues.length ? { ok: false, issues } : { ok: true, value: changedTexts(base, r.data) };
}

const CHECK: Record<SettingKey, (raw: unknown) => Checked> = {
  services: (raw) => fromSchema(ServiceSources, raw),
  limits: (raw) => fromSchema(Limits, raw),
  chat: (raw) => fromTexts(CHAT_TEXTS, raw),
  parent: (raw) => fromTexts(PARENT_TEXTS, raw, PARENT_TEXT_MAX),
};

export type SaveSettingResult = { ok: true } | { ok: false; error: 'conflict' } | { ok: false; error: 'invalid'; issues: Issue[] };

/** Lưu một mục. `base` khác thời điểm lưu hiện tại là người khác vừa đổi: không ghi gì. */
export async function saveSetting(db: Db, a: { key: SettingKey; base: number | null; value: unknown }, actorId: string, at = Date.now()): Promise<SaveSettingResult> {
  const checked = CHECK[a.key](a.value);
  if (!checked.ok) return { ok: false, error: 'invalid', issues: checked.issues };
  const { value } = checked;
  const cur = await db.query.settings.findFirst({ where: eq(schema.settings.key, a.key) });
  if ((cur?.updatedAt ?? null) !== a.base) return { ok: false, error: 'conflict' };
  const now = Math.max(at, (a.base ?? 0) + 1);
  const before = (cur?.value ?? {}) as Record<string, unknown>;
  // Nhật ký ghi các mục đã đổi; với chữ thì chỉ ghi khóa cho gọn.
  const changed = [...new Set([...Object.keys(before), ...Object.keys(value)])].filter((k) => before[k] !== value[k]);
  const detail = a.key === 'chat' || a.key === 'parent' ? { changed } : Object.fromEntries(changed.map((k) => [k, value[k]]));
  try {
    await db.batch([
      a.base === null
        ? db.insert(schema.settings).values({ key: a.key, value, updatedAt: now })
        : db
            .update(schema.settings)
            .set({ value, updatedAt: sql<number>`CASE WHEN ${schema.settings.updatedAt} = ${a.base} THEN ${now} ELSE NULL END` })
            .where(eq(schema.settings.key, a.key)),
      auditInsert(db, { actorId, action: 'settings.update', targetType: 'settings', targetId: a.key, detail }, now),
    ]);
  } catch (e) {
    if (failsGuard(e, 'settings.updated_at') || isDuplicate(e, 'settings.key')) return { ok: false, error: 'conflict' };
    throw e;
  }
  return { ok: true };
}
