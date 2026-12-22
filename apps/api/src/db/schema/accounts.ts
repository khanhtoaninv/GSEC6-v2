import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { bool, id, int, ms } from './common';

/** Tài khoản (Spec 14.2). Mật khẩu băm PBKDF2 (ADR 0003); bí mật TOTP mã hóa `enc:v1:` (ADR 0004). */
export const user = sqliteTable(
  'user',
  {
    id: id(),
    role: text('role', { enum: ['student', 'teacher', 'admin'] }).notNull(),
    username: text('username').notNull(),
    email: text('email'),
    /** Tên hiện cho học sinh của giáo viên và Admin; họ tên học sinh nằm ở `student_profile`. */
    displayName: text('display_name'),
    passwordHash: text('password_hash').notNull(),
    mustChangePassword: bool('must_change_password').notNull().default(true),
    totpSecret: text('totp_secret'),
    /** Bí mật TOTP vừa tạo, chờ Admin nhập mã đầu tiên để bật (mã hóa `enc:v1:`). */
    totpPending: text('totp_pending'),
    /** Bước thời gian của mã TOTP dùng gần nhất: chặn dùng lại cùng một mã. */
    totpLastStep: int('totp_last_step'),
    status: text('status', { enum: ['active', 'disabled'] }).notNull().default('active'),
    createdAt: ms('created_at').notNull(),
    updatedAt: ms('updated_at').notNull(),
  },
  (t) => [uniqueIndex('user_username_uq').on(t.username), uniqueIndex('user_email_uq').on(t.email)],
);

/** Hồ sơ học sinh. SĐT phụ huynh mã hóa `enc:v1:` (ADR 0004). */
export const studentProfile = sqliteTable('student_profile', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  parentPhone: text('parent_phone'),
  zaloConsent: bool('zalo_consent').notNull().default(false),
  zaloConsentAt: ms('zalo_consent_at'),
  recordingConsent: bool('recording_consent').notNull().default(false),
  recordingConsentAt: ms('recording_consent_at'),
});

/** Phiên: chỉ lưu băm SHA-256 của token (Kế hoạch v2 mục 8.1). */
export const session = sqliteTable(
  'session',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    createdAt: ms('created_at').notNull(),
    lastSeenAt: ms('last_seen_at').notNull(),
    expiresAt: ms('expires_at').notNull(),
    /** Phiên đã qua bước TOTP (Admin). */
    mfaOk: bool('mfa_ok').notNull().default(false),
  },
  (t) => [uniqueIndex('session_token_uq').on(t.tokenHash), index('session_user_idx').on(t.userId)],
);

/** Lớp học thuộc một khối 6–9 (Spec 14.2, 10.4a). */
export const klass = sqliteTable(
  'class',
  {
    id: id(),
    teacherId: text('teacher_id')
      .notNull()
      .references(() => user.id),
    name: text('name').notNull(),
    grade: int('grade').notNull(),
    joinCode: text('join_code').notNull(),
    createdAt: ms('created_at').notNull(),
    archivedAt: ms('archived_at'),
  },
  (t) => [uniqueIndex('class_join_code_uq').on(t.joinCode), index('class_teacher_idx').on(t.teacherId)],
);

export const invite = sqliteTable(
  'invite',
  {
    id: id(),
    classId: text('class_id')
      .notNull()
      .references(() => klass.id, { onDelete: 'cascade' }),
    /** Trống khi không có học sinh nào mang tên đăng nhập này; giáo viên vẫn thấy lời mời như thường (T11). */
    studentId: text('student_id').references(() => user.id, { onDelete: 'cascade' }),
    /** Tên đăng nhập giáo viên đã gõ. */
    username: text('username'),
    status: text('status', { enum: ['pending', 'accepted', 'declined', 'cancelled'] }).notNull(),
    createdAt: ms('created_at').notNull(),
    respondedAt: ms('responded_at'),
  },
  (t) => [index('invite_class_idx').on(t.classId), index('invite_student_idx').on(t.studentId)],
);

/** Học sinh trong lớp: tạo khi học sinh chấp nhận; rời lớp thì ghi `left_at`, kết quả vẫn giữ. */
export const enrollment = sqliteTable(
  'enrollment',
  {
    id: id(),
    classId: text('class_id')
      .notNull()
      .references(() => klass.id, { onDelete: 'cascade' }),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    joinedAt: ms('joined_at').notNull(),
    leftAt: ms('left_at'),
  },
  (t) => [uniqueIndex('enrollment_uq').on(t.classId, t.studentId), index('enrollment_student_idx').on(t.studentId, t.joinedAt)],
);
