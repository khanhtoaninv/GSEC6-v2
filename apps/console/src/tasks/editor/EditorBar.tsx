// Thanh dính ở đầu trình soạn: quay lại, tên bài, các nút, dòng trạng thái và mục lục (Kế hoạch v2 12.7, D3.2, D3.3).
import type { Issue, TaskDoc } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import type { ReactNode } from 'react';
import { PART_NAMES, issuesByPart, jumpToPart, partsOf } from './parts';

export function EditorBar({ back, onBack, title, status, children, below }: { back: string; onBack: () => void; title: string; status: ReactNode; /** Các nút bên phải. */ children: ReactNode; below?: ReactNode }) {
  return (
    <div className="stickbar">
      <div className="head">
        <Button surface="desktop" tier="sm" onClick={onBack}>
          ← {back}
        </Button>
        <h2>{title}</h2>
        {children}
      </div>
      <p className="muted small stickbar__status">{status}</p>
      {below}
    </div>
  );
}

/** Mục lục: bấm là tới phần đó; phần còn lỗi có số lỗi cạnh tên. */
export function Toc({ doc, issues, saved }: { doc: TaskDoc; issues: readonly Issue[]; saved: boolean }) {
  const count = issuesByPart(issues);
  return (
    <nav className="toc" aria-label="Mục lục của bài">
      {partsOf(doc, saved).map((id) => (
        <button key={id} type="button" className="toc__item" aria-label={count[id] ? `${PART_NAMES[id]} ${count[id]} việc cần sửa` : PART_NAMES[id]} onClick={() => jumpToPart(id)}>
          {PART_NAMES[id]}{' '}
          {count[id] && <span className="toc__bad">{count[id]}</span>}
        </button>
      ))}
    </nav>
  );
}
