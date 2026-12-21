# Runbook — Sự cố gửi Zalo

1. Admin → **Giám sát**: xem tỉ lệ lỗi 24 giờ của adapter `zalo` và danh sách tin `failed`/`queued`.
2. Lỗi mã token hết hạn: đặt lại `ZALO_ACCESS_TOKEN` (`wrangler secret put ZALO_ACCESS_TOKEN --env production`). Tin `queued` tự gửi lại ở lần cron 10 phút kế tiếp (lùi dần 1p/5p/30p/2h, tối đa 5 lần).
3. Lỗi mẫu tin (`ZALO_TEMPLATE_ID`) hoặc OA chưa duyệt: chuyển nguồn Zalo về **Giả lập** ở Cấu hình để dừng gửi thật; tin vẫn ghi nhật ký.
4. Gửi lại một tin: nút **Gửi lại** ở Giám sát (chỉ khi nguồn là thật).
5. Phụ huynh báo nhận trùng: kiểm `dedupe_key` của tin (mỗi Lesson hoàn thành chỉ một tin); báo kỹ thuật kèm mã tin.
6. Phụ huynh yêu cầu ngừng nhận: Admin → Tài khoản → Hồ sơ học sinh → bỏ tick đồng ý Zalo (ghi lại thời điểm).
