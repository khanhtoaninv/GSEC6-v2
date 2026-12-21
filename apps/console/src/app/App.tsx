// Khung Console (GĐ0).
import { FORM_DEFS } from '@gsec/content';
import { useHealth, type ApiState } from './useHealth';

/** Chữ giao diện console (cố định, gom theo tính năng — Kế hoạch v2 mục 7.3). */
const UI = {
  title: 'GSEC Console',
  subtitle: 'Giáo viên và Admin',
  checking: 'Đang kiểm tra máy chủ…',
  ok: (env: string) => `Máy chủ đang chạy (môi trường ${env}).`,
  down: 'Chưa kết nối được máy chủ. Chạy `pnpm dev` rồi tải lại trang.',
  forms: 'Task Form đã khai báo',
};

export function apiLine(state: ApiState): string {
  if (state.kind === 'checking') return UI.checking;
  if (state.kind === 'down') return UI.down;
  return UI.ok(state.env);
}

/** Khung console (GĐ0): trạng thái máy chủ và danh sách 14 Task Form. Đăng nhập làm ở GĐ1. */
export function Shell({ state }: { state: ApiState }) {
  return (
    <div className="page">
      <header>
        <h1>{UI.title}</h1>
        <p className="muted">{UI.subtitle}</p>
      </header>
      <p role="status" className={state.kind === 'down' ? 'warn' : 'muted'}>
        {apiLine(state)}
      </p>
      <section>
        <h2>
          {UI.forms} ({FORM_DEFS.length})
        </h2>
        <table>
          <tbody>
            {FORM_DEFS.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td>
                  <code>{d.id}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function App() {
  return <Shell state={useHealth()} />;
}
