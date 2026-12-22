// Tạo tài khoản trong D1 CỤC BỘ (môi trường dev) — Kế hoạch v2 bước 1.4. Không chạm staging/production.
// Dùng: pnpm account:create <student|teacher|admin> <tên đăng nhập> ["Họ tên"]
// Mật khẩu tạm sinh ngẫu nhiên, in ra một lần; lần đăng nhập đầu phải đổi.
import { randomBytes } from 'node:crypto';
import * as schema from '../apps/api/src/db/schema';
import { checkPasswordPolicy, hashPassword } from '../apps/api/src/security/password';
import { runLocalSql, toInsertSql } from './lib/localD1';

const ROLES = ['student', 'teacher', 'admin'] as const;
type Role = (typeof ROLES)[number];

/** Mật khẩu tạm dễ đọc lại: bỏ các chữ dễ nhầm (0/O, 1/l/I). */
export function tempPassword(length = 14): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  return [...randomBytes(length)].map((b) => alphabet[b % alphabet.length]).join('');
}

export function parseArgs(argv: string[]): { role: Role; username: string; fullName: string | null } | string {
  const [role, username, fullName] = argv;
  if (!ROLES.includes(role as Role)) return 'Vai trò phải là student, teacher hoặc admin.';
  if (!username || !/^[a-zA-Z0-9._-]{3,40}$/.test(username)) return 'Tên đăng nhập 3–40 ký tự: chữ không dấu, số, . _ -';
  return { role: role as Role, username: username.toLowerCase(), fullName: fullName?.trim() || null };
}

export async function accountSql(a: { role: Role; username: string; fullName: string | null }, password: string, now = Date.now()) {
  if (checkPasswordPolicy(password, a.role).length) throw new Error('Mật khẩu tạm không đạt quy tắc.');
  const id = crypto.randomUUID();
  return [
    ...toInsertSql(schema.user, [
      { id, role: a.role, username: a.username, displayName: a.role === 'student' ? null : a.fullName, passwordHash: await hashPassword(password), mustChangePassword: true, createdAt: now, updatedAt: now },
    ]),
    ...(a.role === 'student' ? toInsertSql(schema.studentProfile, [{ userId: id, fullName: a.fullName ?? a.username }]) : []),
    ...toInsertSql(schema.auditLog, [
      { id: crypto.randomUUID(), actorId: null, action: 'account.create', targetType: 'user', targetId: id, detail: { role: a.role, via: 'cli' }, createdAt: now },
    ]),
  ].join('\n');
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (typeof args === 'string') {
    console.error(`${args}\nDùng: pnpm account:create <student|teacher|admin> <tên đăng nhập> ["Họ tên"]`);
    process.exit(1);
  }
  const password = tempPassword(args.role === 'student' ? 10 : 16);
  runLocalSql(await accountSql(args, password), 'account');
  console.warn(`Đã tạo ${args.role} "${args.username}" ở D1 cục bộ. Mật khẩu tạm (đổi ở lần đăng nhập đầu): ${password}`);
}

if (process.argv[1]?.endsWith('account-create.ts')) void main();
