// Tên tiếng Việt ở màn Giám sát.
import type { MonitorApi } from '@gsec/content/private';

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

/** Chi tiết của một dòng nhật ký, gọn trong một dòng. */
export function detailText(detail: Record<string, unknown> | null): string {
  return Object.entries(detail ?? {})
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' · ');
}
