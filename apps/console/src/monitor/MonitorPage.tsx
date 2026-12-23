// Màn Giám sát (Spec 13.1 mục 7): số liệu chung, báo lỗi của học sinh, tin Zalo, lỗi dịch vụ, ghi âm sắp hết hạn, nhật ký thao tác.
import type { MonitorSummary } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useState, type ReactNode } from 'react';
import type { Api } from '../app/apiClient';
import type { Nav } from '../app/nav';
import { LoadError, Loading } from '../app/states';
import { useLoad } from '../app/useLoad';
import { AuditLog, DueList, Problems, ServiceLog, ZaloLog } from './lists';

const TABS = { problems: 'Báo lỗi', zalo: 'Tin Zalo', services: 'AI và giọng nói', recordings: 'Ghi âm', audit: 'Nhật ký thao tác' } as const;
type Tab = keyof typeof TABS;

function Stat({ value, bad = false, children }: { value: number; bad?: boolean; children: ReactNode }) {
  return (
    <li className={bad ? 'stats__bad' : undefined}>
      <b>{value}</b>
      <span className="small">{children}</span>
    </li>
  );
}

function Summary({ s }: { s: MonitorSummary }) {
  const failed = s.services.reduce((n, x) => n + x.failed, 0);
  const calls = s.services.reduce((n, x) => n + x.calls, 0);
  const waiting = s.zaloSource !== 'off' && s.zaloLate > 0;
  return (
    <>
      <ul className="stats" aria-label="Số liệu chung">
        <Stat value={s.problems} bad={s.problems > 0}>
          báo lỗi chưa xử lý
        </Stat>
        <Stat value={s.zalo.queued}>tin Zalo đang chờ{s.zaloSource === 'off' ? ' (Zalo đang tắt)' : ''}</Stat>
        <Stat value={s.zalo.failed} bad={s.zalo.failed > 0}>
          tin Zalo gửi lỗi
        </Stat>
        <Stat value={failed} bad={failed > 0}>
          lần dịch vụ lỗi trên {calls} lần gọi, 24 giờ qua
        </Stat>
        <Stat value={s.recordings.soon}>bản ghi âm hết hạn trong 30 ngày, trên {s.recordings.total} bản</Stat>
      </ul>
      {(waiting || s.recordings.overdue > 0) && (
        <p className="error" role="status">
          Việc chạy theo giờ có thể đang dừng: {waiting ? `${s.zaloLate} tin Zalo chờ quá 2 giờ` : ''}
          {waiting && s.recordings.overdue > 0 ? ', ' : ''}
          {s.recordings.overdue > 0 ? `${s.recordings.overdue} bản ghi âm quá hạn chưa xóa` : ''}. Xem hướng dẫn vận hành "Giám sát hằng ngày".
        </p>
      )}
    </>
  );
}

/** `onOpenCode` mở bài mang mã này trong Kho Task; false khi không còn bài nào mang mã đó. */
export function MonitorPage({ api, nav, onOpenCode }: { api: Api; nav: Nav; onOpenCode: (code: string) => Promise<boolean> }) {
  const { data, error, reload } = useLoad(useCallback(() => api.monitor(), [api]));
  const tab = (Object.keys(TABS) as Tab[]).find((t) => t === nav.path[0]) ?? 'problems';
  /** Đổi thì danh sách đang mở tải lại. */
  const [round, setRound] = useState(0);
  return (
    <section>
      <div className="head">
        <h2>Giám sát</h2>
        <Button
          surface="desktop"
          tier="main"
          onClick={() => {
            reload();
            setRound((n) => n + 1);
          }}
        >
          Tải lại
        </Button>
      </div>
      {error && <LoadError text={error} onRetry={reload} />}
      {data ? <Summary s={data} /> : !error && <Loading />}
      <nav className="sub" aria-label="Phần của Giám sát">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} type="button" className={tab === t ? 'tab tab--on' : 'tab'} aria-current={tab === t ? 'page' : undefined} onClick={() => nav.go([t], undefined, true)}>
            {TABS[t]}
          </button>
        ))}
      </nav>
      {tab === 'problems' && <Problems key={round} api={api} onChanged={reload} onOpenCode={onOpenCode} />}
      {tab === 'zalo' && <ZaloLog key={round} api={api} />}
      {tab === 'services' && <ServiceLog key={round} api={api} />}
      {tab === 'recordings' && <DueList key={round} api={api} />}
      {tab === 'audit' && <AuditLog key={round} api={api} />}
    </section>
  );
}
