// Chi tiết một học sinh (Spec 10.4): các lượt làm trong Unit, mở một lượt để xem từng câu trả lời. Chỉ xem, không sửa.
import { Button } from '@gsec/ui';
import { Fragment, useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { UnitSelect } from './UnitSelect';
import { LABEL, dateText, resultText } from './labels';

const INPUT: Record<string, string> = { speak: 'Nói', type: 'Gõ', tap: 'Chạm chọn' };

function AttemptDetail({ api, classId, studentId, attemptId }: { api: Api; classId: string; studentId: string; attemptId: string }) {
  const { data, error } = useLoad(useCallback(() => api.attemptWork(classId, studentId, attemptId), [api, classId, studentId, attemptId]));
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">{UI.loading}</p>;
  if (data.items.length === 0) return <p className="muted">Lượt này chưa làm xong nên chưa có câu trả lời nào được ghi.</p>;
  return (
    <>
      {data.criteria && data.criteria.length > 0 && (
        <p className="small">{data.criteria.map((c) => `${c.text}: ${LABEL[c.label]}`).join(' · ')}</p>
      )}
      <table className="grid">
        <thead>
          <tr>
            <th>Câu</th>
            <th>Nội dung</th>
            <th>Các lần trả lời</th>
            <th>Kết quả</th>
            <th>Gợi ý đã dùng</th>
            <th>Cách nhập</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((i) => (
            <tr key={i.n}>
              <td>{i.n}</td>
              <td>{i.text}</td>
              <td>
                {i.answers.length > 0 && (
                  <ol className="answers">
                    {i.answers.map((a, n) => (
                      <li key={n}>{a}</li>
                    ))}
                  </ol>
                )}
              </td>
              <td>
                {i.label ? LABEL[i.label] : 'Đã lưu'}
                {i.score === undefined ? '' : ` · ${i.score} điểm`}
              </td>
              <td>{i.hintsUsed || ''}</td>
              <td>{i.inputMode ? (INPUT[i.inputMode] ?? '') : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

interface Props {
  api: Api;
  classId: string;
  studentId: string;
  firstUnit: number | null;
  onBack: () => void;
}

export function StudentPage({ api, classId, studentId, firstUnit, onBack }: Props) {
  const [unit, setUnit] = useState(firstUnit);
  const [open, setOpen] = useState<string | null>(null);
  const { data, error } = useLoad(useCallback(() => api.studentWork(classId, studentId, unit), [api, classId, studentId, unit]));
  return (
    <section>
      <div className="head">
        <Button surface="desktop" tier="sm" onClick={onBack}>
          ← Về lớp
        </Button>
        <h2>{data?.student.name ?? UI.loading}</h2>
      </div>
      {error && <p className="error">{error}</p>}
      {data && (
        <>
          <div className="row-form">
            <UnitSelect value={data} onChange={setUnit} />
          </div>
          {data.unit !== null && data.attempts.length === 0 && <p className="muted">Học sinh chưa làm bài nào của Unit này.</p>}
          {data.attempts.length > 0 && (
            <table className="grid">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Tên bài</th>
                  <th>Bắt đầu</th>
                  <th>Kết quả</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.attempts.map((a) => (
                  <Fragment key={a.id}>
                    <tr>
                      <td>
                        <code>{a.code}</code>
                      </td>
                      <td>{a.title}</td>
                      <td>{dateText(a.startedAt)}</td>
                      <td>{a.status === 'finished' ? resultText(a.result) : a.status === 'open' ? 'Đang làm' : 'Bỏ dở'}</td>
                      <td className="actions">
                        {a.status === 'finished' && (
                          <Button surface="desktop" tier="sm" aria-expanded={open === a.id} aria-label={`${open === a.id ? 'Đóng' : 'Xem bài'} ${a.code}`} onClick={() => setOpen(open === a.id ? null : a.id)}>
                            {open === a.id ? 'Đóng' : 'Xem bài'}
                          </Button>
                        )}
                      </td>
                    </tr>
                    {open === a.id && (
                      <tr>
                        <td colSpan={5}>
                          <AttemptDetail api={api} classId={classId} studentId={studentId} attemptId={a.id} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
