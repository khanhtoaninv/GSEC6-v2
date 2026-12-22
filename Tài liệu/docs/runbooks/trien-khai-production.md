# Runbook — Triển khai production (danh sách kiểm)

- [ ] D1/R2 production đã tạo; `database_id` thật trong `apps/api/wrangler.toml`.
- [ ] Secret đã đặt: `DATA_KEY`, `ANTHROPIC_API_KEY`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `ZALO_ACCESS_TOKEN`, `ZALO_TEMPLATE_ID`.
- [ ] Hai hostname Pages (`hs.`, `gv.`) và **hai route Worker** `hs.<miền>/api/*`, `gv.<miền>/api/*` (ADR 0001); `ALLOWED_ORIGINS` để trống.
- [ ] `ENV=production`, `ALLOW_PROVISIONAL=false`, `REQUIRE_ADMIN_TOTP=true` (đã mặc định trong `wrangler.toml`).
- [ ] Admin đầu tiên tạo bằng công cụ dòng lệnh cục bộ rồi bật TOTP ở lần đăng nhập đầu.
- [ ] `pnpm content:check` không còn mã `provisional` bị chặn.
- [ ] Rate limit/WAF của Cloudflare bật cho `/api/auth/login` (lớp ngoài, bổ sung cho giới hạn trong mã).
- [ ] Đánh giá pháp lý dữ liệu trẻ em và biểu mẫu đồng ý của phụ huynh đã duyệt.
- [ ] Triển khai `apps/api` trước, rồi `apps/jobs` (việc nền theo giờ, ADR 0006); xem nhật ký Worker `gsec-jobs-production` có dòng `hourly` sau phút 7.
- [ ] Chạy migration trước khi triển khai mã: `wrangler d1 migrations apply DB --remote --env production` (sao lưu D1 trước, xem `khoi-phuc-d1.md`).
- [ ] Console → Cấu hình: nguồn dịch vụ và hạn mức đúng như dự định (mặc định là Giả lập, App chạy được nhưng không chấm thật).
- [ ] Console → Giám sát sau 1 giờ: không có dòng đỏ "Việc chạy theo giờ có thể đang dừng".
- [ ] Sau triển khai: `GET /api/health`, kiểm header (`curl -I https://hs.<miền>/` có CSP), đăng nhập thử cả ba vai trò.
