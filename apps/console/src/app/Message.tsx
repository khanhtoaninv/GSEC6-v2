// Dòng báo kết quả thao tác, dùng chung cho các trang console.
export type Msg = { kind: 'ok' | 'err'; text: string };

export function Message({ msg }: { msg: Msg | null }) {
  return msg ? (
    <p className={msg.kind === 'ok' ? 'notice' : 'error'} role="status">
      {msg.text}
    </p>
  ) : null;
}
