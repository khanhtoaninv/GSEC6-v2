// Kiểu binding của Worker và biến theo yêu cầu.
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from './db/schema';

export type AppEnvName = 'dev' | 'staging' | 'production';

/** Binding của Worker (wrangler.toml). Khóa bí mật chỉ đặt bằng `wrangler secret put`. */
export interface Bindings {
  DB: D1Database;
  MEDIA: R2Bucket;
  LIMITER: DurableObjectNamespace;
  ENVIRONMENT: AppEnvName;
  /** Nguồn được phép thêm (ADR 0001: để trống vì app và API cùng hostname). */
  ALLOWED_ORIGINS?: string;
  DATA_KEY?: string;
}

export interface SessionUser {
  id: string;
  role: 'student' | 'teacher' | 'admin';
}

export interface Variables {
  requestId: string;
  db: DrizzleD1Database<typeof schema>;
  user?: SessionUser;
}

export type AppEnv = { Bindings: Bindings; Variables: Variables };
