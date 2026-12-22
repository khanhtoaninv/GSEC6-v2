// Kho nội dung phụ (Spec 13.1 mục 4), chỉ xem: gom câu trả lời của Coach, kho chi tiết, cách viết được chấp nhận, mẹo âm của mọi bài.
import { EXTRA_KINDS, type ExtraKind, type ExtraTask } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { Message } from '../app/Message';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { SelectBox } from '../tasks/editor/fields/basic';

/** Lọc theo loại và chữ; bài không còn dòng nào thì bỏ. */
export function filterExtras(tasks: readonly ExtraTask[], kind: ExtraKind | '', find: string): ExtraTask[] {
  const q = find.trim().toLowerCase();
  return tasks.flatMap((t) => {
    const whole = !q || `${t.code} ${t.title}`.toLowerCase().includes(q);
    const extras = t.extras
      .filter((e) => !kind || e.kind === kind)
      .map((e) => ({ ...e, rows: whole ? e.rows : e.rows.filter((r) => `${r.label} ${r.values.join(' ')}`.toLowerCase().includes(q)) }))
      .filter((e) => e.rows.length > 0);
    return extras.length ? [{ ...t, extras }] : [];
  });
}

export function ExtrasPage({ api, onOpenTask }: { api: Api; onOpenTask: (id: string) => void }) {
  const { data, error } = useLoad(useCallback(() => api.extras(), [api]));
  const [kind, setKind] = useState<ExtraKind | ''>('');
  const [find, setFind] = useState('');
  const shown = filterExtras(data?.tasks ?? [], kind, find);
  return (
    <section>
      <div className="head">
        <h2>Kho nội dung phụ</h2>
      </div>
      <p className="muted small">Chỉ để xem và tìm. Muốn sửa thì bấm Soạn để mở bài đó trong Kho Task.</p>
      <div className="row-form">
        <SelectBox label="Loại" value={kind} none="Mọi loại" options={Object.entries(EXTRA_KINDS)} onChange={(v) => setKind((v ?? '') as ExtraKind | '')} />
        <label className="field">
          <span>Tìm mã, tên bài hoặc chữ</span>
          <input type="search" value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
      </div>
      <Message msg={error ? { kind: 'err', text: error } : null} />
      {!data && !error && <p className="muted">{UI.loading}</p>}
      {data && shown.length === 0 && <p className="muted">Không có nội dung nào khớp.</p>}
      {shown.map((t) => (
        <details key={t.id} className="group" open={find.trim() !== '' || undefined}>
          <summary>
            {t.code} · {t.title}
          </summary>
          <Button surface="desktop" tier="sm" aria-label={`Soạn ${t.code}`} onClick={() => onOpenTask(t.id)}>
            Soạn
          </Button>
          {t.extras.map((e) => (
            <table key={e.kind} className="grid">
              <thead>
                <tr>
                  <th colSpan={2}>{EXTRA_KINDS[e.kind]}</th>
                </tr>
              </thead>
              <tbody>
                {e.rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.label}</td>
                    <td>
                      <ul className="values">
                        {r.values.map((v, k) => (
                          <li key={k}>{v}</li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </details>
      ))}
    </section>
  );
}
