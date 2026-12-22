// Một lượt làm (Spec 10.4): từng câu với các lần trả lời, nhãn, gợi ý, cách nhập và bản ghi âm nếu có.
import { useCallback } from 'react';
import type { Api } from '../app/apiClient';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { RecordingPlayer } from './RecordingPlayer';
import { LABEL } from './labels';

const INPUT: Record<string, string> = { speak: 'Nói', type: 'Gõ', tap: 'Chạm chọn' };

export function AttemptDetail({ api, classId, studentId, attemptId }: { api: Api; classId: string; studentId: string; attemptId: string }) {
  const { data, error } = useLoad(useCallback(() => api.attemptWork(classId, studentId, attemptId), [api, classId, studentId, attemptId]));
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">{UI.loading}</p>;
  if (data.items.length === 0) return <p className="muted">Lượt này chưa làm xong nên chưa có câu trả lời nào được ghi.</p>;
  const heard = data.items.some((i) => i.recordingMs !== undefined);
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
            {heard && <th>Ghi âm</th>}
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
              {heard && <td>{i.recordingMs !== undefined && <RecordingPlayer label={`Nghe câu ${i.n}`} load={() => api.recording(classId, studentId, attemptId, i.n)} />}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
