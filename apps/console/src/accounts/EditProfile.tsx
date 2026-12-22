// Sửa hồ sơ một tài khoản: họ tên, SĐT phụ huynh, hai ô đồng ý. SĐT cũ không hiện ra, chỉ có 3 số cuối.
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import type { Account, Profile } from '../app/apiClient';
import { ProfileFields, phoneOk, type Extra } from './ProfileFields';

export function EditProfile({ account, onSave, onClose }: { account: Account; onSave: (p: Profile) => Promise<void>; onClose: () => void }) {
  const student = account.role === 'student';
  const [fullName, setFullName] = useState(account.fullName ?? '');
  const [extra, setExtra] = useState<Extra>({ phone: '', zalo: account.zaloConsentAt !== null, recording: account.recordingConsentAt !== null });
  const [clear, setClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const phone = extra.phone.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const parentPhone = clear ? { parentPhone: null } : phone ? { parentPhone: phone } : {};
    await onSave({ fullName: fullName.trim(), ...(student ? parentPhone : {}), zaloConsent: student && extra.zalo, recordingConsent: student && extra.recording });
    setBusy(false);
  };

  return (
    <form className="panel" aria-label={`Hồ sơ ${account.username}`} onSubmit={(e) => void submit(e)}>
      <h3>Hồ sơ "{account.username}"</h3>
      <div className="row-form">
        <label className="field">
          <span>Họ tên</span>
          <input value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
        </label>
        {student && <ProfileFields value={extra} onChange={setExtra} phoneHint={account.phoneEnd ? `Đang lưu: …${account.phoneEnd}` : 'Chưa có'} />}
        {student && account.phoneEnd && (
          <label className="check">
            <input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} />
            Xóa số đang lưu
          </label>
        )}
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || !fullName.trim() || (student && !clear && phone !== '' && !phoneOk(phone))}>
          Lưu hồ sơ
        </Button>
        <Button surface="desktop" tier="main" onClick={onClose}>
          Đóng
        </Button>
      </div>
      {student && (
        <p className="muted small">
          Bỏ đánh dấu lưu ghi âm thì giáo viên không nghe được nữa và các bản đã lưu bị xóa hẳn trong khoảng một giờ. Bỏ đánh dấu nhận tin Zalo thì tin đang chờ bị hủy.
        </p>
      )}
      {!student && <p className="muted small">Học sinh thấy tên này ở thẻ lớp học.</p>}
    </form>
  );
}
