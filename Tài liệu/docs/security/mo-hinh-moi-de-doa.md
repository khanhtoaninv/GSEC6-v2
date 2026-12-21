# Mô hình mối đe dọa

Phạm vi: Worker API (Hono + D1 + R2), hai app giao diện (Pages), dịch vụ ngoài (Azure Speech, Claude, Zalo ZNS). Phương pháp: STRIDE rút gọn theo từng tài sản.

## Tài sản cần bảo vệ

1. Đáp án và nội dung chưa xuất bản (giá trị sư phạm, chống gian lận), gồm cả Task do Admin tự soạn và nháp Task Form.
2. Dữ liệu học sinh: họ tên, lớp, bài làm, ghi âm giọng nói, SĐT phụ huynh.
3. Tài khoản Giáo viên/Admin (quyền xem dữ liệu nhiều học sinh, sửa nội dung).
4. Khóa dịch vụ ngoài và `DATA_KEY`.

## Mối đe dọa và biện pháp

| # | Mối đe dọa | Biện pháp | Kiểm thử |
|---|---|---|---|
| T1 | Dò mật khẩu hàng loạt | Khóa 5 lần sai/15 phút theo tên; 100 lần/15 phút theo IP; khóa cả tên không tồn tại; băm giả cân thời gian | `security.test.ts` |
| T2 | Chiếm phiên (đánh cắp cookie) | HttpOnly, Secure, SameSite=Lax; token băm trong D1; hết hạn theo vai trò; hết phiên khi nhàn rỗi 8 giờ (Giáo viên/Admin); đổi mật khẩu xóa phiên khác; đăng xuất mọi máy | `security.test.ts`, `auth.test.ts` |
| T3 | CSRF | SameSite=Lax + kiểm `Origin` + cùng nguồn (ADR 0001) | `security.test.ts` |
| T4 | XSS | Không dùng `innerHTML`; CSP `script-src 'self'`; React escape mặc định | e2e (axe/headers) |
| T5 | Học sinh lấy đáp án | Chấm ở máy chủ; bản công khai không có đáp án; luật phụ thuộc; không có nút Show answer | `content.test.ts`, e2e |
| T6 | Học sinh xem bài của bạn / giáo viên xem lớp khác | `policy/` + kiểm quyền theo dữ liệu, trả 404 không lộ mã | `attempts.test.ts`, `console-api.test.ts` |
| T7 | Tải lên độc hại (HTML đội lốt audio, tệp khổng lồ) | Kiểm byte đầu, giới hạn cỡ theo luồng, giới hạn tần suất, phục vụ với Content-Type cố định + `nosniff` | `security.test.ts` |
| T8 | Lộ dữ liệu cá nhân qua nhà cung cấp AI | AI chỉ nhận mã ẩn danh; không gửi tên/SĐT | `adapters.test.ts` |
| T9 | Lộ cơ sở dữ liệu | SĐT và bí mật TOTP mã hóa; mật khẩu băm PBKDF2; token phiên băm | `security.test.ts` |
| T10 | Lạm dụng chi phí AI/STT | Hạn mức mỗi ngày (Cấu hình) + giới hạn theo phút | `adapters.test.ts`, `security.test.ts` |
| T11 | Dò tên tài khoản học sinh bằng lời mời | Mỗi giáo viên tối đa 30 lời mời/giờ; có nhật ký | `console-api.test.ts` |
| T12 | Sao chép/chiếm Admin | TOTP bắt buộc ở production; mật khẩu tối thiểu 12 ký tự; nhật ký mọi thao tác quản trị | `security.test.ts` |
| T14 | Admin (hoặc phiên Admin bị chiếm) tạo, sửa, đổi Task ID hoặc xóa Task làm hỏng nội dung đang dùng, mất lượt làm, hay đưa nội dung chưa duyệt tới học sinh | Chỉ Admin (`policy/`); máy chủ kiểm lược đồ, mã khớp dạng, lỗi cấu trúc trước khi lưu; xuất bản qua kiểm tra 13.3 (chỗ trống, lời sửa AI nháp, dữ liệu giả định ở production); nhật ký mọi thao tác (`task.*`, `unit.update`); xóa hẳn chỉ khi chưa có lượt làm, còn lại chỉ ẩn; đổi Task ID chuyển lượt làm và liên kết trong một lần (v2: chỉ sửa `code` vì mọi chỗ trỏ id nội bộ, ADR 0005), có hộp xác nhận; lượt làm ghim phiên bản bài và phiên bản Task Form nên thay đổi không làm hỏng lượt đang làm | `task-lifecycle.test.ts`, `kho-task.test.ts`, `publishing.test.ts` |
| T15 | Giáo viên đổi khối của lớp để học sinh thấy nội dung khác khối | Chỉ người có quyền với lớp (giáo viên của lớp, Admin) đổi, có hộp xác nhận và nhật ký `class.grade`; mã nào cũng mở được nên đổi khối chỉ đổi chip Lesson và mã kế tiếp, không lộ nội dung chưa xuất bản | `task-lifecycle.test.ts` |
| T13 | Lỗ hổng phụ thuộc | Audit + Dependabot + lockfile đóng băng + chính sách chuỗi cung ứng của pnpm | CI |

## Rủi ro dư (đã chấp nhận, có theo dõi)

- **PBKDF2 chỉ 100.000 vòng** (trần của WebCrypto trên Workers): yếu hơn khuyến nghị hiện đại nếu D1 bị lộ. Bù bằng mật khẩu dài cho nhân sự, giới hạn đăng nhập và mã hóa; ADR 0003.
- **Mất `DATA_KEY`** thì không giải mã được SĐT/TOTP: giữ bản sao ngoài Cloudflare; xem runbook xoay khóa.
- **IP sau NAT trường học**: giới hạn theo IP đặt cao (100) để một lớp không khóa nhau; kẻ tấn công vẫn bị giới hạn theo tên.
- **Chưa có pen-test độc lập** và chưa đánh giá pháp lý về dữ liệu trẻ em (cần làm trước pilot).
- **Chưa có cảnh báo tự động** (Sentry/Logpush): log JSON có cấu trúc đã sẵn sàng để nối vào.
