// Khai báo ô nhập của trình soạn (Spec 13.1b): mỗi Task Form một danh sách ô, console dựng giao diện từ đó.
// Nhờ khai báo, bảng phủ trường (`pnpm coverage:doc`) so được với lược đồ mà không phải chạy giao diện.

interface Base {
  /** Đường dẫn trong đối tượng chứa ô, ví dụ `words.min`. */
  path: string;
  label: string;
  help?: string;
}

/**
 * `optional`: để trống thì bỏ hẳn trường khỏi JSON (mở rồi lưu không sửa giữ JSON y nguyên).
 * Ô chữ bắt buộc để trống thì lưu "…" (Spec 13.1c); `blank` là được phép để trống.
 */
export type Field = Base &
  (
    | { kind: 'text'; long?: boolean; blank?: boolean; optional?: boolean }
    | { kind: 'number'; min: number; max: number; step?: number; optional?: boolean }
    | { kind: 'flag'; optional?: boolean }
    /** `none`: tên của lựa chọn "không ghi trường này". */
    | { kind: 'select'; options: readonly (readonly [value: string, label: string])[]; none?: string }
    /** Chọn một mục trong danh sách khác của thân bài (đáp án lấy từ nhãn cột, ngân hàng). */
    | { kind: 'pick'; from: string }
    /** Cách nhập riêng của bài: Nói, Gõ hoặc cả hai. */
    | { kind: 'modes' }
    /** `min`: lược đồ đòi ít nhất ngần này mục; thiếu thì điền "…" để vẫn lưu nháp được. */
    | { kind: 'chips'; min?: number; optional?: boolean }
    /** Nhiều nhóm cụm từ: khớp một cụm trong nhóm là đạt nhóm đó. */
    | { kind: 'groups' }
    | { kind: 'hint' }
    | { kind: 'correction' }
    /** Bảng từ → chữ, hoặc tên → danh sách chip. */
    | { kind: 'dict'; keyLabel: string; valueLabel: string; value: 'text' | 'chips' }
    | { kind: 'audio' }
    | { kind: 'sim' }
    /** Ô ghép: nhãn, thứ tự đúng, câu, câu đầu cố định và gợi ý theo vị trí của một dãy. */
    | { kind: 'orderRows'; covers: readonly string[] }
    /** Ô ghép: số chỗ trống và đáp án chấp nhận của từng chỗ. */
    | { kind: 'blanks'; covers: readonly string[] }
    | ListField
  );

export interface ListField {
  kind: 'list';
  /** Tên một dòng: "Câu", "Khung"… */
  item: string;
  fields: readonly Field[];
  /** Dòng mới. */
  blank: unknown;
  /** Danh sách song song với bảng này (câu đầy đủ): thêm, xóa, đổi chỗ dòng thì đi theo. */
  mirror?: { path: string; label: string };
  optional?: boolean;
  /** Số dòng ít nhất: tới mức này thì không xóa được nữa. */
  min?: number;
}

/** Phần soạn của một Task Form: các ô của thân bài và khung bài mới (chỗ chưa nhập ghi "…"). */
export interface FormEditor {
  fields: readonly Field[];
  blank: Record<string, unknown>;
}

export const hintField = (path = 'h', label = 'Gợi ý 3 bậc'): Field => ({ kind: 'hint', path, label });
export const generalHint: Field = { kind: 'hint', path: 'h', label: 'Gợi ý chung', help: 'Dùng cho câu nào chưa có gợi ý riêng.' };
export const correctionField: Field = { kind: 'correction', path: 'correction', label: 'Lời sửa' };
export const simField: Field = { kind: 'sim', path: 'sim', label: 'Dữ liệu giả lập' };
export const whyField: Field = { kind: 'text', path: 'why', label: 'Giải thích lỗi', optional: true, help: 'Chỉ hiện ở See details sau khi xong bài.' };
export const audioField: Field = { kind: 'audio', path: 'audio', label: 'Audio và script' };
export const unitField: Field = { kind: 'text', path: 'unit', label: 'Tên đơn vị (tiếng Anh)' };
export const modeFields: readonly Field[] = [
  { kind: 'modes', path: 'modes', label: 'Cách nhập' },
  { kind: 'select', path: 'defaultMode', label: 'Cách nhập mở sẵn', none: 'Theo Task Form', options: [['speak', 'Nói'], ['type', 'Gõ']] },
];
export const displayField: Field = { kind: 'select', path: 'display', label: 'Hình thức', none: 'Theo Task Form', options: [['table', 'Bảng'], ['box', 'Hộp']] };

/** Ô chung của mọi bài, đường dẫn tính từ gốc Task. */
export const COMMON_FIELDS: readonly Field[] = [
  { kind: 'text', path: 'title', label: 'Tên bài' },
  { kind: 'text', path: 'intro.heading', label: 'Lời dẫn · tiêu đề' },
  { kind: 'text', path: 'intro.body', label: 'Lời dẫn · nội dung', long: true },
  { kind: 'text', path: 'introVi', label: 'Lời dẫn tiếng Việt', long: true, blank: true },
  { kind: 'text', path: 'tag', label: 'Nhãn kỹ năng', blank: true },
  { kind: 'flag', path: 'optional', label: 'Không bắt buộc (không tính vào hoàn thành Lesson)', optional: true },
];

/** Phần của trình soạn không dựng từ `Field`: màn riêng cho từng mục. */
export const SECTION_PATHS: Record<string, string> = {
  'link.saveFor': 'Dữ liệu liên kết · lưu cho mã',
  'link.from': 'Dữ liệu liên kết · lấy từ mã',
  'provisional.flag': 'Đánh dấu dữ liệu giả định',
  'provisional.notes': 'Ghi chú giả định',
  'overrides.texts': 'Chữ riêng của bài',
  'overrides.params': 'Tham số riêng của bài',
};

/** Trường không có ô, kèm lý do đã chốt trong Spec. */
export const NO_FIELD: Record<string, string> = {
  code: 'đổi bằng nút Đổi Task ID',
  form: 'chọn lúc tạo bài, không đổi được sau đó',
  'sourceRef.page': 'không hiện (Spec 13.3, chốt 2026-12-18)',
  'sourceRef.task': 'không hiện (Spec 13.3, chốt 2026-12-18)',
  'sourceRef.itemCount': 'không hiện (Spec 13.3, chốt 2026-12-18)',
};
