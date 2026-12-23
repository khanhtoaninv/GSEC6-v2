// Một lớp: mã lớp, khối và ba phần Học sinh, Tiến độ, Câu sai nhiều (Spec 10.4, 10.4a).
import { Button } from '@gsec/ui';
import { useCallback, useState } from 'react';
import { Message, type Msg } from '../app/Message';
import type { Api } from '../app/apiClient';
import { useAsk } from '../app/ask';
import { LoadError } from '../app/states';
import { UI, copyText, errorText } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { GRADES } from './ClassList';
import { Members } from './Members';
import { Mistakes } from './Mistakes';
import { Progress } from './Progress';

export const CLASS_TABS = { members: 'Học sinh', progress: 'Tiến độ', mistakes: 'Câu sai nhiều' } as const;
export type Tab = keyof typeof CLASS_TABS;

/** Tin nhắn mẫu gửi học sinh kèm mã lớp. */
export const inviteMessage = (name: string, code: string) =>
  `Mã lớp ${name}: ${code}. Em mở GSEC Coach, bấm nút ☰, chọn Lớp học, nhập mã này rồi bấm Chấp nhận vào lớp.`;

interface Props {
  api: Api;
  classId: string;
  tab: Tab;
  onTab: (t: Tab) => void;
  onBack: () => void;
  onStudent: (studentId: string, unit: number | null) => void;
}

export function ClassPage({ api, classId, tab, onTab, onBack, onStudent }: Props) {
  const ask = useAsk();
  const { data: k, error, reload } = useLoad(useCallback(() => api.classDetail(classId), [api, classId]));
  const [msg, setMsg] = useState<Msg | null>(null);

  const act = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      setMsg({ kind: 'ok', text: done });
      reload();
      return true;
    } catch (e) {
      setMsg({ kind: 'err', text: errorText(e) });
      return false;
    }
  };
  const copy = async (text: string, done: string) => {
    setMsg((await copyText(text)) ? { kind: 'ok', text: done } : { kind: 'err', text: 'Trình duyệt không cho sao chép. Chọn mã lớp rồi chép tay.' });
  };
  const changeGrade = async (grade: number) => {
    if (!k) return;
    const text = `Kết quả cũ vẫn giữ. Trang lớp và App của học sinh chuyển sang bài Khối ${grade}.`;
    if (await ask({ title: `Đổi lớp "${k.name}" từ Khối ${k.grade} sang Khối ${grade}?`, text, yes: `Đổi sang Khối ${grade}` })) await act(() => api.setGrade(k.id, grade), `Đã đổi sang Khối ${grade}.`);
  };

  return (
    <section>
      <div className="head">
        <Button surface="desktop" tier="sm" onClick={onBack}>
          ← Danh sách lớp
        </Button>
        <h2>{k?.name ?? UI.loading}</h2>
      </div>
      <Message msg={msg} onClose={() => setMsg(null)} />
      {error && <LoadError text={error} onRetry={reload} />}
      {k && (
        <>
          <div className="row-form">
            <div className="field">
              <span>Mã lớp</span>
              <code className="code">{k.joinCode}</code>
            </div>
            <Button surface="desktop" tier="main" onClick={() => void copy(k.joinCode, 'Đã sao chép mã lớp.')}>
              Sao chép mã
            </Button>
            <Button surface="desktop" tier="main" onClick={() => void copy(inviteMessage(k.name, k.joinCode), 'Đã sao chép tin nhắn mẫu.')}>
              Sao chép tin nhắn mẫu
            </Button>
            <label className="field">
              <span>Khối của lớp</span>
              <select value={k.grade} onChange={(e) => void changeGrade(Number(e.target.value))}>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    Khối {g}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <nav className="sub" aria-label="Phần của lớp">
            {(Object.keys(CLASS_TABS) as Tab[]).map((id) => (
              <button
                key={id}
                type="button"
                className={tab === id ? 'tab tab--on' : 'tab'}
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => {
                  // Dòng báo thuộc thao tác của phần đang xem; sang phần khác thì bỏ.
                  setMsg(null);
                  onTab(id);
                }}
              >
                {CLASS_TABS[id]}
              </button>
            ))}
          </nav>
          {tab === 'members' && <Members api={api} k={k} act={act} onStudent={(id) => onStudent(id, null)} />}
          {/* Đổi khối là đổi cả danh sách Unit nên dựng lại từ đầu. */}
          {tab === 'progress' && <Progress key={k.grade} api={api} k={k} onStudent={onStudent} />}
          {tab === 'mistakes' && <Mistakes key={k.grade} api={api} classId={k.id} />}
        </>
      )}
    </section>
  );
}
