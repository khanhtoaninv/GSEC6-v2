/**
 * Một nguồn token duy nhất (Kế hoạch v2 mục 7.1; Spec 5; Bộ tiêu chuẩn A7).
 * `tokens.css` khai báo đúng các giá trị này thành biến CSS; test giữ hai nơi khớp nhau.
 */
export const COLORS = {
  brand: '#8B0450',
  brandSoft: '#C982A7',
  /** Nền hồng nhạt của ô đang làm (A7: dải sửa). */
  brandTint: '#FBF1F6',
  /** Nền hồng của bong bóng học sinh, avatar và nút mở keypad. */
  brandWash: '#F9E8F0',
  /** Nền khung chat của học sinh: trắng ngả hồng. */
  chatBg: '#FDF7FA',
  text: '#1f2937',
  textMuted: '#646B78',
  hintText: '#4b5563',
  hintBg: '#F4F5F7',
  border: '#D5D9E0',
  /** Viền ô nhập chữ: đậm hơn viền card để đạt 3:1 (WCAG 1.4.11). */
  fieldBorder: '#858B96',
  divider: '#E2E5EA',
  surface: '#FFFFFF',
  chipSelected: '#EEF0F3',
  lockedBg: '#FAFAFA',
  lockedText: '#c4c9d2',
  /** Chữ Script chưa đọc tới: vẫn phải đọc được (WCAG 1.4.3). */
  wordUnread: '#6b7280',
  okText: '#15803d',
  okBorder: '#cfe9d7',
  okBg: '#f0fbf4',
  warnText: '#b45309',
  warnBorder: '#f3d9b8',
  warnBg: '#fff7ed',
  errText: '#b91c1c',
  errBorder: '#f6d0d0',
  errBg: '#fef2f2',
  /** Câu mẫu của người soạn khi học sinh Move on (bong bóng vàng). */
  exampleText: '#713f12',
  exampleBorder: '#fde68a',
  exampleBg: '#fefce8',
  link: '#1d4ed8',
  focus: '#8B0450',
  shadow: '#0000001a',
  /** Da và tóc của hai hình avatar. */
  avatarSkin: '#F7D5BF',
  avatarHair: '#3A2B40',
} as const;

/** Cỡ nút theo bậc (Spec 5.2). Điện thoại: 44/32/64; máy tính: 36/28. */
export const BUTTON_HEIGHTS = {
  phone: { main: 44, secondary: 32, record: 64 },
  desktop: { main: 36, sm: 28 },
} as const;

export const LAYOUT = {
  /** Khung app học sinh tối đa (Spec 5.1). */
  frameMax: 480,
  cardRadius: 18,
  /** Mép dưới card cách ô nhập (Bộ tiêu chuẩn). */
  cardGap: 26,
  chipChat: 34,
  chipLesson: 30,
  disabledOpacity: 0.45,
} as const;

/** Thời gian chung (Spec 5.3): nhắc "chưa điền đủ" trên nút Submit. */
export const TIMING = { nudgeMs: 2600 } as const;

export type Surface = keyof typeof BUTTON_HEIGHTS;
export type Tier<S extends Surface> = keyof (typeof BUTTON_HEIGHTS)[S];

export function buttonHeight<S extends Surface>(surface: S, tier: Tier<S>): number {
  return (BUTTON_HEIGHTS[surface] as Record<string, number>)[tier as string] as number;
}

/** Tên biến CSS của một màu: brandSoft → --g-brand-soft. */
export function cssVar(name: keyof typeof COLORS): string {
  return `--g-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}
