# Runbook — Sự cố gửi Zalo

Hàng đợi là bảng `notification` (mỗi Lesson của mỗi học sinh một dòng). Việc nền chạy ở phút 7 mỗi giờ. Bản 0.5.1 chỉ có nguồn **Giả lập** (`source = simulated`: ghi nhật ký, không gửi gì) và **tắt**.

1. Xem tình trạng: tới khi có màn Giám sát (4D), đọc bảng `notification`: `status`, `attempts`, `error`, `next_at`. Dòng không có tên học sinh hay số điện thoại.
2. Tin lỗi tự gửi lại sau khoảng 1, 2, 4, 8 giờ, tối đa 5 lần, rồi thành `failed`.
3. Dừng gửi ngay: đặt nguồn Zalo thành `off` (máy dev: `pnpm services zalo=off`). Hàng đợi giữ nguyên, không tính là lần lỗi; bật lại thì gửi tiếp.
4. Lỗi mã token hết hạn (khi có Zalo thật, 3B): đặt lại `ZALO_ACCESS_TOKEN` bằng `wrangler secret put ZALO_ACCESS_TOKEN --env production`.
5. Phụ huynh báo nhận trùng: kiểm `dedupe_key`; báo kỹ thuật kèm `id` của tin (chính là mã gửi cho Zalo).
6. Phụ huynh yêu cầu ngừng nhận: Admin → Tài khoản → Sửa hồ sơ → bỏ đánh dấu "Phụ huynh đồng ý nhận tin Zalo". Tin đang chờ thành `cancelled` ở lượt chạy kế tiếp.
7. Chạy thử việc nền ở máy dev: mở `pnpm dev`, rồi gọi `curl http://localhost:8791/__scheduled`.
