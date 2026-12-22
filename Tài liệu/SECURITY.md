# Chính sách bảo mật

GSEC6 xử lý dữ liệu của học sinh lớp 6–9 (11–15 tuổi): họ tên, lớp, bài làm, giọng đọc (khi phụ huynh đồng ý) và số điện thoại phụ huynh (khi đồng ý nhận tin Zalo). Dữ liệu của trẻ em được bảo vệ ở mức cao nhất của hệ thống.

## Báo lỗi bảo mật

Gửi mô tả lỗi, các bước tái hiện và ảnh hưởng cho chủ dự án **qua kênh riêng** (không mở issue công khai). Chúng tôi xác nhận trong 3 ngày làm việc và ưu tiên sửa lỗi lộ dữ liệu học sinh hoặc lộ đáp án.

## Các lớp bảo vệ (bản v2)

Cột "Trạng thái" cho biết lớp nào đã có mã (GĐ0, 2026-12-21) và lớp nào làm ở giai đoạn sau.

| Lớp | Biện pháp | Nơi xem | Trạng thái |
|---|---|---|---|
| Đáp án | App chỉ nhận bản công khai, lọc bằng lược đồ công khai (danh sách cho phép); luật phụ thuộc cấm `student` import phần riêng; `check-bundle-secrets` dò đáp án trong bản build học sinh; chấm ở máy chủ (ADR 0002) | `packages/content/src/private/toPublic.ts`, `.dependency-cruiser.cjs`, `tools/check-bundle-secrets.ts` | Có; chấm bài ở GĐ1 |
| Phân quyền | Mọi route khai báo qua `defineRoute` với một policy; test liệt kê route bảo đảm không route nào thiếu; không có quyền thì 401/403; quyền theo lớp của giáo viên ở một chỗ, sai thì 404 | `apps/api/src/policy/`, `apps/api/src/policy/classes.ts`, `apps/api/src/routes/define.ts` | Có; quyền theo lớp từ 0.5.0 |
| Mật khẩu | PBKDF2-SHA256 100.000 vòng, chuỗi lưu mang số vòng để băm lại (ADR 0003); Giáo viên/Admin ≥ 12 ký tự, chặn mật khẩu phổ biến | `apps/api/src/security/password.ts` | Có |
| Khóa đăng nhập | 5 lần sai/15 phút theo tên, 100 lần/15 phút theo IP, mã lớp sai 5 lần khóa 15 phút; bộ đếm ở Durable Objects | `apps/api/src/security/limiter.ts` | Có bộ đếm; nối vào đăng nhập ở GĐ1 |
| Phiên | Token 256 bit, D1 chỉ lưu SHA-256; cookie HttpOnly, SameSite=Lax, Secure, tiền tố `__Host-` ngoài dev; hết hạn khi rảnh theo vai trò | `apps/api/src/security/session.ts` | Có khối; dùng ở GĐ1 |
| Trình duyệt | CSP chặt, `nosniff`, chống nhúng khung, HSTS (ngoài dev), Referrer-Policy, Permissions-Policy; kiểm `Origin` cho mọi yêu cầu ghi | `apps/api/src/security/headers.ts`, `origin.ts`, `apps/*/public/_headers` | Có |
| Dữ liệu vào | Zod kiểm mọi thân JSON, giới hạn 64 KB (route nhận cả một bài: 512 KB, chỉ Admin); lỗi chỉ báo tên trường, không lặp giá trị | `apps/api/src/security/validate.ts` | Có |
| Dữ liệu cá nhân | SĐT phụ huynh và bí mật TOTP mã hóa `enc:v1:` AES-256-GCM; ngoài dev thiếu `DATA_KEY` là lỗi (ADR 0004); log lỗi không có dữ liệu cá nhân; AI chỉ nhận mã ẩn danh, họ tên trong bài làm bị che | `apps/api/src/security/fieldCrypto.ts`, `errors.ts`, `packages/adapters/src/mask.ts` | Có |
| Nhật ký | `audit_log` cho thao tác Admin và mọi lần nghe ghi âm; Admin xem ở màn Giám sát | `apps/api/src/domain/audit.ts`, `monitor.ts` | Có; màn xem đã viết ở 0.5.3, chưa kiểm tra |
| Cấu hình | Chỉ chọn nguồn và hạn mức có trần, không nhập hay trả khóa dịch vụ; chữ sửa giữ đủ biến, chỉ thẻ `<b>` | `apps/api/src/domain/settings.ts`, `packages/content/src/private/formLayer.ts` | Đã viết ở 0.5.3, chưa kiểm tra |
| Gọi dịch vụ ngoài | Chỉ `packages/adapters` được gọi mạng; app giao diện chỉ gọi API cùng nguồn qua `apiClient.ts` (luật ESLint) | `eslint.config.js` | Có luật và adapter Giả lập (0.4.0); Azure, Claude ở bước 3.16, 3.17 |
| Âm thanh | Kiểm đầu tệp WAV, tối đa 2,2 MB và 60 giây; hạn mức thời lượng mỗi ngày; chỉ lưu khi phụ huynh đồng ý, bản cuối của mỗi câu, tối đa 1 năm; nghe qua API có kiểm quyền và nhật ký | `apps/api/src/security/wav.ts`, `apps/api/src/routes/speech.ts`, `apps/api/src/domain/recordings.ts` | Có; lưu và nghe từ 0.5.1 (chưa kiểm tra) |
| Audio bài nghe | Chỉ Admin tải lên; nhận loại theo byte đầu tệp (MP3, M4A, WAV), tối đa 10 MB; học sinh chỉ mở được tệp của bản đã xuất bản | `apps/api/src/security/audioFile.ts`, `apps/api/src/domain/audioAssets.ts` | Đã viết ở 0.5.2, chưa kiểm tra |
| Chuỗi cung ứng | Lockfile; chỉ `esbuild`, `workerd` được chạy bước build khi cài; `pnpm audit`; quét bí mật (gitleaks) ở CI | `pnpm-workspace.yaml`, `.github/workflows/ci.yml` | Có; CI chỉ chạy tay [Chốt 2026-12-22] |

## Bí mật và cấu hình

Khóa Azure, Claude, Zalo và `DATA_KEY` chỉ đặt bằng `wrangler secret put`, không ghi vào kho mã (`.dev.vars` nằm trong `.gitignore`). Quy trình xoay khóa: `docs/runbooks/xoay-khoa-bi-mat.md`.

## Rủi ro còn lại đã biết

Xem `docs/security/mo-hinh-moi-de-doa.md` (mục "Rủi ro dư") và các ADR trong `docs/adr/`.
