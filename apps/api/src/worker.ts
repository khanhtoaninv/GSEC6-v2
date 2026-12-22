// Điểm vào Worker: app API, Durable Object Limiter, và cửa gọi nội bộ `Jobs` cho `apps/jobs` (ADR 0006).
import { WorkerEntrypoint } from 'cloudflare:workers';
import { createApp } from './app';
import { runHourly } from './domain/jobs';
import type { Bindings } from './env';

export { Limiter } from './security/limiter';

/** Chỉ gọi được qua service binding của Worker khác cùng tài khoản, không có đường vào từ Internet. */
export class Jobs extends WorkerEntrypoint<Bindings> {
  hourly() {
    return runHourly(this.env);
  }
}

export default createApp();
