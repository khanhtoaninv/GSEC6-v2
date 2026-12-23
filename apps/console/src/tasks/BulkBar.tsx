// Làm một việc cho nhiều bài đã chọn (Kế hoạch v2 12.7, D3.5): xuất bản hoặc gỡ xuất bản, lần lượt từng bài qua API đang có.
import type { TaskRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState } from 'react';
import type { Api } from '../app/apiClient';
import { useAsk } from '../app/ask';
import { errorText } from '../app/ui';

export const canPublish = (t: TaskRow) => !t.archived && (t.status !== 'published' || t.draft);
export const canUnpublish = (t: TaskRow) => !t.archived && t.status === 'published';

export interface BulkResult {
  text: string;
  /** Bài không làm được và lý do. */
  failed: { code: string; why: string }[];
}

/** Làm lần lượt; một bài lỗi thì ghi lại rồi làm tiếp bài sau. */
export async function runEach(rows: readonly TaskRow[], work: (t: TaskRow) => Promise<unknown>, onStep: (done: number) => void = () => undefined): Promise<BulkResult['failed']> {
  const failed: BulkResult['failed'] = [];
  for (const [i, t] of rows.entries()) {
    try {
      await work(t);
    } catch (e) {
      failed.push({ code: t.code, why: errorText(e) });
    }
    onStep(i + 1);
  }
  return failed;
}

export function BulkBar({ api, chosen, onClear, onDone }: { api: Api; chosen: readonly TaskRow[]; onClear: () => void; onDone: (r: BulkResult) => void }) {
  const ask = useAsk();
  const [progress, setProgress] = useState<string | null>(null);
  const up = chosen.filter(canPublish);
  const down = chosen.filter(canUnpublish);
  const run = async (rows: readonly TaskRow[], name: string, work: (t: TaskRow) => Promise<unknown>) => {
    setProgress(`0/${rows.length}`);
    const failed = await runEach(rows, work, (n) => setProgress(`${n}/${rows.length}`));
    setProgress(null);
    onDone({ text: `Đã ${name} ${rows.length - failed.length}/${rows.length} bài.`, failed });
  };
  const publish = async () => {
    const yes = await ask({ title: `Xuất bản ${up.length} bài?`, text: 'Lượt mở mới của học sinh dùng bản này. Bài còn lỗi kiểm sẽ được báo riêng.', yes: `Xuất bản ${up.length} bài` });
    if (yes) await run(up, 'xuất bản', (t) => api.publish(t.id));
  };
  const unpublish = async () => {
    const yes = await ask({ title: `Gỡ xuất bản ${down.length} bài?`, text: 'Học sinh sẽ không mở được các mã này.', yes: `Gỡ ${down.length} bài`, danger: true });
    if (yes) await run(down, 'gỡ xuất bản', (t) => api.unpublish(t.id));
  };
  const busy = progress !== null;
  return (
    <div className="bulk" role="group" aria-label="Việc với các bài đã chọn">
      <b role="status">{busy ? `Đang làm ${progress}…` : `Đã chọn ${chosen.length} bài`}</b>
      <Button surface="desktop" tier="main" variant="pri" disabled={busy || up.length === 0} onClick={() => void publish()}>
        Xuất bản ({up.length})
      </Button>
      <Button surface="desktop" tier="main" variant="danger" disabled={busy || down.length === 0} onClick={() => void unpublish()}>
        Gỡ xuất bản ({down.length})
      </Button>
      <Button surface="desktop" tier="main" variant="ghost" disabled={busy} onClick={onClear}>
        Bỏ chọn
      </Button>
    </div>
  );
}
