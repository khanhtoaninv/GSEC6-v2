// Kho Task (Spec 13.1c, 13.3): mọi bài theo Task ID, chia theo Unit và Lesson; tìm, lọc, sắp xếp, xuất bản, mở trình soạn.
import type { Library, TaskRow } from '@gsec/content/private';
import { Button, Icons } from '@gsec/ui';
import { Fragment, useState } from 'react';
import { Menu, type MenuItem } from '../app/Menu';
import { Message, type Msg } from '../app/Message';
import type { Api } from '../app/apiClient';
import { useAsk } from '../app/ask';
import { SortTh, type Sort } from '../app/sort';
import { LoadError, Loading, NoMatch } from '../app/states';
import { errorText } from '../app/ui';
import { BulkBar, canPublish, canUnpublish, type BulkResult } from './BulkBar';
import { NO_FILTER, filterRows, formName, placeOf, samePlace, sortTasks, taskTags, type Filter, type SortKey } from './library';
import { Names, type Place } from './Names';

interface RowProps {
  t: TaskRow;
  chosen: boolean;
  onChoose: (on: boolean) => void;
  menu: MenuItem[];
  onOpen: () => void;
}

function Row({ t, chosen, onChoose, menu, onOpen }: RowProps) {
  const [open, setOpen] = useState(false);
  const texts = [...new Set(t.issues.map((i) => i.message))];
  return (
    <tr className={t.archived ? 'dim' : undefined}>
      <td className="pickcol">
        <input type="checkbox" checked={chosen} aria-label={`Chọn ${t.code}`} onChange={(e) => onChoose(e.target.checked)} />
      </td>
      <td>
        <code>{t.code}</code>
      </td>
      <td>
        {t.title}
        {t.optional && <span className="small muted"> · không bắt buộc</span>}
        {taskTags(t).map((x) => (
          <span key={x.text} className={x.warn ? 'tagline tagline--warn' : 'tagline tagline--plain'}>
            {x.text}
          </span>
        ))}
        {texts.length > 0 && (
          <button type="button" className="tagline tagline--err" aria-expanded={open} onClick={() => setOpen(!open)}>
            {texts.length} lỗi
          </button>
        )}
        {open && (
          <ul className="issues">
            {texts.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
      </td>
      <td>{formName(t.formId)}</td>
      <td className="actions">
        <Button surface="desktop" tier="sm" aria-label={`Soạn ${t.code}`} onClick={onOpen}>
          Soạn
        </Button>
        <Menu label={`Thao tác khác với ${t.code}`} items={menu} />
      </td>
    </tr>
  );
}

export interface TaskListProps {
  api: Api;
  lib: Library | null;
  error: string | null;
  filter: Filter;
  sort: Sort<SortKey>;
  onFilter: (f: Filter) => void;
  onSort: (s: Sort<SortKey>) => void;
  onReload: () => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}

export function TaskList({ api, lib, error, filter, sort, onFilter, onSort, onReload, onOpen, onNew }: TaskListProps) {
  const ask = useAsk();
  const [msg, setMsg] = useState<Msg | null>(null);
  const [naming, setNaming] = useState<Place | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<BulkResult['failed']>([]);
  /** Lesson đang gấp, theo 4 số đầu của mã. */
  const [shut, setShut] = useState<ReadonlySet<string>>(new Set());

  const act = async (t: TaskRow, done: string, work: () => Promise<unknown>) => {
    try {
      await work();
      setMsg({ kind: 'ok', text: `${t.code}: đã ${done}.` });
      onReload();
    } catch (x) {
      setMsg({ kind: 'err', text: `${t.code}: ${errorText(x)}` });
    }
  };
  const unpublish = async (t: TaskRow) => {
    if (await ask({ title: `Gỡ xuất bản ${t.code}?`, text: 'Học sinh sẽ không mở được mã này.', yes: 'Gỡ xuất bản', danger: true })) await act(t, 'gỡ xuất bản', () => api.unpublish(t.id));
  };
  const menuOf = (t: TaskRow): MenuItem[] => [
    ...(t.archived ? [{ text: 'Khôi phục', onSelect: () => void act(t, 'khôi phục về nháp', () => api.setArchived(t.id, false)) }] : []),
    ...(canPublish(t) ? [{ text: 'Xuất bản', onSelect: () => void act(t, 'xuất bản', () => api.publish(t.id)) }] : []),
    ...(canUnpublish(t) ? [{ text: 'Gỡ xuất bản', danger: true, onSelect: () => void unpublish(t) }] : []),
  ];

  const all = lib?.tasks ?? [];
  const kept = all.filter((r) => !r.archived);
  const rows = sortTasks(filterRows(all, filter), sort);
  // Chỉ tính bài đang thấy: đổi bộ lọc thì bài bị giấu không bị làm theo.
  const chosen = rows.filter((r) => picked.has(r.id));
  const pick = (ids: readonly string[], on: boolean) =>
    setPicked((old) => {
      const next = new Set(old);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  const places = all.map((r) => placeOf(r.code));
  const uniq = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
  const units = uniq(places.filter((p) => !filter.grade || p.grade === Number(filter.grade)).map((p) => p.unit));
  const heading = (p: Place) => {
    const unit = lib?.units.find((u) => u.grade === p.grade && u.unit === p.unit)?.name;
    const lesson = lib?.lessons.find((l) => samePlace(l, p))?.title;
    return `Khối ${p.grade} · Unit ${p.unit}${unit ? `: ${unit}` : ''} · Lesson ${p.lesson}${lesson ? `: ${lesson}` : ''}`;
  };
  // Xếp theo cột khác thì các Lesson xen nhau nên không chia nhóm; đang tìm thì không giấu kết quả trong nhóm gấp.
  const grouped = sort.by === 'code';
  const mayShut = grouped && filter.text.trim() === '' && !filter.todo;
  const groupOf = (t: TaskRow) => t.code.slice(0, 4);

  return (
    <section>
      <div className="head toolbar">
        <h2>
          Kho Task{lib && ` (${kept.length} bài, ${kept.filter((r) => r.status === 'published').length} đã xuất bản)`}
        </h2>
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
          <input type="search" placeholder="Tìm mã hoặc tên" value={filter.text} onChange={(e) => onFilter({ ...filter, text: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={filter.todo} onChange={(e) => onFilter({ ...filter, todo: e.target.checked })} />
          Cần xử lý
        </label>
        <label className="check">
          <input type="checkbox" checked={filter.archived} onChange={(e) => onFilter({ ...filter, archived: e.target.checked })} />
          Hiện bài đang ẩn
        </label>
        <Button surface="desktop" tier="main" variant="pri" disabled={!lib} onClick={onNew}>
          + Task
        </Button>
      </div>
      <Message msg={msg} onClose={() => setMsg(null)} />
      {error && <LoadError text={error} onRetry={onReload} />}
      {!lib && !error && <Loading />}
      {failed.length > 0 && (
        <div className="panel" role="alert">
          <h3>{failed.length} bài chưa làm được</h3>
          <ul className="issues">
            {failed.map((f) => (
              <li key={f.code}>
                {f.code}: {f.why}
              </li>
            ))}
          </ul>
          <Button surface="desktop" tier="sm" onClick={() => setFailed([])}>
            Đóng danh sách
          </Button>
        </div>
      )}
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
      {lib && all.length === 0 && <p className="muted">Chưa có bài nào. Bấm + Task để tạo bài đầu tiên.</p>}
      {all.length > 0 && rows.length === 0 && <NoMatch text="Không có bài nào khớp bộ lọc." onClear={() => onFilter(NO_FILTER)} />}
      {rows.length > 0 && (
        <table className="grid grid--main">
          <thead>
            <tr>
              <th className="pickcol">
                <input type="checkbox" aria-label="Chọn mọi bài đang thấy" checked={chosen.length === rows.length} onChange={(e) => pick(rows.map((r) => r.id), e.target.checked)} />
              </th>
              <SortTh label="Task ID" by="code" sort={sort} onSort={onSort} />
              <SortTh label="Tên bài" by="title" sort={sort} onSort={onSort} />
              <SortTh label="Dạng bài" by="form" sort={sort} onSort={onSort} />
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => {
              const p = placeOf(t.code);
              const key = groupOf(t);
              const before = rows[i - 1];
              const closed = mayShut && shut.has(key);
              return (
                <Fragment key={t.id}>
                  {grouped && (!before || groupOf(before) !== key) && (
                    <tr className="grid__group">
                      <th colSpan={4}>
                        <button
                          type="button"
                          className="foldbtn"
                          aria-expanded={!closed}
                          disabled={!mayShut}
                          onClick={() =>
                            setShut((old) => {
                              const next = new Set(old);
                              if (!next.delete(key)) next.add(key);
                              return next;
                            })
                          }
                        >
                          {closed ? <Icons.ChevronRight size={14} aria-hidden="true" /> : <Icons.ChevronDown size={14} aria-hidden="true" />}
                          {heading(p)}
                          {closed && ` (${rows.filter((r) => groupOf(r) === key).length} bài)`}
                        </button>
                      </th>
                      <th className="actions">
                        <Button surface="desktop" tier="sm" aria-label={`Sửa tên Unit ${p.unit}, Lesson ${p.lesson} của Khối ${p.grade}`} onClick={() => setNaming(p)}>
                          Sửa tên
                        </Button>
                      </th>
                    </tr>
                  )}
                  {!closed && <Row t={t} chosen={picked.has(t.id)} onChoose={(on) => pick([t.id], on)} menu={menuOf(t)} onOpen={() => onOpen(t.id)} />}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
      {chosen.length > 0 && (
        <BulkBar
          api={api}
          chosen={chosen}
          onClear={() => setPicked(new Set())}
          onDone={(r) => {
            setPicked(new Set());
            setFailed(r.failed);
            setMsg({ kind: r.failed.length ? 'err' : 'ok', text: r.text });
            onReload();
          }}
        />
      )}
    </section>
  );
}
