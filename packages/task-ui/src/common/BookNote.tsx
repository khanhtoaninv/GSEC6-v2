// Lời nhắc mở sách của bài gõ đáp án, từ lần sửa thứ 3 (Spec 7.2).
import { tx, type Texts } from './text';

export function BookNote({ texts }: { texts: Texts }) {
  return (
    <div className="t-book">
      <p>{tx(texts, 'common.book')}</p>
      <p className="g-vi" lang="vi">
        {tx(texts, 'common.bookVi')}
      </p>
    </div>
  );
}
