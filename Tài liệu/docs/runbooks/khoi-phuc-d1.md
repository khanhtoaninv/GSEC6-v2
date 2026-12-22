# Runbook — Sao lưu và khôi phục D1

**Khi nào dùng:** mất/hỏng dữ liệu, xóa nhầm, nghi ngờ bị phá hoại.

## Sao lưu
- D1 có **Time Travel** (khôi phục về bất kỳ thời điểm trong 30 ngày gần nhất). Không cần chuẩn bị trước.
- Sao lưu thủ công trước mỗi đợt thay đổi lớn: `pnpm --filter @gsec/api exec wrangler d1 export DB --remote --env production --output backup-YYYYMMDD.sql`. Cất bản này ngoài Cloudflare (mã hóa), vì trong đó có hàng `enc:v1:` cần `DATA_KEY` để đọc.
- R2 (ghi âm, audio bài): bật versioning/lifecycle ở bucket; ghi âm tự xóa sau 365 ngày theo việc nền mỗi giờ.

## Khôi phục bằng Time Travel
1. Xem thời điểm tốt cuối cùng (giờ UTC): `wrangler d1 time-travel info DB --env production`.
2. Khôi phục: `wrangler d1 time-travel restore DB --timestamp=<ISO> --env production` (ghi lại **bookmark hiện tại** in ra để quay lại được).
3. Kiểm tra: `GET /api/health`, đăng nhập Admin, mở Giám sát, đếm tài khoản/bài làm.
4. Ghi vào nhật ký sự cố: thời điểm, lý do, bookmark.

## Khôi phục từ tệp .sql (thảm họa)
1. Tạo D1 mới, cập nhật `database_id` trong `wrangler.toml`.
2. `wrangler d1 migrations apply DB --remote --env production` rồi `wrangler d1 execute DB --remote --env production --file backup.sql` (bỏ các lệnh `CREATE TABLE` trùng nếu cần).
3. Đặt lại secret `DATA_KEY` **đúng như cũ**. Sai khóa thì SĐT/TOTP không đọc được (Zalo bỏ qua; TOTP phải thiết lập lại).

## Thử khôi phục (diễn tập hằng quý)
Khôi phục một bản xuất vào D1 cục bộ: `pnpm --filter @gsec/api exec wrangler d1 execute DB --local --file backup.sql` rồi `pnpm test` không cần; chỉ cần đăng nhập thử bằng một tài khoản và mở một bài.
