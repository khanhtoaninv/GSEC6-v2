/**
 * Mã lớp (Spec 10.4a): 6 ký tự, bỏ các ký tự dễ nhầm khi đọc hoặc chép tay (0 O, 1 I L).
 * App và API dùng chung một cách đọc mã.
 */
export const CLASS_CODE = { length: 6, alphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' } as const;

const CLASS_CODE_RE = /^[A-HJKMNP-Z2-9]{6}$/;

/** Bỏ khoảng trắng, gạch nối và đổi thành chữ hoa; không đúng dạng mã lớp thì null. */
export function parseClassCode(input: string): string | null {
  const s = input.replace(/[\s-]/g, '').toUpperCase();
  return CLASS_CODE_RE.test(s) ? s : null;
}

/** Sinh mã lớp. `random(n)` trả n byte ngẫu nhiên; byte ngoài bội số của bảng chữ bị bỏ để mọi ký tự đều như nhau. */
export function newClassCode(random: (n: number) => Uint8Array): string {
  const { length, alphabet } = CLASS_CODE;
  const top = 256 - (256 % alphabet.length);
  let out = '';
  while (out.length < length) {
    for (const b of random(length)) if (b < top && out.length < length) out += alphabet[b % alphabet.length];
  }
  return out;
}
