# Runbook — Sự cố gửi Zalo

Hàng đợi là bảng `notification` (mỗi Lesson của mỗi học sinh một dòng). Việc nền chạy ở phút 7 mỗi giờ. Tới bản 0.5.3 chỉ có nguồn **Giả lập** (`source = simulated`: ghi nhật ký, không gửi gì) và **tắt**.

1. Xem tình trạng: Console → Giám sát → **Tin Zalo**, lọc "Gửi lỗi" hoặc "Đang chờ"; cột Ghi chú nêu lý do. Màn này không hiện nội dung tin hay số điện thoại.
2. Tin lỗi tự gửi lại sau khoảng 1, 2, 4, 8 giờ, tối đa 5 lần, rồi thành `failed`.
3. Dừng gửi ngay: Console → Cấu hình → Nguồn dịch vụ → Tin Zalo cho phụ huynh → **Tắt**. Hàng đợi giữ nguyên, không tính là lần lỗi; bật lại thì gửi tiếp.
4. Lỗi mã token hết hạn (khi có Zalo thật, 3B): đặt lại `ZALO_ACCESS_TOKEN` bằng `wrangler secret put ZALO_ACCESS_TOKEN --env production`.
5. Phụ huynh báo nhận trùng: kỹ thuật kiểm `dedupe_key` trong bảng `notification`; báo kỹ thuật kèm `id` của tin (chính là mã gửi cho Zalo).
6. Phụ huynh yêu cầu ngừng nhận: Admin → Tài khoản → Sửa hồ sơ → bỏ đánh dấu "Phụ huynh đồng ý nhận tin Zalo". Tin đang chờ thành `cancelled` ở lượt chạy kế tiếp.
7. Chạy thử việc nền ở máy dev: mở `pnpm dev`, rồi gọi `curl http://localhost:8791/__scheduled`.
8. Đổi chữ trong tin: Cấu hình → **Tin Zalo**. Khung tin và số ô do Zalo duyệt; đổi khung thì phải gửi duyệt lại ở Zalo.
