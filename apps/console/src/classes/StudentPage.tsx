// Chi tiết một học sinh (Spec 10.4): các lượt làm trong Unit, mở một lượt để xem từng câu; báo cáo Lesson/Unit. Chỉ xem, không sửa.
import { Button } from '@gsec/ui';
import { Fragment, useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { AttemptDetail } from './AttemptDetail';
import { StudentReport } from './StudentReport';
import { UnitSelect } from './UnitSelect';
import { dateText, resultText } from './labels';

const TABS = { work: 'Bài làm', report: 'Báo cáo' } as const;
type Tab = keyof typeof TABS;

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
  const [tab, setTab] = useState<Tab>('work');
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
          <nav className="sub" aria-label="Phần của học sinh">
            {(Object.keys(TABS) as Tab[]).map((id) => (
              <button key={id} type="button" className={tab === id ? 'tab tab--on' : 'tab'} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                {TABS[id]}
              </button>
            ))}
          </nav>
          {tab === 'report' && data.unit !== null && <StudentReport key={data.unit} api={api} classId={classId} studentId={studentId} grade={data.grade} unit={data.unit} />}
          {tab === 'work' && data.unit !== null && data.attempts.length === 0 && <p className="muted">Học sinh chưa làm bài nào của Unit này.</p>}
          {tab === 'work' && data.attempts.length > 0 && (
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
