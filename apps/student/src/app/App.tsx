// Khung App học sinh (GĐ0).
import { resolveChatTexts } from '@gsec/content';
import { Icons, IconButton, Rich } from '@gsec/ui';
import { useHealth, type ApiState } from './useHealth';

/** Dòng trạng thái ở header theo tình trạng API; chữ lấy từ câu Coach chung (lớp 1). */
export function statusText(state: ApiState, texts: Record<string, string>): string {
  if (state.kind === 'down') return texts['chat.offline'] ?? '';
  if (state.kind === 'checking') return '…';
  return texts['chat.ready'] ?? '';
}

/** Khung app học sinh (GĐ0): header, lời chào, ô nhập. Keypad và mở bài làm ở GĐ1. */
export function Shell({ state }: { state: ApiState }) {
  const t = resolveChatTexts();
  return (
    <div className="frame">
      <header className="top">
        <div className="avatar" aria-hidden="true">
          C
        </div>
        <div className="meta">
          <h1>Coach</h1>
          <p role="status">{statusText(state, t)}</p>
        </div>
        <IconButton surface="phone" tier="main" label={t['chat.enterCode'] ?? 'Enter code'} disabled>
          <Icons.Keypad size={20} />
        </IconButton>
      </header>
      <main className="chat">
        <div className="bubble">
          <p>
            <Rich text={t['chat.helloNoName'] ?? ''} />
          </p>
          <p>
            <Rich text={t['chat.intro'] ?? ''} />
          </p>
          <p className="vi">{t['chat.introVi']}</p>
        </div>
      </main>
      <footer className="composer">
        <input className="ask" placeholder={t['chat.placeholder']} aria-label={t['chat.placeholder']} disabled />
      </footer>
    </div>
  );
}

export function App() {
  return <Shell state={useHealth()} />;
}
