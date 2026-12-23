// Kho nội dung phụ (Spec 13.1 mục 4), chỉ xem: gom câu trả lời của Coach, kho chi tiết, cách viết được chấp nhận, mẹo âm của mọi bài.
import { EXTRA_KINDS, type ExtraKind, type ExtraTask } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { LoadError, Loading, NoMatch } from '../app/states';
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
  const { data, error, reload } = useLoad(useCallback(() => api.extras(), [api]));
  const [kind, setKind] = useState<ExtraKind | ''>('');
  const [find, setFind] = useState('');
  const shown = filterExtras(data?.tasks ?? [], kind, find);
  return (
    <section>
      <div className="head toolbar">
        <h2>Kho nội dung phụ{data && ` (${shown.length} bài)`}</h2>
        <SelectBox label="Loại" value={kind} none="Mọi loại" options={Object.entries(EXTRA_KINDS)} onChange={(v) => setKind((v ?? '') as ExtraKind | '')} />
        <label className="field">
          <span>Tìm mã, tên bài hoặc chữ</span>
          <input type="search" placeholder="Tìm mã, tên bài hoặc chữ" value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
      </div>
      <p className="muted small">{UI.lead.extras}</p>
      {error && <LoadError text={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && data.tasks.length === 0 && <p className="muted">Chưa có bài nào có nội dung phụ.</p>}
      {data && data.tasks.length > 0 && shown.length === 0 && (
        <NoMatch
          text="Không có nội dung nào khớp."
          onClear={() => {
            setKind('');
            setFind('');
          }}
        />
      )}
      {shown.map((t) => (
        <div key={t.id} className="line">
          <details className="group" open={find.trim() !== '' || undefined}>
            <summary>
              {t.code} · {t.title}
              <span className="muted"> · {t.extras.reduce((n, e) => n + e.rows.length, 0)} mục</span>
            </summary>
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
          <Button surface="desktop" tier="sm" aria-label={`Soạn ${t.code}`} onClick={() => onOpenTask(t.id)}>
            Soạn
          </Button>
        </div>
      ))}
    </section>
  );
}
