# GSEC6 — Global Success English Coach (bản v2, thư mục `GSEC6-v2`)

Sách in + mã bài 5 số `G UU L T` + App AI. Nội dung ban đầu: lớp 6, Unit 1, 47 mã (`60111`–`60186`); App tổ chức theo Khối 6–9 → Unit → Lesson → Task. Người dùng nói tiếng Việt: **luôn trả lời bằng tiếng Việt**.

**Đọc trước khi làm gì** (tài liệu nằm trong `Tài liệu/`): `BẮT ĐẦU TỪ ĐÂY.md` (bàn giao, việc còn lại), `Kế hoạch dựng app v2.md` (kế hoạch hiện hành: kiến trúc, cây thư mục, giai đoạn, ngưỡng chất lượng, bảo mật, bảng tiến độ), rồi `docs/Spec v2.md` (đặc tả chuẩn). `Kế hoạch dựng app.md` là kế hoạch và nhật ký của bản v1, chỉ tham chiếu. Chỉ cập nhật bảng tiến độ trong kế hoạch v2 khi người dùng nói "đóng phiên" (cập nhật việc đã làm + nêu việc tồn đọng). Chỉ viết mã, commit/push, chạy test khi được lệnh; nếu phải mở nhánh git thì dùng nhánh cố định `khanhtoan`.

Quy tắc:
- Thứ tự ưu tiên: Kế hoạch v2 (cách dựng) > Spec v2 (hành vi sản phẩm là chuẩn) > `docs/Tiêu chuẩn tương tác và giao diện.md` (chỗ Spec chưa chi tiết; trong tệp này mục ghi sau thay mục ghi trước) > Kế hoạch v1. Các thư mục `Phác thảo …` (nếu có) và `Tài liệu/Bài mẫu HTML/` là mẫu hành vi và giao diện, **chỉ để tham khảo**: không chép mã, mã sản phẩm không import hay đọc từ đó.
- Nội dung 47 mã ban đầu lấy từ `GSEC6-U1.pdf` (`Tài liệu/Bài mẫu HTML/`); dữ liệu nào không có trong PDF là **giả định**, phải gắn cờ `provisional`.
- App không thay sách, chỉ bổ trợ. Không có nút Show answer ở bất kỳ bài nào. Bài mở chỉ hiện nhãn, không điểm.
- Nút học sinh 44/32/64; nút Admin và Giáo viên 36/28, nút chính tím #8B0450. Hỏi trước khi đổi quy chuẩn.
- Tổ chức mã (Kế hoạch v2 mục 2–3): hai app giao diện `student` và `console` (giáo viên + Admin), API chia theo thực thể, quyền chỉ trong `policy/`, thư mục theo tính năng; `student` không import `grading` hay đáp án; Task có id nội bộ, mã 5 số chỉ là thuộc tính (ADR 0005).
- Ngưỡng chất lượng ở Kế hoạch v2 mục 6 (không cảnh báo lint, tệp ≤ 450 dòng, độ phủ, luật phụ thuộc) là điều kiện "xong", không phải nợ để sau.
- Ghi quyết định chốt vào Spec v2 với nhãn **[Chốt ngày]**; quyết định kiến trúc ghi ADR ở `docs/adr/`; không tự thêm tính năng ngoài Spec.
- Khóa (Azure, Claude, Zalo, `DATA_KEY`) chỉ đặt bằng `wrangler secret put`, không bao giờ vào kho mã (`.dev.vars` nằm trong `.gitignore`).
- Không đưa tên, email người dùng vào dịch vụ bên ngoài.
- Lệnh kiểm tra: `pnpm run check` (Mức 2); chỉ chạy khi được lệnh hoặc khi kế hoạch con đã duyệt ghi rõ. Mã sản phẩm ở `apps/`, `packages/`, `tools/`, `content/`; không đặt mã trong `Tài liệu/`.
