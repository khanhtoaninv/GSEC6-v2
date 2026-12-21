// Ghi nhật ký thao tác (audit_log).
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '../db/schema';

export interface AuditEntry {
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  detail?: Record<string, unknown>;
}

/** Câu lệnh ghi `audit_log` (Kế hoạch v2 mục 8.1); trả về câu lệnh để ghép vào một batch. */
export function auditInsert(db: DrizzleD1Database<typeof schema>, e: AuditEntry, now: number) {
  return db.insert(schema.auditLog).values({
    id: crypto.randomUUID(),
    actorId: e.actorId,
    action: e.action,
    targetType: e.targetType,
    targetId: e.targetId,
    detail: e.detail ?? null,
    createdAt: now,
  });
}
