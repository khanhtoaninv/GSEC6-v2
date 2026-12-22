// Màn hiện khi App gặp lỗi không vẽ tiếp được: báo rõ và cho tải lại, thay vì màn hình trắng.
import { Avatar, Button } from '@gsec/ui';
import { UI } from './ui';

export function Crash({ onReload = () => location.reload() }: { onReload?: () => void }) {
  return (
    <main className="auth">
      <div className="auth__brand">
        <Avatar who="coach" />
        <span>{UI.appName}</span>
      </div>
      <div role="alert">
        <h1 className="auth__title">{UI.crash.title}</h1>
        <p className="auth__lead">{UI.crash.lead}</p>
        <p className="g-vi auth__vi" lang="vi">
          {UI.crash.leadVi}
        </p>
      </div>
      <div className="auth__form">
        <Button surface="phone" tier="main" variant="pri" onClick={onReload}>
          {UI.crash.reload}
        </Button>
      </div>
    </main>
  );
}
