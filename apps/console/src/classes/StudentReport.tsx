// Báo cáo Lesson hoặc Unit của một học sinh (Spec 10.3, 10.4), bản đầy đủ: mọi mã, mọi mã cần ôn. Bài mở chỉ có nhãn.
import { lessonReportCode, unitReportCode } from '@gsec/codes';
import { SKILL_NAMES, type Report } from '@gsec/content';
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { resultText } from './labels';

function Summary({ r }: { r: Report }) {
  const lessons = r.lessons.filter((l) => l.complete && (r.lesson === null || l.lesson === r.lesson));
  const rows: [string, string][] = [
    ['Tiến độ', `${r.done}/${r.total} mã bắt buộc${r.complete ? ' · đã hoàn thành' : ''}`],
    ['Làm tốt', r.strengths.map((s) => SKILL_NAMES[s].vi).join('; ')],
    ['Cần ôn', r.review.map((x) => `${x.code} ${x.title}`).join('; ')],
    ['Huy hiệu', [...lessons.map((l) => `Lesson ${l.lesson}`), ...r.milestones.map((n) => `${n} mã`)].join(', ')],
    ['Chuỗi ngày học', r.streak ? `${r.streak} ngày` : ''],
  ];
  return (
    <dl className="facts">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

interface Props {
  api: Api;
  classId: string;
  studentId: string;
  grade: number;
  unit: number;
}

export function StudentReport({ api, classId, studentId, grade, unit }: Props) {
  const [lesson, setLesson] = useState(0);
  const code = lesson ? lessonReportCode(grade, unit, lesson) : unitReportCode(grade, unit);
  const { data: r, error } = useLoad(useCallback(() => api.report(classId, studentId, code), [api, classId, studentId, code]));
  if (error) return <p className="error">{error}</p>;
  if (!r) return <p className="muted">{UI.loading}</p>;
  return (
    <>
      <div className="row-form">
        <label className="field">
          <span>Báo cáo</span>
          <select value={lesson} onChange={(e) => setLesson(Number(e.target.value))}>
            <option value={0}>Cả Unit {unit}</option>
            {r.lessons.map((l) => (
              <option key={l.lesson} value={l.lesson}>
                {`Lesson ${l.lesson}${l.title ? ` · ${l.title}` : ''} (${l.done}/${l.total})`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Summary r={r} />
      <p className="muted small">
        {`Kết quả là lượt làm xong gần nhất. "Cần ôn" là mã có câu phải làm từ lần 3, câu giữ bài chưa đạt hoặc câu để luyện sau. Học sinh xem bản ngắn hơn bằng mã ${r.code}.`}
      </p>
      <table className="grid">
        <thead>
          <tr>
            <th>Mã</th>
            <th>Tên bài</th>
            <th>Số lượt xong</th>
            <th>Kết quả</th>
          </tr>
        </thead>
        <tbody>
          {r.tasks.map((t) => (
            <tr key={t.code}>
              <td>
                <code>{t.code}</code>
              </td>
              <td>
                {t.title}
                {t.optional && <span className="muted"> · không bắt buộc</span>}
              </td>
              <td>{t.runs || ''}</td>
              <td>{t.runs ? resultText(t.result) : 'Chưa làm'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
