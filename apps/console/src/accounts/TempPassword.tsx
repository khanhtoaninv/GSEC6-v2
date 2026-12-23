// Hộp mật khẩu tạm: chỉ hiện một lần, chỉ đóng bằng nút trong hộp nên câu báo khác hay phím Esc không làm mất.
import { Button } from '@gsec/ui';
import { useState } from 'react';
import { Modal } from '../app/Modal';
import { copyText } from '../app/ui';

export function TempPassword({ title, password, onClose }: { title: string; password: string; onClose: () => void }) {
  const [note, setNote] = useState('');
  const copy = async () => setNote((await copyText(password)) ? 'Đã chép.' : 'Trình duyệt không cho chép. Bôi đen mật khẩu rồi chép tay.');
  return (
    <Modal title={title}>
      <p>Mật khẩu tạm chỉ hiện một lần. Gửi riêng cho người dùng; họ phải đổi ở lần đăng nhập đầu.</p>
      <input className="secret" aria-label="Mật khẩu tạm" readOnly value={password} onFocus={(e) => e.target.select()} />
      <p className="small muted modal__note" role="status">
        {note}
      </p>
      <div className="modal__foot">
        <Button surface="desktop" tier="main" onClick={onClose}>
          Đã chép, đóng
        </Button>
        <Button surface="desktop" tier="main" variant="pri" data-first onClick={() => void copy()}>
          Chép mật khẩu
        </Button>
      </div>
    </Modal>
  );
}
