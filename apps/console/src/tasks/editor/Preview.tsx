// Panel xem trước: đúng module và khổ điện thoại của học sinh, chạy thử được từ đầu tới card kết thúc.
import type { FormLayer, TaskDoc } from '@gsec/content/private';
import { TaskView, type TaskCtx } from '@gsec/task-ui';
import { Bubble, Button, browserVoice, simulatedRecorder } from '@gsec/ui';
import { useMemo, useState } from 'react';
import type { Api } from '../../app/apiClient';
import { CheckBox } from './fields/basic';
import { usePreview, type Session } from './usePreview';

const FAST = 10;

function Running({ session, api, fast, onRestart }: { session: Session; api: Api; fast: boolean; onRestart: () => void }) {
  const { open } = session;
  const ctx = useMemo<TaskCtx>(
    () => ({
      texts: open.texts,
      params: open.params,
      source: open.source,
      aiSimulated: open.aiSimulated,
      audioRate: fast ? FAST : 1,
      loadAudio: api.audio,
      recorder: simulatedRecorder(),
      voice: browserVoice(),
      api: session.api,
      onDone: () => undefined,
      onReset: onRestart,
    }),
    [open, session.api, api, fast, onRestart],
  );
  return (
    <>
      <Bubble who="coach" text={open.task.intro.body} vi={open.task.introVi || undefined} />
      <TaskView task={open.task} ctx={ctx} />
    </>
  );
}

export function Preview({ api, doc, ready, layer }: { api: Api; doc: TaskDoc; ready: boolean; layer?: FormLayer | undefined }) {
  const { session, error, restart } = usePreview(api, doc, ready, layer);
  const [fast, setFast] = useState(true);
  /** Màn hẹp: xem trước nằm trên biểu mẫu và mở bằng nút (Kế hoạch v2 12.7, D3.7). Màn rộng luôn mở. */
  const [open, setOpen] = useState(false);
  // Hàm mở lại phải cố định: đổi mỗi lần vẽ thì bộ phát audio trong bài bị dựng lại.
  const [onRestart] = useState(() => () => restart());
  return (
    <aside className={open ? 'preview preview--open' : 'preview'} aria-label="Xem trước">
      <div className="preview__head">
        <h3>Xem trước</h3>
        <CheckBox label="Audio nhanh" checked={fast} onChange={setFast} />
        <Button surface="desktop" tier="sm" disabled={!session} onClick={restart}>
          Làm lại từ đầu
        </Button>
        <span className="preview__toggle">
          <Button surface="desktop" tier="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Đóng xem trước' : 'Mở xem trước'}
          </Button>
        </span>
      </div>
      <p className={ready && error ? 'error small' : 'muted small'} role="status">
        {!ready ? 'Sửa các lỗi màu đỏ để cập nhật bản xem trước.' : (error ?? 'Ghi âm và AI là giả lập, không lưu lượt làm.')}
      </p>
      <div className="preview__phone">{session && <Running key={session.key} session={session} api={api} fast={fast} onRestart={onRestart} />}</div>
    </aside>
  );
}
