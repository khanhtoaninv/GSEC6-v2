// Câu sai nhiều theo mã (Spec 10.4; Q3 của GĐ4): tỉ lệ học sinh không đúng ngay lần đầu, theo lượt hoàn thành đầu tiên.
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { UnitSelect } from './UnitSelect';

export function Mistakes({ api, classId }: { api: Api; classId: string }) {
  const [unit, setUnit] = useState<number | null>(null);
  const { data, error } = useLoad(useCallback(() => api.mistakes(classId, unit), [api, classId, unit]));
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">{UI.loading}</p>;
  return (
    <>
      <div className="row-form">
        <UnitSelect value={data} onChange={setUnit} />
      </div>
      <p className="muted small">Tính theo lượt hoàn thành đầu tiên của từng học sinh: bao nhiêu em chưa đạt ngay lần trả lời đầu. Câu chưa chấm được thì không tính.</p>
      {data.unit !== null && data.tasks.length === 0 && <p className="muted">Chưa có câu nào sai.</p>}
      {data.tasks.map((t) => (
        <div key={t.code}>
          <h2>
            {t.code} · {t.title}
          </h2>
          <table className="grid">
            <thead>
              <tr>
                <th>Câu</th>
                <th>Nội dung</th>
                <th>Chưa đạt lần đầu</th>
              </tr>
            </thead>
            <tbody>
              {t.items.map((i) => (
                <tr key={i.n}>
                  <td>{i.n}</td>
                  <td>{i.text}</td>
                  <td>
                    {i.missed}/{i.students} em ({Math.round((100 * i.missed) / i.students)}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
