# Runbook — Xoay khóa bí mật

| Khóa | Khi nào xoay | Cách xoay | Ảnh hưởng |
|---|---|---|---|
| `ANTHROPIC_API_KEY`, `AZURE_SPEECH_KEY`, `ZALO_ACCESS_TOKEN` | 6 tháng, hoặc khi nghi lộ | Tạo khóa mới ở nhà cung cấp → `wrangler secret put <TÊN> --env production` → thu hồi khóa cũ | Không gián đoạn |
| `DATA_KEY` | Khi nghi lộ | Xem bên dưới | Phải giải mã lại dữ liệu |

## Xoay `DATA_KEY`
1. Sinh khóa mới: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
2. Sao lưu D1 (xem `khoi-phuc-d1.md`).
3. Chạy một lần (script tạm, không commit) đọc từng `student_profile.parent_phone` và `user.totp_secret`, giải mã bằng khóa cũ, mã hóa bằng khóa mới, ghi lại; sau đó `wrangler secret put DATA_KEY`.
4. Thử: Admin → Tài khoản → số điện thoại hiển thị đúng; một Giáo viên có TOTP đăng nhập được.
5. Hủy khóa cũ an toàn. Định dạng `enc:v1:` đủ để thêm `enc:v2:` nếu cần chạy hai khóa song song.

## Nghi lộ khóa Cloudflare/GitHub
Thu hồi token ngay, tạo token mới có quyền tối thiểu, kiểm `audit_log` và nhật ký triển khai trong khoảng thời gian nghi ngờ.
