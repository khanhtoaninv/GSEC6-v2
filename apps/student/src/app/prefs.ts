// Lựa chọn nhỏ nhớ trên máy (ví dụ cách nhập Speak/Type). Không lưu bài làm hay thông tin cá nhân.
// Trình duyệt chặn localStorage (chế độ riêng tư) thì bỏ qua, App vẫn chạy.
const PREFIX = 'gsec.';

export const prefs = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(PREFIX + key, value);
    } catch {
      /* không nhớ được thì thôi */
    }
  },
};
