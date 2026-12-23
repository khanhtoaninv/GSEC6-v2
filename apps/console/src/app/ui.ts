// Chữ giao diện console (tiếng Việt, gom theo tính năng — Kế hoạch v2 mục 7.3).
import { ApiError } from './apiClient';

export const UI = {
  title: 'GSEC Console',
  loading: 'Đang tải…',
  signOut: 'Đăng xuất',
  nav: { accounts: 'Tài khoản', classes: 'Lớp học', tasks: 'Kho Task', forms: 'Task Form', extras: 'Nội dung phụ', settings: 'Cấu hình', monitor: 'Giám sát' },
  menu: { pages: '{page} · mở menu công cụ', me: 'Người dùng: {name}' },
  role: { admin: 'Admin', teacher: 'Giáo viên', student: 'Học sinh' },
  /** Câu giải thích đầu trang hoặc đầu phần: mỗi nơi một câu, tối đa 90 ký tự (Kế hoạch v2 12.7, D2.5; có ca kiểm độ dài). */
  lead: {
    forms: 'Chữ và tham số của từng dạng bài. Chưa sửa thì học sinh thấy chữ mặc định.',
    formTexts: 'Giữ nguyên các chỗ trong ngoặc nhọn như {n}: App điền giá trị vào đó.',
    formStructure: 'Chỉ để xem: cấu trúc gắn với cách chấm nên muốn đổi phải sửa mã.',
    extras: 'Chỉ để xem và tìm. Muốn sửa thì bấm Soạn để mở bài đó.',
    services: 'Áp dụng cho toàn App, có hiệu lực ngay khi lưu.',
    chat: 'Giữ nguyên các chỗ trong ngoặc nhọn. Học sinh thấy câu mới ở lần mở App kế tiếp.',
    parent: 'Zalo duyệt khung tin; ở đây chỉ sửa chữ điền vào ô, tối đa 100 ký tự mỗi ô.',
    zalo: 'Tin lỗi tự gửi lại tối đa 5 lần. Nguồn Giả lập không gửi tin nào tới phụ huynh.',
    recordings: 'Bản ghi âm tự xóa sau 1 năm. Muốn nghe thì mở học sinh đó trong lớp.',
  },
  login: {
    title: 'Đăng nhập',
    user: 'Tên đăng nhập hoặc email',
    password: 'Mật khẩu',
    totp: 'Mã xác thực 6 số',
    totpHelp: 'Mở ứng dụng xác thực trên điện thoại và nhập mã 6 số của GSEC.',
    submit: 'Đăng nhập',
    wrong: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
    wrongTotp: 'Mã xác thực chưa đúng hoặc đã dùng. Đợi mã mới rồi thử lại.',
    locked: 'Đăng nhập sai nhiều lần. Thử lại sau {min} phút.',
    student: 'Tài khoản học sinh dùng app học sinh.',
  },
  change: {
    title: 'Đổi mật khẩu',
    lead: 'Tài khoản đang dùng mật khẩu tạm. Đặt mật khẩu riêng trước khi tiếp tục.',
    current: 'Mật khẩu tạm',
    next: 'Mật khẩu mới (ít nhất 12 ký tự)',
    again: 'Nhập lại mật khẩu mới',
    submit: 'Lưu mật khẩu',
    short: 'Mật khẩu mới cần ít nhất 12 ký tự và không nằm trong danh sách mật khẩu phổ biến.',
    same: 'Mật khẩu mới phải khác mật khẩu tạm.',
    mismatch: 'Hai lần nhập mật khẩu mới chưa khớp.',
    wrong: 'Mật khẩu tạm chưa đúng.',
    locked: 'Nhập sai mật khẩu tạm nhiều lần. Thử lại sau {min} phút.',
  },
  totp: {
    title: 'Bật xác thực hai bước',
    lead: 'Admin ở môi trường staging và production phải bật xác thực hai bước trước khi dùng công cụ quản trị.',
    step1: '1. Trong ứng dụng xác thực (Google Authenticator, Microsoft Authenticator…), chọn thêm tài khoản bằng khóa thiết lập.',
    secret: 'Khóa thiết lập',
    uri: 'Liên kết otpauth (cho ứng dụng hỗ trợ dán liên kết)',
    step2: '2. Nhập mã 6 số ứng dụng đang hiện.',
    start: 'Lấy khóa thiết lập',
    enable: 'Bật xác thực',
    wrong: 'Mã chưa đúng. Kiểm tra giờ trên điện thoại rồi nhập mã mới.',
  },
  /** Màn thay thế khi Console hỏng lúc đang vẽ. */
  crash: {
    title: 'Console gặp lỗi',
    lead: 'Tải lại trang để làm tiếp. Phần chưa lưu ở trang vừa mở sẽ mất.',
    reload: 'Tải lại trang',
  },
  version: 'Bản {v}',
  error: 'Có lỗi. Thử lại.',
  offline: 'Chưa kết nối được máy chủ.',
};

export function fill(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Câu báo lỗi chung cho thao tác trên console. */
export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 0) return UI.offline;
    if (e.code === 'conflict' && Array.isArray(e.body.issues)) return `Chưa xuất bản được: ${(e.body.issues as string[]).join('; ')}`;
    if (e.code === 'conflict') return 'Bị trùng hoặc không còn phù hợp (tên đăng nhập/email đã có?).';
    if (e.code === 'weak_password') return 'Mật khẩu tạm quá ngắn (học sinh ≥ 8, nhân viên ≥ 12 ký tự) hoặc quá phổ biến.';
    if (e.code === 'invalid' && Array.isArray(e.body.issues) && e.body.issues.length) return `Chưa lưu được: ${(e.body.issues as { message: string }[]).map((i) => i.message).join('; ')}`;
    if (e.code === 'service_down') return 'Dịch vụ AI đang tắt hoặc không trả lời.';
    if (e.code === 'invalid') return 'Dữ liệu chưa hợp lệ.';
    if (e.code === 'not_found') return 'Không còn dữ liệu này. Tải lại trang.';
    if (e.code === 'rate_limited') return `Đã tới giới hạn. Thử lại sau ${Math.max(1, Math.ceil(Number(e.body.retryAfterMs ?? 0) / 60_000))} phút.`;
    if (e.code === 'forbidden') return 'Không có quyền.';
  }
  return UI.error;
}

/** Chép vào bộ nhớ tạm; false khi trình duyệt không cho. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Mật khẩu tạm ngẫu nhiên, bỏ chữ dễ nhầm (0/O, 1/l/I). */
export function tempPassword(length = 14): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}
