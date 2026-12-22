// Xem và đổi nguồn dịch vụ, hạn mức mỗi học sinh mỗi ngày, trong D1 CỤC BỘ (môi trường dev), khi thử mà không muốn mở màn
// Cấu hình của Admin. Không chạm staging/production.
// Dùng: pnpm services                         xem cấu hình
//       pnpm services stt=off aiPerDay=50     đổi (nguồn: simulated, off)
import { SERVICE_SOURCES, ServiceSources } from '@gsec/adapters';
import * as schema from '../apps/api/src/db/schema';
import { Limits, SETTING_LIMITS, SETTING_SERVICES } from '../apps/api/src/domain/settings';
import { queryLocal, runLocalSql, toInsertSql } from './lib/localD1';

export interface Config {
  services: ServiceSources;
  limits: Limits;
}

export function configOf(rows: { key: string; value: string }[]): Config {
  const get = (key: string): unknown => JSON.parse(rows.find((r) => r.key === key)?.value ?? '{}');
  return { services: ServiceSources.parse(get(SETTING_SERVICES)), limits: Limits.parse(get(SETTING_LIMITS)) };
}

/** Áp các cặp `tên=giá trị`; sai tên hoặc giá trị thì trả câu báo lỗi. */
export function applyChanges(cur: Config, args: string[]): Config | string {
  const services: Record<string, unknown> = { ...cur.services };
  const limits: Record<string, unknown> = { ...cur.limits };
  for (const arg of args) {
    const [name = '', value = ''] = arg.split('=');
    if (name in services) services[name] = value;
    else if (name in limits && /^\d+$/.test(value)) limits[name] = Number(value);
    else return `Không hiểu "${arg}". Dịch vụ: ${Object.keys(services).join(', ')} (${SERVICE_SOURCES.join(' | ')}). Hạn mức: ${Object.keys(limits).join(', ')} (số nguyên).`;
  }
  const s = ServiceSources.safeParse(services);
  if (!s.success) return `Nguồn không hợp lệ; chọn ${SERVICE_SOURCES.join(' hoặc ')}.`;
  return { services: s.data, limits: Limits.parse(limits) };
}

export function configSql(c: Config, now = Date.now()): string {
  const rows = [
    { key: SETTING_SERVICES, value: c.services, updatedAt: now },
    { key: SETTING_LIMITS, value: c.limits, updatedAt: now },
  ];
  return [`DELETE FROM "settings" WHERE "key" IN ('${SETTING_SERVICES}', '${SETTING_LIMITS}');`, ...toInsertSql(schema.settings, rows)].join('\n');
}

function main(): void {
  const args = process.argv.slice(2);
  let cfg = configOf(queryLocal(`SELECT key, value FROM settings WHERE key IN ('${SETTING_SERVICES}', '${SETTING_LIMITS}')`));
  if (args.length) {
    const next = applyChanges(cfg, args);
    if (typeof next === 'string') {
      console.error(next);
      process.exit(1);
    }
    cfg = next;
    runLocalSql(configSql(cfg), 'services');
  }
  console.warn(JSON.stringify(cfg, null, 2));
}

if (process.argv[1]?.endsWith('services.ts')) main();
