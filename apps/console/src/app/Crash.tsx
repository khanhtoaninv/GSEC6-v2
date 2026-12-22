// Màn hiện khi Console gặp lỗi không vẽ tiếp được: báo rõ và cho tải lại, thay vì màn hình trắng.
import { Button } from '@gsec/ui';
import { UI } from './ui';

export function Crash({ onReload = () => location.reload() }: { onReload?: () => void }) {
  return (
    <main className="auth">
      <p className="brand">{UI.title}</p>
      <div role="alert">
        <h1>{UI.crash.title}</h1>
        <p className="muted">{UI.crash.lead}</p>
      </div>
      <div className="form">
        <Button surface="desktop" tier="main" variant="pri" onClick={onReload}>
          {UI.crash.reload}
        </Button>
      </div>
    </main>
  );
}
