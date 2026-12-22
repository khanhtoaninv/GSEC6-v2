// Cấu hình dịch vụ và hạn mức trong bảng `settings` (lớp 1 của Spec 13.1c); lệnh `pnpm services` dùng chung.
import { ServiceSources } from '@gsec/adapters';
import { inArray } from 'drizzle-orm';
import { z } from 'zod';
import * as schema from '../db/schema';
import type { Db } from './db';

/** Hạn mức mỗi học sinh mỗi ngày (Q7 của GĐ3). */
export const Limits = z
  .object({
    aiPerTask: z.number().int().min(0).default(30),
    aiPerDay: z.number().int().min(0).default(100),
    audioSecondsPerDay: z.number().int().min(0).default(900),
  })
  .strict();
export type Limits = z.infer<typeof Limits>;

export const SETTING_SERVICES = 'services';
export const SETTING_LIMITS = 'limits';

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
