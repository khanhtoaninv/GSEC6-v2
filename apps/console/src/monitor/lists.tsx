// Năm danh sách của màn Giám sát. Không có nội dung tin, số điện thoại, bài làm hay đầu ra thô của AI.
import type { MonitorApi, ProblemRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useState, type ReactNode } from 'react';
import type { Api } from '../app/apiClient';
import { Message, type Msg } from '../app/Message';
import { LoadError, Loading } from '../app/states';
import { UI, errorText } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { dateText } from '../classes/labels';
import { SERVICE_NAMES, SOURCE_NAMES } from '../settings/names';
import { CheckBox, SelectBox } from '../tasks/editor/fields/basic';
import { AUDIT_GROUPS, ZALO_STATUS, actionText, detailText, failureText } from './labels';
import { usePages } from './usePages';

/** Bảng một danh sách: đang tải, trống, lỗi, và nút xem thêm. */
function List<T extends { id: string }>({ rows, error, reload, more = null, empty, head, cells }: { rows: T[] | null; error: string | null; reload: () => void; more?: (() => void) | null; empty: string; head: string[]; cells: (row: T) => ReactNode[] }) {
  return (
    <>
      {error && <LoadError text={error} onRetry={reload} />}
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <p className="muted">{empty}</p>}
      {rows && rows.length > 0 && (
        <table className="grid grid--main grid--log">
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {cells(r).map((c, i) => (
                  <td key={i} data-label={c === '' ? undefined : head[i]}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {more && (
        <Button surface="desktop" tier="main" onClick={more}>
          Xem thêm
        </Button>
      )}
    </>
  );
}

export function Problems({ api, onChanged, onOpenCode }: { api: Api; onChanged: () => void; onOpenCode: (code: string) => Promise<boolean> }) {
  const [all, setAll] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const list = usePages(useCallback((before: string | null) => api.problems(all, before), [api, all]));
  const mark = async (p: ProblemRow) => {
    try {
      await api.setProblemDone(p.id, p.doneAt === null);
      setMsg({ kind: 'ok', text: p.doneAt === null ? 'Đã đánh dấu xử lý.' : 'Đã mở lại báo lỗi.' });
      list.reload();
      onChanged();
    } catch (e) {
      setMsg({ kind: 'err', text: errorText(e) });
    }
  };
  const open = async (code: string) => {
    try {
      if (!(await onOpenCode(code))) setMsg({ kind: 'err', text: `Không còn bài nào mang mã ${code}. Bài có thể đã đổi mã hoặc bị xóa.` });
    } catch (e) {
      setMsg({ kind: 'err', text: errorText(e) });
    }
  };
  return (
    <>
      <CheckBox label="Hiện cả báo lỗi đã xử lý" checked={all} onChange={setAll} />
      <Message msg={msg} onClose={() => setMsg(null)} />
      <List
        {...list}
        empty="Không có báo lỗi nào."
        head={['Lúc', 'Học sinh', 'Bài', 'Nội dung', 'Bản App', 'Xử lý']}
        cells={(p) => [
          dateText(p.createdAt),
          p.username,
          p.code ? (
            <button key="c" type="button" className="linkbtn" aria-label={`Mở bài ${p.code}`} onClick={() => void open(p.code ?? '')}>
              {p.code}
            </button>
          ) : (
            ''
          ),
          <span key="t" className="pre">
            {p.text}
          </span>,
          p.version,
          <Button key="b" surface="desktop" tier="sm" aria-label={`${p.doneAt === null ? 'Đánh dấu đã xử lý' : 'Mở lại'}: báo lỗi của ${p.username} lúc ${dateText(p.createdAt)}`} onClick={() => void mark(p)}>
            {p.doneAt === null ? 'Đánh dấu đã xử lý' : 'Mở lại'}
          </Button>,
        ]}
      />
    </>
  );
}

export function ZaloLog({ api }: { api: Api }) {
  const [status, setStatus] = useState<MonitorApi.ZaloStatus | ''>('');
  const list = usePages(useCallback((before: string | null) => api.zaloLog(status, before), [api, status]));
  return (
    <>
      <div className="row-form">
        <SelectBox label="Trạng thái" value={status} none="Mọi trạng thái" options={Object.entries(ZALO_STATUS)} onChange={(v) => setStatus((v ?? '') as MonitorApi.ZaloStatus | '')} />
      </div>
      <p className="muted small">{UI.lead.zalo}</p>
      <List
        {...list}
        empty="Không có tin nào."
        head={['Xếp hàng lúc', 'Học sinh', 'Lesson', 'Trạng thái', 'Số lần gửi', 'Gửi lúc', 'Ghi chú']}
        cells={(z) => [
          dateText(z.createdAt),
          z.username,
          z.lesson ?? '',
          `${ZALO_STATUS[z.status]}${z.source ? ` (${SOURCE_NAMES[z.source] ?? z.source})` : ''}`,
          z.attempts,
          z.sentAt ? dateText(z.sentAt) : z.status === 'queued' ? `sau ${dateText(z.nextAt)}` : '',
          z.error ? failureText(z.error) : '',
        ]}
      />
    </>
  );
}

export function ServiceLog({ api }: { api: Api }) {
  const [all, setAll] = useState(false);
  const list = usePages(useCallback((before: string | null) => api.aiLog(all, before), [api, all]));
  return (
    <>
      <CheckBox label="Hiện cả lần gọi thành công" checked={all} onChange={setAll} />
      <List
        {...list}
        empty={all ? 'Chưa có lần gọi nào.' : 'Không có lỗi nào.'}
        head={['Lúc', 'Dịch vụ', 'Kết quả', 'Mô hình', 'Thời gian chờ']}
        cells={(a) => [dateText(a.createdAt), SERVICE_NAMES[a.service] ?? a.service, failureText(a.status), a.model ?? '', a.latencyMs === null ? '' : `${(a.latencyMs / 1000).toFixed(1)} giây`]}
      />
    </>
  );
}

export function DueList({ api }: { api: Api }) {
  const { data, error, reload } = useLoad(useCallback(() => api.dueRecordings(), [api]));
  return (
    <>
      <p className="muted small">{UI.lead.recordings}</p>
      <h3>Sẽ bị xóa trong 30 ngày tới{data && data.total > data.rows.length ? ` (${data.rows.length} bản sớm nhất trên ${data.total})` : ''}</h3>
      <List rows={data?.rows ?? null} error={error} reload={reload} empty="Không có bản ghi âm nào sắp hết hạn." head={['Xóa lúc', 'Học sinh', 'Bài', 'Câu', 'Ghi lúc']} cells={(r) => [dateText(r.expiresAt), r.username, r.code, r.item, dateText(r.createdAt)]} />
    </>
  );
}

export function AuditLog({ api }: { api: Api }) {
  const [group, setGroup] = useState('');
  const list = usePages(useCallback((before: string | null) => api.auditLog(group, before), [api, group]));
  return (
    <>
      <div className="row-form">
        <SelectBox label="Nhóm thao tác" value={group} none="Mọi nhóm" options={Object.entries(AUDIT_GROUPS)} onChange={(v) => setGroup(v ?? '')} />
      </div>
      <List
        {...list}
        empty="Không có dòng nào."
        head={['Lúc', 'Người làm', 'Thao tác', 'Tài khoản', 'Chi tiết']}
        cells={(a) => [
          dateText(a.createdAt),
          a.actor ?? 'Hệ thống',
          actionText(a.action),
          a.target ?? '',
          <span key="d" className="small pre">
            {detailText(a.detail)}
          </span>,
        ]}
      />
    </>
  );
}
