# ADR 0004 — Mã hóa trường nhạy cảm bằng AES-GCM với `DATA_KEY`

**Trạng thái:** chốt (2026-12-17). **Quyết định:** SĐT phụ huynh và bí mật TOTP lưu dạng `enc:v1:<iv>:<bản mã>` (AES-256-GCM, IV ngẫu nhiên 96 bit mỗi lần). Khóa là secret `DATA_KEY` (32 byte, base64). Ngoài `dev`, thiếu khóa là lỗi cấu hình (không âm thầm hạ cấp). Giá trị cũ không có tiền tố vẫn đọc được và được mã hóa ở lần ghi kế tiếp.

**Không mã hóa:** họ tên, lớp, bài làm (cần tìm kiếm, tổng hợp; được bảo vệ bằng phân quyền).

**Xoay khóa:** tiền tố `v1` để sau này thêm `v2`; xem `docs/runbooks/xoay-khoa-bi-mat.md`.
