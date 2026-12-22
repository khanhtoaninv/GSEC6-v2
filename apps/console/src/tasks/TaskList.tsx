// Kho Task (Spec 13.1c, 13.3): mọi bài theo Task ID, chia theo Unit và Lesson; lọc, xuất bản, mở trình soạn.
import { FORM_DEFS } from '@gsec/content';
import type { Library, TaskRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { Fragment, useState } from 'react';
import type { Api } from '../app/apiClient';
import { Message, type Msg } from '../app/Message';
import { errorText } from '../app/ui';
import { Names, type Place } from './Names';

export interface Filter {
  grade: string;
  unit: string;
  text: string;
  archived: boolean;
}
export const NO_FILTER: Filter = { grade: '', unit: '', text: '', archived: false };

export const placeOf = (code: string): Place => ({ grade: Number(code[0]), unit: Number(code.slice(1, 3)), lesson: Number(code[3]) });
const formName = new Map<string, string>(FORM_DEFS.map((d) => [d.id, d.name]));
const samePlace = (a: Place, b: Place) => a.grade === b.grade && a.unit === b.unit && a.lesson === b.lesson;

export function filterRows(rows: readonly TaskRow[], f: Filter): TaskRow[] {
  const q = f.text.trim().toLowerCase();
  return rows.filter((r) => {
    const p = placeOf(r.code);
    return (f.archived || !r.archived) && (!f.grade || p.grade === Number(f.grade)) && (!f.unit || p.unit === Number(f.unit)) && (!q || `${r.code} ${r.title}`.toLowerCase().includes(q));
  });
}

function statusText(t: TaskRow): string {
  if (t.archived) return 'Đang ẩn';
  if (t.status !== 'published') return 'Nháp';
  return t.draft ? 'Đã xuất bản · có bản nháp' : 'Đã xuất bản';
}

function Row({ t, onAct, onOpen }: { t: TaskRow; onAct: (t: TaskRow) => void; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const texts = [...new Set(t.issues.map((i) => i.message))];
  return (
    <tr className={t.archived ? 'dim' : undefined}>
      <td>
        <code>{t.code}</code>
      </td>
      <td>
        {t.title}
        {t.optional && <span className="small muted"> · không bắt buộc</span>}
      </td>
      <td>{formName.get(t.formId) ?? t.formId}</td>
      <td>
        v{t.version}
        {t.provisional ? ' · giả định' : ''}
      </td>
      <td>
        {statusText(t)}
        {t.needsReview && <span className="tagline tagline--warn">Cần rà lại</span>}
      </td>
      <td>
        {texts.length === 0 ? (
          'Đạt'
        ) : (
          <>
            <button type="button" className="linkbtn" aria-expanded={open} onClick={() => setOpen(!open)}>
              {texts.length} lỗi
            </button>
            {open && (
              <ul className="issues">
                {texts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </td>
      <td className="actions">
        <Button surface="desktop" tier="sm" aria-label={`Soạn ${t.code}`} onClick={() => onOpen(t.id)}>
          Soạn
        </Button>
        <Button surface="desktop" tier="sm" variant={t.status === 'published' ? 'danger' : 'normal'} onClick={() => onAct(t)}>
          {t.archived ? 'Khôi phục' : t.status === 'published' ? 'Gỡ xuất bản' : 'Xuất bản'}
        </Button>
      </td>
    </tr>
  );
}

export interface TaskListProps {
  api: Api;
  lib: Library | null;
  error: string | null;
  filter: Filter;
  onFilter: (f: Filter) => void;
  onReload: () => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}

export function TaskList({ api, lib, error, filter, onFilter, onReload, onOpen, onNew }: TaskListProps) {
  const [msg, setMsg] = useState<Msg | null>(null);
  const [naming, setNaming] = useState<Place | null>(null);
  const act = async (t: TaskRow) => {
    if (t.status === 'published' && !window.confirm(`Gỡ xuất bản ${t.code}? Học sinh sẽ không mở được mã này.`)) return;
    try {
      if (t.archived) await api.setArchived(t.id, false);
      else if (t.status === 'published') await api.unpublish(t.id);
      else await api.publish(t.id);
      setMsg({ kind: 'ok', text: `${t.code}: đã ${t.archived ? 'khôi phục về nháp' : t.status === 'published' ? 'gỡ xuất bản' : 'xuất bản'}.` });
      onReload();
    } catch (x) {
      setMsg({ kind: 'err', text: `${t.code}: ${errorText(x)}` });
    }
  };
  const all = lib?.tasks ?? [];
  const kept = all.filter((r) => !r.archived);
  const rows = filterRows(all, filter);
  const places = all.map((r) => placeOf(r.code));
  const uniq = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
  const units = uniq(places.filter((p) => !filter.grade || p.grade === Number(filter.grade)).map((p) => p.unit));
  const heading = (p: Place) => {
    const unit = lib?.units.find((u) => u.grade === p.grade && u.unit === p.unit)?.name;
    const lesson = lib?.lessons.find((l) => samePlace(l, p))?.title;
    return `Khối ${p.grade} · Unit ${p.unit}${unit ? `: ${unit}` : ''} · Lesson ${p.lesson}${lesson ? `: ${lesson}` : ''}`;
  };
  return (
    <section>
      <div className="head">
        <h2>
          Kho Task ({kept.length} bài, {kept.filter((r) => r.status === 'published').length} đã xuất bản)
        </h2>
        <Button surface="desktop" tier="main" variant="pri" disabled={!lib} onClick={onNew}>
          + Task
        </Button>
      </div>
      <p className="muted small">Thứ tự theo Task ID. Bài còn lỗi kiểm không xuất bản được.</p>
      <div className="row-form">
        <label className="field">
          <span>Khối</span>
          <select value={filter.grade} onChange={(e) => onFilter({ ...filter, grade: e.target.value, unit: '' })}>
            <option value="">Mọi khối</option>
            {uniq(places.map((p) => p.grade)).map((g) => (
              <option key={g} value={g}>
                Khối {g}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Unit</span>
          <select value={filter.unit} onChange={(e) => onFilter({ ...filter, unit: e.target.value })}>
            <option value="">Mọi Unit</option>
            {units.map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tìm mã hoặc tên</span>
          <input type="search" value={filter.text} onChange={(e) => onFilter({ ...filter, text: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={filter.archived} onChange={(e) => onFilter({ ...filter, archived: e.target.checked })} />
          Hiện bài đang ẩn
        </label>
      </div>
      <Message msg={error ? { kind: 'err', text: error } : msg} />
      {lib && naming && (
        <Names
          key={`${naming.grade}-${naming.unit}-${naming.lesson}`}
          api={api}
          lib={lib}
          at={naming}
          onClose={() => setNaming(null)}
          onDone={(text) => {
            setNaming(null);
            setMsg({ kind: 'ok', text });
            onReload();
          }}
        />
      )}
      {lib && rows.length === 0 && <p className="muted">Không có bài nào khớp bộ lọc.</p>}
      {rows.length > 0 && (
        <table className="grid">
          <thead>
            <tr>
              <th>Task ID</th>
              <th>Tên bài</th>
              <th>Task Form</th>
              <th>Phiên bản</th>
              <th>Trạng thái</th>
              <th>Kiểm tra</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => {
              const p = placeOf(t.code);
              const before = rows[i - 1];
              return (
                <Fragment key={t.id}>
                  {(!before || !samePlace(placeOf(before.code), p)) && (
                    <tr className="grid__group">
                      <th colSpan={6}>{heading(p)}</th>
                      <th className="actions">
                        <Button surface="desktop" tier="sm" aria-label={`Sửa tên Unit ${p.unit}, Lesson ${p.lesson} của Khối ${p.grade}`} onClick={() => setNaming(p)}>
                          Sửa tên
                        </Button>
                      </th>
                    </tr>
                  )}
                  <Row t={t} onAct={(x) => void act(x)} onOpen={onOpen} />
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
