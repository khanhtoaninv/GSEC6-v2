// Dữ liệu liên kết giữa hai mã (Spec 13.1a): khai liên kết, xem trạng thái đầu kia, xuất bản cả cặp, "Đã rà lại".
import { setPath, type Partner, type TaskDetail, type TaskDoc, type TaskRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { SelectBox } from './fields/basic';
import { issuesAt, type Env } from './fields/env';

export interface LinkActions {
  onPair: (p: Partner) => void;
  onReviewed: () => void;
  onOpen: (id: string) => void;
}

const stateOf = (x: { status: string; version: number; draft: boolean }) => `v${x.version}, ${x.status === 'published' ? (x.draft ? 'đã xuất bản, có bản nháp mới' : 'đã xuất bản') : 'nháp'}`;

function Pair({ detail, partner: p, actions }: { detail: TaskDetail; partner: Partner; actions: LinkActions }) {
  const me = `${detail.doc.code} (${stateOf(detail)})`;
  const other = `${p.code} (${stateOf(p)})`;
  return (
    <div className="group__item">
      <p>
        <b>{p.role === 'target' ? me : other}</b> → <b>{p.role === 'target' ? other : me}</b>
      </p>
      <p className="small muted">Phần truyền sang: các câu học sinh làm xong ở mã nguồn, kèm nhãn dòng hoặc câu hỏi nếu có.</p>
      {!p.linksBack && <p className="warn small">Mã {p.code} chưa khai liên kết ngược lại. Mở mã đó để khai cho đủ cặp.</p>}
      {p.needsReview && p.role === 'target' && <p className="warn small">Mã {p.code} cần rà lại card nguồn.</p>}
      <div className="group__row">
        <Button surface="desktop" tier="sm" onClick={() => actions.onPair(p)}>
          Xuất bản cả cặp với {p.code}
        </Button>
        <Button surface="desktop" tier="sm" onClick={() => actions.onOpen(p.id)}>
          Mở {p.code}
        </Button>
      </div>
    </div>
  );
}

export function Links({ doc, detail, rows, env, onDoc, actions }: { doc: TaskDoc; detail: TaskDetail | null; rows: TaskRow[]; env: Env; onDoc: (d: TaskDoc) => void; actions: LinkActions | null }) {
  const options = rows.filter((r) => r.code !== doc.code && !r.archived).map((r) => [r.code, `${r.code} · ${r.title}`] as const);
  const issues = issuesAt(env, 'link');
  return (
    <fieldset className="group" data-path="link">
      <legend>Dữ liệu liên kết</legend>
      <div data-path="link.saveFor">
        <SelectBox label="Lưu bài làm cho mã" value={doc.link?.saveFor ?? ''} none="Không" options={options} onChange={(v) => onDoc(setPath(doc, 'link.saveFor', v))} />
      </div>
      {(doc.form === 'open.talk' || doc.link?.from) && (
        <div data-path="link.from">
          <SelectBox label="Lấy bài làm từ mã" value={doc.link?.from ?? ''} none="Chưa chọn" options={options} onChange={(v) => onDoc(setPath(doc, 'link.from', v))} />
        </div>
      )}
      {issues.map((i, k) => (
        <p key={k} className="warn small">
          {i.message}
        </p>
      ))}
      {detail?.needsReview && actions && (
        <div className="group__item">
          <p className="warn">Cần rà lại: mã nguồn đã xuất bản bản mới, card nguồn của bài này có thể đã đổi.</p>
          <Button surface="desktop" tier="sm" onClick={actions.onReviewed}>
            Đã rà lại
          </Button>
        </div>
      )}
      {detail && actions && detail.partners.map((p) => <Pair key={`${p.role}-${p.id}`} detail={detail} partner={p} actions={actions} />)}
    </fieldset>
  );
}
