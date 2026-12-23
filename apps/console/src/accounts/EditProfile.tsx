// Hộp sửa hồ sơ một tài khoản: họ tên, SĐT phụ huynh, hai ô đồng ý. SĐT cũ không hiện ra, chỉ có 3 số cuối.
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { Modal } from '../app/Modal';
import type { Account, Profile } from '../app/apiClient';
import { ProfileFields, phoneOk, type Extra } from './ProfileFields';

/** `onSave` trả câu báo lỗi, hoặc null khi đã lưu (trang cha tự đóng hộp). */
export function EditProfile({ account, onSave, onClose }: { account: Account; onSave: (p: Profile) => Promise<string | null>; onClose: () => void }) {
  const student = account.role === 'student';
  const [fullName, setFullName] = useState(account.fullName ?? '');
  const [extra, setExtra] = useState<Extra>({ phone: '', zalo: account.zaloConsentAt !== null, recording: account.recordingConsentAt !== null });
  const [clear, setClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phone = extra.phone.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const parentPhone = clear ? { parentPhone: null } : phone ? { parentPhone: phone } : {};
    const failed = await onSave({ fullName: fullName.trim(), ...(student ? parentPhone : {}), zaloConsent: student && extra.zalo, recordingConsent: student && extra.recording });
    if (failed === null) return;
    setError(failed);
    setBusy(false);
  };

  return (
    <Modal title={`Hồ sơ "${account.username}"`} onClose={onClose}>
      <form className="form" aria-label={`Hồ sơ ${account.username}`} onSubmit={(e) => void submit(e)}>
        <label className="field">
          <span>Họ tên</span>
          <input data-first value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
          {!student && <small>Học sinh thấy tên này ở thẻ lớp học.</small>}
        </label>
        {student && <ProfileFields value={extra} onChange={setExtra} saved={account.phoneEnd} />}
        {student && account.recordingConsentAt !== null && !extra.recording && <p className="warn small">Các bản ghi âm đã lưu sẽ bị xóa hẳn trong khoảng một giờ.</p>}
        {student && account.zaloConsentAt !== null && !extra.zalo && <p className="warn small">Tin Zalo đang chờ gửi sẽ bị hủy.</p>}
        {student && account.phoneEnd && (
          <label className="check">
            <input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} />
            Xóa số đang lưu
          </label>
        )}
        {error && (
          <p className="error small" role="alert">
            {error}
          </p>
        )}
        <div className="modal__foot">
          <Button surface="desktop" tier="main" onClick={onClose}>
            Đóng
          </Button>
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || !fullName.trim() || (student && !clear && phone !== '' && !phoneOk(phone))}>
            Lưu hồ sơ
          </Button>
        </div>
      </form>
    </Modal>
  );
}
