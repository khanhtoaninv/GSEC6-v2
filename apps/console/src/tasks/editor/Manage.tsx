// Quản lý bài: đổi Task ID, gỡ xuất bản, ẩn, khôi phục, xóa hẳn (Spec 13.1c, 13.3). Việc nào cũng hỏi và nêu ảnh hưởng trước.
import { parseTaskCode } from '@gsec/codes';
import type { TaskDetail } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState } from 'react';
import { ApiError, type Api } from '../../app/apiClient';
import { errorText } from '../../app/ui';

export function codeText(code: string): string | null {
  const a = parseTaskCode(code);
  return a ? `Khối ${a.grade} · Unit ${a.unit} · Lesson ${a.lesson} · Task ${a.taskNo}` : null;
}

/** Lý do không xóa được, theo câu trả lời của API. */
export function removeError(e: unknown): string {
  return e instanceof ApiError && Array.isArray(e.body.issues) ? `Chưa xóa được. ${(e.body.issues as string[]).join(' ')}` : errorText(e);
}

export function Manage({ api, detail, dirty, busy, act, onBack, onChanged, onError }: { api: Api; detail: TaskDetail; dirty: boolean; busy: boolean; act: (work: () => Promise<string>, keep?: boolean) => Promise<void>; onBack: () => void; onChanged: () => void; onError: (text: string) => void }) {
  const [code, setCode] = useState('');
  const { id } = detail;
  const from = detail.doc.code;
  const place = codeText(code);
  // Đổi trạng thái tải lại bài: còn phần chưa lưu thì mất, nên chờ lưu xong.
  const locked = busy || dirty;
  const rename = () => {
    const effects = 'Mã cũ ngừng dùng ngay; kết quả, liên kết và audio đi theo bài sang mã mới. Mã đã in trong sách hoặc đã gửi học sinh thì phải báo lại.';
    if (!window.confirm(`Đổi ${from} thành ${code} (${place})?\n${effects}`)) return;
    void act(async () => {
      try {
        await api.changeCode(id, code);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'conflict') throw new ApiError(409, 'conflict', { issues: [`đã có bài mang mã ${code} (kể cả bài đang ẩn)`] });
        throw e;
      }
      setCode('');
      return `Đã đổi ${from} thành ${code}.`;
    });
  };
  const remove = async () => {
    if (!window.confirm(`Xóa hẳn ${from} "${detail.doc.title}"?\nMọi phiên bản và tệp audio của bài bị xóa, không khôi phục được.`)) return;
    try {
      await api.removeTask(id);
      onChanged();
      onBack();
    } catch (e) {
      onError(removeError(e));
    }
  };
  return (
    <details className="group">
      <summary>Quản lý bài: đổi Task ID, ẩn, xóa</summary>
      {dirty && <p className="warn small">Lưu nháp trước khi dùng các nút dưới đây.</p>}
      <div className="group__row">
        <label className="field">
          <span>Task ID mới</span>
          <input value={code} inputMode="numeric" maxLength={5} autoComplete="off" onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
        </label>
        <Button surface="desktop" tier="main" disabled={locked || !place || code === from} onClick={rename}>
          Đổi Task ID
        </Button>
      </div>
      <p className="small muted">{place ?? (code.length === 5 ? 'Mã không hợp lệ: Khối 6–9, Unit 1–99, Lesson 1–9, Task 1–9.' : `Đang là ${from}: ${codeText(from) ?? ''}`)}</p>
      <div className="group__row">
        {detail.status === 'published' && (
          <Button surface="desktop" tier="sm" disabled={locked} onClick={() => window.confirm(`Gỡ xuất bản ${from}? Học sinh sẽ không mở được mã này.`) && void act(async () => (await api.unpublish(id), 'Đã gỡ xuất bản.'))}>
            Gỡ xuất bản
          </Button>
        )}
        <Button
          surface="desktop"
          tier="sm"
          disabled={locked}
          onClick={() => {
            if (detail.archived) return void act(async () => (await api.setArchived(id, false), 'Đã khôi phục về trạng thái nháp.'));
            if (window.confirm(`Ẩn ${from}? Bài bị gỡ xuất bản và học sinh không mở được. Kết quả cũ vẫn giữ, khôi phục được.`)) void act(async () => (await api.setArchived(id, true), 'Đã ẩn bài.'));
          }}
        >
          {detail.archived ? 'Khôi phục bài' : 'Ẩn bài'}
        </Button>
        <Button surface="desktop" tier="sm" variant="danger" disabled={locked} onClick={() => void remove()}>
          Xóa hẳn
        </Button>
      </div>
    </details>
  );
}
