// Câu Coach chung (`chat.*`, lớp 1 của Spec 13.1c): mặc định của App, thay bằng câu Admin đã sửa ở Cấu hình khi đăng nhập.
import { fillText, resolveChatTexts } from '@gsec/content';

let texts = resolveChatTexts();

/** Gọi một lần lúc vào App, trước khi vẽ màn chat. */
export function setChatTexts(edited: Record<string, string> | undefined): void {
  texts = resolveChatTexts(edited);
}

export const t = (key: string, vars: Record<string, string | number> = {}): string => fillText(texts[key] ?? key, vars);
