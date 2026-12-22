# ADR 0006 — Việc nền ở `apps/jobs` gọi vào API, không tự đọc cơ sở dữ liệu

**Trạng thái:** đã chốt 2026-12-22 (đề xuất ở GĐ4 phần 4B, chủ dự án duyệt).

**Bối cảnh:** Kế hoạch v2 mục 12.4.3 (Q7) đặt việc nền ở `apps/jobs`, chạy theo giờ: xóa ghi âm quá hạn, gửi tin Zalo. Các việc này cần D1, R2, `DATA_KEY` (giải mã SĐT phụ huynh) và mã nghiệp vụ nằm trong `apps/api`, trong khi luật phụ thuộc 3 cấm hai app import nhau.

**Quyết định:**
- `apps/jobs` chỉ có đồng hồ (Cron phút 7 mỗi giờ) và một service binding tới cửa nội bộ `Jobs` của Worker API. Mã việc nền nằm ở `apps/api/src/domain/jobs.ts`.
- `Jobs` là `WorkerEntrypoint` có tên: chỉ Worker cùng tài khoản gọi được qua binding, không có đường dẫn HTTP nào từ Internet.

**Vì sao không:** chép mã hay tách gói `packages/db` thì có hai Worker cùng giữ `DATA_KEY` và cùng ghi D1; thêm route HTTP nội bộ thì phải tự bảo vệ bằng một bí mật nữa.

**Hệ quả:** triển khai API trước, `apps/jobs` sau. Việc nặng (hàng nghìn tin) sẽ chạm giới hạn của một lần gọi; khi đó chuyển sang Cloudflare Queues như Q7 đã ghi.
