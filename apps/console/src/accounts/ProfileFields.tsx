// Ô hồ sơ học sinh dùng chung cho tạo tài khoản và sửa hồ sơ (Spec 13.1 mục 1, 10.5, 15).
import { useId } from 'react';

export interface Extra {
  phone: string;
  zalo: boolean;
  recording: boolean;
}
export const NO_EXTRA: Extra = { phone: '', zalo: false, recording: false };

/** Số di động Việt Nam 10 số, nhận cả +84 và dấu cách; máy chủ kiểm lại. */
export const phoneOk = (s: string) => /^(0|\+?84)\d{9}$/.test(s.replace(/[\s.-]/g, ''));

/** `saved`: 3 số cuối của số đang lưu; có số (đang lưu hoặc vừa nhập) thì mới hỏi đồng ý nhận tin Zalo. */
export function ProfileFields({ value, onChange, saved = null }: { value: Extra; onChange: (v: Extra) => void; saved?: string | null }) {
  const typed = value.phone.trim();
  const warnId = useId();
  const bad = typed !== '' && !phoneOk(typed);
  return (
    <>
      <label className="field">
        <span>Số điện thoại phụ huynh</span>
        <input value={value.phone} type="tel" maxLength={20} autoComplete="off" placeholder={saved ? `Đang lưu: …${saved}` : 'Không bắt buộc'} aria-describedby={bad ? warnId : undefined} aria-invalid={bad} onChange={(e) => onChange({ ...value, phone: e.target.value })} />
      </label>
      {bad && (
        <small id={warnId} className="warn">
          Số di động gồm 10 số, ví dụ 0912 345 678.
        </small>
      )}
      {(typed !== '' || saved !== null) && (
        <label className="check">
          <input type="checkbox" checked={value.zalo} onChange={(e) => onChange({ ...value, zalo: e.target.checked })} />
          Phụ huynh đồng ý nhận tin Zalo
        </label>
      )}
      <label className="check">
        <input type="checkbox" checked={value.recording} onChange={(e) => onChange({ ...value, recording: e.target.checked })} />
        Phụ huynh đồng ý lưu ghi âm
      </label>
    </>
  );
}
