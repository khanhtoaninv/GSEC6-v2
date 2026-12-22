// Audio bài nghe trên R2 (Spec 11.2, F5 của GĐ4). Dòng `audio_asset` gắn phiên bản bài; nhiều phiên bản dùng chung một tệp,
// tệp chỉ bị xóa khi không còn dòng nào trỏ tới. Nội dung bài chỉ giữ tên tệp (`body.audio.file`), không giữ khóa R2.
import { and, desc, eq, inArray, isNotNull } from 'drizzle-orm';
import * as schema from '../db/schema';
import { AUDIO_TYPES, audioKind } from '../security/audioFile';
import { auditInsert } from './audit';
import type { Db } from './db';
import type { StoredContent } from './links';

const FILE = /^[0-9a-f-]{36}\.(mp3|m4a|wav)$/;
export const keyOf = (file: string) => `audio/${file}`;

export interface AudioPart {
  file?: string | undefined;
  segments: unknown[];
}
export const audioOf = (content: StoredContent | undefined) => (content?.body as { audio?: AudioPart } | undefined)?.audio;

/** Dòng audio của một phiên bản; nội dung không dùng tệp thì không có dòng. */
export function assetRow(versionId: string, content: StoredContent, now: number): (typeof schema.audioAsset.$inferInsert)[] {
  const audio = audioOf(content);
  return audio?.file ? [{ id: crypto.randomUUID(), taskVersionId: versionId, r2Key: keyOf(audio.file), segments: audio.segments, createdAt: now }] : [];
}

/** Mọi khóa R2 mà các phiên bản của bài đang dùng. */
export async function filesOf(db: Db, taskId: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({ key: schema.audioAsset.r2Key })
    .from(schema.audioAsset)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.audioAsset.taskVersionId))
    .where(eq(schema.taskVersion.taskId, taskId));
  return rows.map((r) => r.key);
}

/** Xóa các tệp không còn dòng nào trỏ tới. */
export async function dropUnused(db: Db, media: R2Bucket, keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const used = await db.selectDistinct({ key: schema.audioAsset.r2Key }).from(schema.audioAsset).where(inArray(schema.audioAsset.r2Key, keys));
  const gone = keys.filter((k) => !used.some((u) => u.key === k));
  if (gone.length) await media.delete(gone);
}

/**
 * Nhận một tệp cho bài: dòng gắn vào bản nháp (chưa có thì tạo bản nháp giống hệt bản đang chạy), nội dung chỉ đổi khi
 * người soạn lưu. Ghi dòng trước, tệp sau, để lần lưu nháp kế tiếp dọn được tệp không dùng.
 * Trả tên tệp; bài không có thì null, sai loại tệp thì `bad_file`.
 */
export async function addAudio(db: Db, media: R2Bucket, taskId: string, bytes: Uint8Array, actorId: string, now = Date.now()): Promise<{ file: string } | 'bad_file' | null> {
  const last = await db.query.taskVersion.findFirst({ where: eq(schema.taskVersion.taskId, taskId), orderBy: desc(schema.taskVersion.version) });
  if (!last) return null;
  const kind = audioKind(bytes);
  if (!kind) return 'bad_file';
  const file = `${crypto.randomUUID()}.${kind}`;
  const asset = (taskVersionId: string) => db.insert(schema.audioAsset).values({ id: crypto.randomUUID(), taskVersionId, r2Key: keyOf(file), segments: [], createdAt: now });
  const audit = auditInsert(db, { actorId, action: 'task.audio', targetType: 'task', targetId: taskId, detail: { file, bytes: bytes.byteLength } }, now);
  if (last.publishedAt === null) {
    await db.batch([asset(last.id), audit]);
  } else {
    const content = last.content as StoredContent;
    const id = crypto.randomUUID();
    const kept = assetRow(id, content, now);
    await db.batch([
      db.insert(schema.taskVersion).values({ id, taskId, version: last.version + 1, content, provisional: last.provisional, createdAt: now }),
      ...kept.map((r) => db.insert(schema.audioAsset).values(r)),
      asset(id),
      audit,
    ]);
  }
  await media.put(keyOf(file), bytes, { httpMetadata: { contentType: AUDIO_TYPES[kind] } });
  return { file };
}

/** Mở tệp để nghe: người học chỉ mở được tệp của một phiên bản đã xuất bản. */
export async function openAudio(db: Db, media: R2Bucket, file: string, admin: boolean): Promise<{ body: ReadableStream; type: string } | null> {
  const kind = FILE.exec(file)?.[1] as keyof typeof AUDIO_TYPES | undefined;
  if (!kind) return null;
  const rows = await db
    .select({ id: schema.audioAsset.id })
    .from(schema.audioAsset)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.audioAsset.taskVersionId))
    .where(and(eq(schema.audioAsset.r2Key, keyOf(file)), admin ? undefined : isNotNull(schema.taskVersion.publishedAt)))
    .limit(1);
  const obj = rows.length ? await media.get(keyOf(file)) : null;
  return obj && { body: obj.body, type: AUDIO_TYPES[kind] };
}
