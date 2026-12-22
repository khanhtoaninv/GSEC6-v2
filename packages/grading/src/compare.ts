// So câu trả lời gõ hoặc nói với danh sách đáp án chấp nhận (Spec 8.3; Kế hoạch v2 12.2 bước 2.3).
// Bỏ qua hoa thường, dấu câu, khoảng trắng thừa và kiểu nháy; KHÔNG tự sửa chính tả.

export function normalize(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u0060\u00b4]/g, "'")
    // Giờ và số: "7.15" và "7:15" như nhau; dấu nằm giữa hai chữ số không bị bỏ ở bước sau.
    .replace(/(\d)\s*[.:]\s*(?=\d)/g, '$1\u0001')
    .replace(/[.,!?;:"\u201c\u201d\u2026()]/g, ' ')
    .replaceAll('\u0001', ':')
    .replace(/\s+/g, ' ')
    .trim();
}

export function accepted(answer: string, accept: readonly string[]): boolean {
  const a = normalize(answer);
  return a !== '' && accept.some((x) => normalize(x) === a);
}
