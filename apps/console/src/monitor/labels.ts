// Tên tiếng Việt ở màn Giám sát.
import { formDef, FORM_IDS } from '@gsec/content';
import type { MonitorApi } from '@gsec/content/private';
import { UI } from '../app/ui';
import { SERVICE_NAMES, SOURCE_NAMES } from '../settings/names';

export const ZALO_STATUS: Record<MonitorApi.ZaloStatus, string> = { queued: 'Đang chờ', sent: 'Đã gửi', failed: 'Gửi lỗi', cancelled: 'Đã hủy' };

/** Loại lỗi của dịch vụ, và lý do hủy tin. */
const ERRORS: Record<string, string> = {
  ok: 'Thành công',
  down: 'Không kết nối được',
  timeout: 'Quá giờ',
  invalid: 'Trả lời sai dạng',
  refused: 'Dịch vụ từ chối',
  consent: 'Phụ huynh không còn đồng ý, thiếu số, hoặc tài khoản bị khóa',
  content: 'Lesson không còn bài',
};
export const failureText = (kind: string) => ERRORS[kind] ?? kind;

export const AUDIT_GROUPS = {
  account: 'Tài khoản',
  auth: 'Đăng nhập',
  class: 'Lớp học',
  task: 'Bài',
  form: 'Task Form',
  settings: 'Cấu hình',
  recording: 'Ghi âm',
  problem: 'Báo lỗi',
  unit: 'Unit',
  lesson: 'Lesson',
} as const;

const ACTIONS: Record<string, string> = {
  'account.create': 'Tạo tài khoản',
  'account.profile': 'Sửa hồ sơ',
  'account.resetPassword': 'Đặt lại mật khẩu',
  'account.enable': 'Mở khóa tài khoản',
  'account.disable': 'Khóa tài khoản',
  'auth.loginFailed': 'Đăng nhập sai',
  'auth.passwordChanged': 'Đổi mật khẩu',
  'auth.totpEnabled': 'Bật xác thực hai bước',
  'class.create': 'Tạo lớp',
  'class.grade': 'Đổi khối của lớp',
  'class.invite': 'Mời vào lớp',
  'class.inviteCancel': 'Hủy lời mời',
  'class.inviteDecline': 'Từ chối lời mời',
  'class.join': 'Vào lớp',
  'class.leave': 'Rời lớp',
  'class.remove': 'Bỏ khỏi lớp',
  'class.codeFailed': 'Nhập sai mã lớp',
  'task.create': 'Tạo bài',
  'task.save': 'Lưu nháp bài',
  'task.publish': 'Xuất bản bài',
  'task.unpublish': 'Gỡ xuất bản bài',
  'task.reviewed': 'Đã rà lại bài',
  'task.changeCode': 'Đổi Task ID',
  'task.archive': 'Ẩn bài',
  'task.restore': 'Khôi phục bài',
  'task.delete': 'Xóa hẳn bài',
  'task.audio': 'Tải audio lên',
  'form.save': 'Lưu nháp Task Form',
  'form.publish': 'Xuất bản Task Form',
  'settings.update': 'Đổi cấu hình',
  'recording.listen': 'Nghe ghi âm',
  'recording.purge': 'Xóa ghi âm quá hạn',
  'problem.done': 'Đánh dấu báo lỗi đã xử lý',
  'problem.reopen': 'Mở lại báo lỗi',
  'unit.update': 'Sửa tên Unit',
  'lesson.update': 'Sửa tên Lesson',
};
export const actionText = (action: string) => ACTIONS[action] ?? action;

const formName = (id: string) => {
  const known = FORM_IDS.find((x) => x === id);
  return known ? formDef(known).name : id;
};
const yes = (text: string) => (v: unknown) => (v === true ? text : '');
const agreed = (what: string) => (v: unknown) => (typeof v === 'boolean' ? `${what}: ${v ? 'đồng ý' : 'không đồng ý'}` : '');
const after = (name: string) => (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? `${name} ${v}` : '');

/** Cách viết từng mục chi tiết. Mục không có ở đây (mã nội bộ của lớp, lời mời, lượt làm, tên tệp) thì không hiện. */
const DETAILS: Record<string, (v: unknown) => string> = {
  code: after('bài'),
  title: (v) => (typeof v === 'string' && v ? `"${v}"` : ''),
  version: after('bản'),
  form: (v) => (typeof v === 'string' ? formName(v) : ''),
  role: (v) => UI.role[v as keyof typeof UI.role] ?? '',
  grade: after('Khối'),
  unit: after('Unit'),
  from: after('từ'),
  to: after('sang'),
  via: (v) => (v === 'code' ? 'bằng mã lớp' : v === 'invite' ? 'qua lời mời' : ''),
  // Hồ sơ tài khoản ghi đúng, sai (mục nào đã đổi); Unit ghi tên mới.
  name: (v) => (v === true ? 'đổi họ tên' : typeof v === 'string' && v ? `"${v}"` : ''),
  phone: yes('đổi số điện thoại'),
  // Ghi cả khi không đồng ý: dòng này là chỗ tra lại lúc phụ huynh rút đồng ý.
  zaloConsent: agreed('nhận tin Zalo'),
  recordingConsent: agreed('lưu ghi âm'),
  count: (v) => (typeof v === 'number' ? `${v} bản` : ''),
  bytes: (v) => (typeof v === 'number' ? `${(v / 1024 / 1024).toFixed(1)} MB` : ''),
  changed: (v) => (Array.isArray(v) ? `${v.length} câu` : ''),
  aiPerTask: after('lượt AI một mã:'),
  aiPerDay: after('lượt AI mỗi ngày:'),
  audioSecondsPerDay: after('giây ghi âm mỗi ngày:'),
  ...Object.fromEntries(Object.entries(SERVICE_NAMES).map(([k, name]) => [k, (v: unknown) => (typeof v === 'string' ? `${name}: ${SOURCE_NAMES[v] ?? v}` : '')])),
};

/** Chi tiết của một dòng nhật ký bằng tiếng Việt, gọn trong một dòng. */
export function detailText(detail: Record<string, unknown> | null): string {
  return Object.entries(detail ?? {})
    .map(([k, v]) => DETAILS[k]?.(v) ?? '')
    .filter(Boolean)
    .join(' · ');
}
