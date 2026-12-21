// Hiện chữ chỉ cho phép <b>, không dùng innerHTML.
import { Fragment } from 'react';

/**
 * Hiện chữ Task Form/Cấu hình chỉ cho phép `<b>` (Spec 13.1c) mà không dùng innerHTML:
 * mọi thứ khác là chữ thường, nên chữ Admin nhập không thể chèn mã.
 */
export function richSegments(text: string): { bold: boolean; text: string }[] {
  const out: { bold: boolean; text: string }[] = [];
  const re = /<b>(.*?)<\/b>/gs;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ bold: false, text: text.slice(last, m.index) });
    out.push({ bold: true, text: m[1] as string });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ bold: false, text: text.slice(last) });
  return out;
}

export function Rich({ text }: { text: string }) {
  return (
    <>
      {richSegments(text).map((s, i) => (
        <Fragment key={i}>{s.bold ? <b>{s.text}</b> : s.text}</Fragment>
      ))}
    </>
  );
}
