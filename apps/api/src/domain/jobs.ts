// Việc nền chạy theo giờ (Kế hoạch v2 12.4.3; ADR 0006): xóa ghi âm, gửi tin phụ huynh. `apps/jobs` gọi vào đây.
import { drizzle } from 'drizzle-orm/d1';
import * as schema from '../db/schema';
import type { Bindings } from '../env';
import { requireDataKey } from '../security/fieldCrypto';
import { sendNotifications, type SendCounts } from './notifications';
import { purgeRecordings } from './recordings';

export interface HourlyResult {
  purged: number | null;
  zalo: SendCounts | null;
}

/** Một việc lỗi không chặn việc kia; lỗi được ném lại ở cuối để lượt chạy hiện là hỏng. */
export async function runHourly(env: Pick<Bindings, 'DB' | 'MEDIA' | 'ENVIRONMENT' | 'DATA_KEY'>, now = Date.now()): Promise<HourlyResult> {
  const db = drizzle(env.DB, { schema });
  const errors: unknown[] = [];
  const attempt = async <T>(job: string, run: () => Promise<T>): Promise<T | null> => {
    try {
      return await run();
    } catch (e) {
      errors.push(e);
      // Chỉ tên việc và tên lỗi, không có dữ liệu cá nhân.
      console.error(JSON.stringify({ level: 'error', job, name: e instanceof Error ? e.name : typeof e }));
      return null;
    }
  };
  const purged = await attempt('purgeRecordings', () => purgeRecordings(db, env.MEDIA, now));
  const zalo = await attempt('sendNotifications', async () => sendNotifications(db, requireDataKey(env), now));
  if (errors.length) throw new Error('hourly_failed');
  return { purged, zalo };
}
