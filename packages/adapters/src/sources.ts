// Chọn nguồn của từng dịch vụ (Spec 11.1): đọc từ `settings`, đổi ở màn Cấu hình của Admin hoặc bằng `pnpm services` ở máy dev.
import { z } from 'zod';
import { ServiceError } from './errors';
import { simulated } from './simulated';
import type { Adapters, ServiceName } from './types';

/** `off` = tắt hẳn (dừng khẩn cấp, hoặc thử xem App báo lỗi dịch vụ ra sao). Nguồn thật thêm ở 3B. */
export const SERVICE_SOURCES = ['simulated', 'off'] as const;
export const ServiceSource = z.enum(SERVICE_SOURCES);
export type ServiceSource = z.infer<typeof ServiceSource>;

export const ServiceSources = z
  .object({
    ai: ServiceSource.default('simulated'),
    stt: ServiceSource.default('simulated'),
    pronunciation: ServiceSource.default('simulated'),
    zalo: ServiceSource.default('simulated'),
  })
  .strict();
export type ServiceSources = z.infer<typeof ServiceSources>;

/** Adapter theo nguồn đã chọn; nguồn tắt thì ném `ServiceError`, không thay bằng Giả lập. */
export function adapterFor<S extends ServiceName>(service: S, sources: ServiceSources): Adapters[S] {
  if (sources[service] === 'off') throw new ServiceError('down', service);
  return simulated[service];
}
