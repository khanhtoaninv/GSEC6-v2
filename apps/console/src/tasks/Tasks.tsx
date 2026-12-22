// Kho Task tối thiểu (Spec 13.1c, 13.3): danh sách theo Task ID, Xuất bản / Gỡ xuất bản (API chạy checkTask, ghi audit_log).
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useState } from 'react';
import type { AdminTask, Api } from '../app/apiClient';
import { errorText } from '../app/ui';

export function Tasks({ api }: { api: Api }) {
  const [rows, setRows] = useState<AdminTask[] | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => {
    api
      .tasks()
      .then((r) => setRows(r.tasks))
      .catch((e: unknown) => setMsg({ kind: 'err', text: errorText(e) }));
  }, [api]);
  useEffect(load, [load]);

  const act = async (t: AdminTask) => {
    if (t.status === 'published' && !window.confirm(`Gỡ xuất bản ${t.code}? Học sinh sẽ không mở được mã này.`)) return;
    try {
      if (t.status === 'published') await api.unpublish(t.id);
      else await api.publish(t.id);
      setMsg({ kind: 'ok', text: `${t.code}: đã ${t.status === 'published' ? 'gỡ xuất bản' : 'xuất bản'}.` });
      load();
    } catch (x) {
      setMsg({ kind: 'err', text: `${t.code}: ${errorText(x)}` });
    }
  };

  const published = rows?.filter((r) => r.status === 'published').length ?? 0;
  return (
    <section>
      <h2>
        Kho Task ({rows?.length ?? 0} bài, {published} đã xuất bản)
      </h2>
      <p className="muted small">Thứ tự theo Task ID. Xuất bản chạy bộ kiểm trước khi xuất bản (Spec 13.3); bài còn lỗi kiểm không xuất bản được.</p>
      {msg && (
        <p className={msg.kind === 'ok' ? 'notice' : 'error'} role="status">
          {msg.text}
        </p>
      )}
      <table className="grid">
        <thead>
          <tr>
            <th>Task ID</th>
            <th>Tên bài</th>
            <th>Task Form</th>
            <th>Phiên bản</th>
            <th>Trạng thái</th>
            <th>Kiểm tra</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows?.map((t) => (
            <tr key={t.id}>
              <td>
                <code>{t.code}</code>
              </td>
              <td>{t.title}</td>
              <td>
                <code>{t.formId}</code>
              </td>
              <td>
                v{t.version}
                {t.provisional ? ' · giả định' : ''}
              </td>
              <td>{t.status === 'published' ? 'Đã xuất bản' : 'Nháp'}</td>
              <td>
                {t.issues.length === 0 ? (
                  'Đạt'
                ) : (
                  <>
                    <button type="button" className="linkbtn" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>
                      {t.issues.length} lỗi
                    </button>
                    {open === t.id && (
                      <ul className="issues">
                        {t.issues.map((i, k) => (
                          <li key={k}>{i.message}</li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </td>
              <td className="actions">
                <Button surface="desktop" tier="sm" variant={t.status === 'published' ? 'danger' : 'normal'} onClick={() => void act(t)}>
                  {t.status === 'published' ? 'Gỡ xuất bản' : 'Xuất bản'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
