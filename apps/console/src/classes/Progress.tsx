// Tiến độ lớp (Spec 10.4): bảng học sinh × mã, kết quả của lượt xong gần nhất; xuất CSV.
import type { ClassDetail, ClassProgress } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { UnitSelect } from './UnitSelect';
import { download, progressCsv } from './csv';
import { cellText } from './labels';

/** Số mã của từng Lesson, để gộp đầu cột. */
function lessons(tasks: ClassProgress['tasks']): { lesson: number; count: number }[] {
  const out: { lesson: number; count: number }[] = [];
  for (const t of tasks) {
    const last = out.at(-1);
    if (last?.lesson === t.lesson) last.count++;
    else out.push({ lesson: t.lesson, count: 1 });
  }
  return out;
}

export function Progress({ api, k, onStudent }: { api: Api; k: ClassDetail; onStudent: (id: string, unit: number | null) => void }) {
  const [unit, setUnit] = useState<number | null>(null);
  const { data, error } = useLoad(useCallback(() => api.progress(k.id, unit), [api, k.id, unit]));
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">{UI.loading}</p>;
  const edge = (i: number) => (i === 0 || data.tasks[i]?.lesson !== data.tasks[i - 1]?.lesson ? 'edge' : '');
  return (
    <>
      <div className="row-form">
        <UnitSelect value={data} onChange={setUnit} />
        <Button surface="desktop" tier="main" disabled={data.students.length === 0 || data.tasks.length === 0} onClick={() => download(`tien-do-khoi${k.grade}-unit${data.unit}.csv`, progressCsv(data))}>
          Xuất CSV
        </Button>
      </div>
      {data.students.length === 0 && <p className="muted">Lớp chưa có học sinh.</p>}
      {data.students.length > 0 && data.tasks.length > 0 && (
        <>
          <p className="muted small">Mỗi ô là lượt làm xong gần nhất. Ô trống là chưa làm. Bài mở chỉ có nhãn, không có điểm.</p>
          <div className="wide" tabIndex={0} role="region" aria-label="Bảng tiến độ">
            <table className="progress">
              <thead>
                <tr>
                  <th rowSpan={2}>Học sinh</th>
                  {lessons(data.tasks).map((l) => (
                    <th key={l.lesson} colSpan={l.count} className="edge">
                      Lesson {l.lesson}
                    </th>
                  ))}
                </tr>
                <tr>
                  {data.tasks.map((t, i) => (
                    <th key={t.code} className={edge(i)} title={t.title}>
                      {t.code}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id}>
                    <th scope="row">
                      <button type="button" className="linkbtn" onClick={() => onStudent(s.id, data.unit)}>
                        {s.name}
                      </button>
                    </th>
                    {s.cells.map((c, i) => (
                      <td key={data.tasks[i]?.code} className={`cell--${c.status} ${edge(i)}`} title={c.runs > 1 ? `Đã làm ${c.runs} lượt` : undefined}>
                        {cellText(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
