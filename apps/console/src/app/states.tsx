// Ba trạng thái của một danh sách khi chưa có dòng nào để hiện: đang tải, tải lỗi, không khớp bộ lọc.
import { Button } from '@gsec/ui';
import { UI } from './ui';

export const Loading = () => <p className="muted">{UI.loading}</p>;

export function LoadError({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="empty" role="alert">
      <p className="error">{text}</p>
      <Button surface="desktop" tier="sm" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  );
}

export function NoMatch({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <div className="empty">
      <p className="muted">{text}</p>
      <Button surface="desktop" tier="sm" onClick={onClear}>
        Xóa bộ lọc
      </Button>
    </div>
  );
}
