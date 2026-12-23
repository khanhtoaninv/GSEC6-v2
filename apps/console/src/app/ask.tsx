// Hộp hỏi trước khi làm việc khó hoàn tác, thay hộp của trình duyệt (Kế hoạch v2 12.7, D3.6). Tiêu đề là việc, một câu nêu hậu quả,
// nút mang tên việc; Esc là không làm và tiêu điểm đầu nằm ở nút an toàn.
import { Button } from '@gsec/ui';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal } from './Modal';

export interface Question {
  title: string;
  text?: string;
  /** Chữ trên nút làm, là tên việc. */
  yes: string;
  no?: string;
  danger?: boolean;
  /** Phải gõ lại đúng mã này mới bấm được nút làm. */
  code?: string;
}
export type Ask = (q: Question) => Promise<boolean>;

const AskContext = createContext<Ask>(() => Promise.resolve(false));
export const useAsk = (): Ask => useContext(AskContext);

function AskBox({ q, onAnswer }: { q: Question; onAnswer: (yes: boolean) => void }) {
  const [typed, setTyped] = useState('');
  return (
    <Modal title={q.title} onClose={() => onAnswer(false)}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAnswer(true);
        }}
      >
        {q.text && <p className="pre">{q.text}</p>}
        {q.code && (
          <label className="field">
            <span>Gõ lại {q.code} để xác nhận</span>
            <input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
          </label>
        )}
        <div className="modal__foot">
          <Button surface="desktop" tier="main" data-first onClick={() => onAnswer(false)}>
            {q.no ?? 'Giữ nguyên'}
          </Button>
          <Button surface="desktop" tier="main" variant={q.danger ? 'danger' : 'pri'} type="submit" disabled={q.code !== undefined && typed.trim() !== q.code}>
            {q.yes}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function AskProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ q: Question; n: number } | null>(null);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const ask = useCallback<Ask>((q) => {
    // Hỏi chồng lên câu đang mở: câu cũ coi như không làm.
    answer.current?.(false);
    return new Promise((resolve) => {
      answer.current = resolve;
      setOpen((old) => ({ q, n: (old?.n ?? 0) + 1 }));
    });
  }, []);
  const onAnswer = (yes: boolean) => {
    setOpen(null);
    answer.current?.(yes);
    answer.current = null;
  };
  return (
    <AskContext value={ask}>
      {children}
      {open && <AskBox key={open.n} q={open.q} onAnswer={onAnswer} />}
    </AskContext>
  );
}
