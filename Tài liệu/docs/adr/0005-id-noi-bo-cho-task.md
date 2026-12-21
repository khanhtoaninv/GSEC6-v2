# ADR 0005 — Task có ID nội bộ cố định; Task ID (mã 5 số) chỉ là thuộc tính

**Trạng thái:** chốt (2026-12-21, Kế hoạch v2 mục 1 K2).

**Bối cảnh:** Spec T7 (điều chỉnh 2026-12-17) và 13.1c cho Admin đổi Task ID của mọi mã, kể cả mã đã xuất bản hoặc đã có lượt làm. Ở v1, mã 5 số được dùng làm chỗ trỏ của nhiều bảng, nên mỗi lần đổi phải dời theo mọi phiên bản, liên kết `saveFor`/`from`, lượt làm, audio, nội dung lưu cho mã nhận, nhật ký AI, nguồn audio trong Cấu hình. Thao tác nhiều bảng dễ sót (v1 còn lỗi "báo cáo đã sinh giữ mã cũ sau khi đổi Task ID").

**Quyết định:**
- Bảng `task` có `id` nội bộ (chuỗi ngẫu nhiên, không đổi suốt đời Task). `code` (mã 5 số) là cột duy nhất (kể cả bài lưu trữ) cùng bốn cột tách `grade`, `unit`, `lesson`, `task_no`.
- Mọi khóa ngoại và mọi tham chiếu trong dữ liệu (kể cả `saveFor`/`from` trong JSON nội dung, nguồn audio trong Cấu hình, `stored_content`, `ai_log`, báo cáo) trỏ `task.id`. Giao diện hiện `code` lúc hiển thị.
- Đổi Task ID là **một giao dịch**: cập nhật `code` và bốn cột tách, ghi `audit_log` (mã cũ → mã mới, người đổi). Không phải dời dữ liệu nào khác.
- Mã báo cáo (`G UU L 0`, `G UU 0 0`) tính từ khối/Unit/Lesson tại lúc xem, không lưu cứng.

**Không đổi:** hành vi Admin và học sinh thấy vẫn đúng Spec T7, 13.1c, 13.3 (kiểm mã hợp lệ và chưa có, hộp xác nhận nêu ảnh hưởng, Kho Task và keypad xếp theo Task ID). Học sinh nhập mã cũ sau khi đổi thì như nhập mã chưa có.

**Hệ quả:** API và tệp xuất cho người ngoài (CSV) dùng `code`; API nội bộ của Admin nhận `id` để sửa, `code` để tìm. Tệp nội dung nạp ban đầu (`content/gsec6-u1/*.json`) vẫn viết liên kết bằng mã 5 số; script nạp đổi sang `id`.
