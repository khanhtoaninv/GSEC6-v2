# Bản đồ mã nguồn

Tệp sinh tự động bằng `pnpm codemap` từ chú thích đầu mỗi tệp. Không sửa tay. Bản v2 (thay bản sinh từ mã v1).

## App và API (`apps/`)

| Tệp | Mô tả |
|---|---|
| `apps/api/drizzle.config.ts` | Cấu hình drizzle-kit: sinh migration SQL từ lược đồ (pnpm --filter @gsec/api db:generate). |
| `apps/api/src/app.ts` | Dựng app Hono của API: lớp chặn chung và các nhóm route. |
| `apps/api/src/db/schema/accounts.ts` | Tài khoản (Spec 14.2). Mật khẩu băm PBKDF2 (ADR 0003); bí mật TOTP mã hóa `enc:v1:` (ADR 0004). |
| `apps/api/src/db/schema/common.ts` | Id nội bộ: chuỗi ngẫu nhiên, không lộ thứ tự (Kế hoạch v2 mục 5). |
| `apps/api/src/db/schema/content.ts` | Unit (Spec 3.2a): tự có khi có Task đầu tiên; tên và ghi chú cho AI tùy chọn. |
| `apps/api/src/db/schema/index.ts` | Lược đồ D1 đầy đủ (Kế hoạch v2 mục 5; Spec 14.2): 22 bảng, mọi khóa ngoại trỏ id. |
| `apps/api/src/db/schema/learning.ts` | Một lượt làm: ghim phiên bản bài và phiên bản Task Form (Spec 14.3). |
| `apps/api/src/db/schema/ops.ts` | Bảng vận hành: thông báo Zalo, nhật ký AI, nhật ký thao tác. |
| `apps/api/src/domain/audit.ts` | Ghi nhật ký thao tác (audit_log). |
| `apps/api/src/domain/links.ts` | Nội dung lưu trong `task_version.content` (ADR 0005): là tệp nội dung bỏ `code`, |
| `apps/api/src/domain/seed.ts` | Dựng dòng D1 từ tệp nội dung cho lệnh nạp (pnpm seed). |
| `apps/api/src/domain/tasks.ts` | Nghiệp vụ Task: đổi Task ID, đọc bài thành tệp nội dung. |
| `apps/api/src/env.ts` | Kiểu binding của Worker và biến theo yêu cầu. |
| `apps/api/src/policy/index.ts` | Quyền chỉ khai báo ở đây (Kế hoạch v2 mục 2.2, luật 4). Mỗi route phải gắn đúng một policy; |
| `apps/api/src/routes/define.ts` | Khai báo route kèm policy bắt buộc. |
| `apps/api/src/routes/health.ts` | Kiểm tra sống; không trả thông tin nội bộ ngoài tên môi trường. |
| `apps/api/src/security/encoding.ts` | Mã hóa base64 / base64url và so sánh hằng thời gian, dùng WebCrypto (chạy trên Workers). |
| `apps/api/src/security/errors.ts` | Mã lỗi trả cho app; không bao giờ kèm dữ liệu người dùng hay chi tiết nội bộ. |
| `apps/api/src/security/fieldCrypto.ts` | Mã hóa trường nhạy cảm (ADR 0004): `enc:v1:<iv>:<bản mã>`, AES-256-GCM, IV 96 bit ngẫu nhiên. |
| `apps/api/src/security/headers.ts` | Tiêu đề bảo mật cho mọi trả lời của API (Kế hoạch v2 mục 8.1). API chỉ trả JSON nên CSP chặn hết. |
| `apps/api/src/security/limiter.ts` | Bộ đếm giới hạn ở Durable Objects (Spec 14.1: không dùng KV vì KV không nhất quán tức thời). |
| `apps/api/src/security/origin.ts` | Kiểm Origin cho yêu cầu ghi (chống CSRF). |
| `apps/api/src/security/password.ts` | Băm mật khẩu PBKDF2-SHA256 (ADR 0003). Định dạng lưu mang số vòng để băm lại sau: |
| `apps/api/src/security/session.ts` | Token phiên 256 bit (Kế hoạch v2 mục 8.1); chỉ lưu băm SHA-256 trong D1. |
| `apps/api/src/security/validate.ts` | Kiểm thân yêu cầu JSON bằng Zod. |
| `apps/api/src/worker.ts` | Điểm vào Worker: app API và Durable Object Limiter. |
| `apps/api/test/helpers/d1.ts` | D1 thật chạy trong workerd (qua wrangler, đọc chính wrangler.toml, môi trường dev), |
| `apps/console/src/app/App.tsx` | Khung Console (GĐ0). |
| `apps/console/src/app/apiClient.ts` | Nơi duy nhất của app gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint). |
| `apps/console/src/app/useHealth.ts` | Trạng thái API khi mở app. |
| `apps/console/src/main.tsx` | Điểm vào Console (Giáo viên + Admin). |
| `apps/console/vite.config.ts` | Console (Giáo viên + Admin): gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev. |
| `apps/student/src/app/App.tsx` | Khung App học sinh (GĐ0). |
| `apps/student/src/app/apiClient.ts` | Nơi duy nhất của app gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint). |
| `apps/student/src/app/useHealth.ts` | Trạng thái API khi mở app. |
| `apps/student/src/main.tsx` | Điểm vào App học sinh. |
| `apps/student/vite.config.ts` | App học sinh: gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev. |

## Gói dùng chung (`packages/`)

| Tệp | Mô tả |
|---|---|
| `packages/codes/src/code.ts` | Mã bài 5 chữ số `G UU L T` (Spec 3.1): khối · Unit (2 số) · Lesson · Task. |
| `packages/codes/src/index.ts` | Phân tích và ghép mã bài, mã báo cáo. |
| `packages/codes/src/shortCode.ts` | Nhận 3 số cuối (số cuối của Unit + Lesson + Task, Spec 3.1). |
| `packages/content/src/common/private.ts` | Mảnh lược đồ dùng chung, phần RIÊNG (chỉ ở máy chủ và Admin). |
| `packages/content/src/common/public.ts` | Mảnh lược đồ dùng chung, phần CÔNG KHAI (được gửi xuống máy học sinh). |
| `packages/content/src/forms/choose-bank/private.ts` | Task Form choose-bank: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/choose-bank/public.ts` | Task Form choose-bank: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/choose-matrix/private.ts` | Task Form choose-matrix: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/choose-matrix/public.ts` | Task Form choose-matrix: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/choose-noKey/private.ts` | Task Form choose-noKey: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/choose-noKey/public.ts` | Task Form choose-noKey: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-ask/private.ts` | Task Form open-ask: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-ask/public.ts` | Task Form open-ask: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-dialog/private.ts` | Task Form open-dialog: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-dialog/public.ts` | Task Form open-dialog: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-form/private.ts` | Task Form open-form: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-form/public.ts` | Task Form open-form: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-para/private.ts` | Task Form open-para: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-para/public.ts` | Task Form open-para: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-talk/private.ts` | Task Form open-talk: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-talk/public.ts` | Task Form open-talk: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-write/private.ts` | Task Form open-write: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-write/public.ts` | Task Form open-write: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/order-label/private.ts` | Task Form order-label: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/order-label/public.ts` | Task Form order-label: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/order-pieces/private.ts` | Task Form order-pieces: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/order-pieces/public.ts` | Task Form order-pieces: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/repeat/private.ts` | Task Form repeat: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/repeat/public.ts` | Task Form repeat: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/short-blanks/private.ts` | Task Form short-blanks: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/short-blanks/public.ts` | Task Form short-blanks: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/short-sentence/private.ts` | Task Form short-sentence: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/short-sentence/public.ts` | Task Form short-sentence: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/private/check.ts` | Kiểm Task trước khi lưu và xuất bản (Spec 13.3). |
| `packages/content/src/private/formModule.ts` | Kiểu phần riêng của một Task Form. |
| `packages/content/src/private/forms.ts` | Danh mục phần riêng của 14 Task Form. |
| `packages/content/src/private/index.ts` | Phần RIÊNG của @gsec/content (có đáp án): chỉ dùng ở API, công cụ và console Admin. |
| `packages/content/src/private/report.ts` | Kết quả kiểm một Task (Spec 13.3): |
| `packages/content/src/private/task.ts` | Lược đồ Task đầy đủ (tệp nội dung, có đáp án). |
| `packages/content/src/private/toPublic.ts` | Lọc Task đầy đủ thành bản công khai. |
| `packages/content/src/private/walk.ts` | Duyệt cây JSON nội dung: ô "…", lời sửa AI nháp, trường lạ. |
| `packages/content/src/public/formDef.ts` | 14 Task Form (Spec 8, 13.1b). Id cố định: gắn với mã chấm và module giao diện. |
| `packages/content/src/public/forms.ts` | Danh mục phần công khai của 14 Task Form. |
| `packages/content/src/public/index.ts` | Phần CÔNG KHAI của @gsec/content: dùng được ở App học sinh. Không chứa đáp án. |
| `packages/content/src/public/task.ts` | Lược đồ bản công khai của một Task. |
| `packages/content/src/public/texts/catalog.ts` | Danh mục chữ: tra, kiểm và điền biến. |
| `packages/content/src/public/texts/chatTexts.ts` | Câu Coach chung (lớp 1, Cấu hình): [chữ, nơi hiện (danh mục v1 chưa ghi)]. Biến `{…}` lấy từ chữ. |
| `packages/content/src/public/texts/formTexts.ts` | Chữ mặc định của Task Form (lớp 2, Spec 13.1c): [chữ, nơi hiện]. Biến `{…}` lấy từ chữ. |
| `packages/content/src/public/texts/groups.ts` | Nhóm chữ của Task Form và tên hiện ở Admin. |
| `packages/content/src/public/texts/resolve.ts` | Ghép chữ và tham số theo 3 lớp. |
| `packages/content/src/public/texts/types.ts` | Một khóa chữ: [chữ mặc định, nơi hiện (mô tả cho Admin)]. |
| `packages/content/test/fixtures.ts` | Một Task đầy đủ, hợp lệ, xuất bản được cho mỗi Task Form (dùng trong test). |
| `packages/ui/src/Button.tsx` | Nút dùng chung theo bậc (Spec 5.2). |
| `packages/ui/src/Rich.tsx` | Hiện chữ chỉ cho phép <b>, không dùng innerHTML. |
| `packages/ui/src/icons.ts` | Icon dùng trong app: chỉ lấy từ Lucide qua tệp này (Spec 5.1), nét 2px mặc định. |
| `packages/ui/src/index.ts` | Gói giao diện dùng chung: token, nút, icon, chữ có <b>. |
| `packages/ui/src/tokens.ts` | Một nguồn token duy nhất (Kế hoạch v2 mục 7.1; Spec 5; Bộ tiêu chuẩn A7). |

## Công cụ (`tools/`)

| Tệp | Mô tả |
|---|---|
| `tools/check-bundle-secrets.ts` | Chặn khi bản build App học sinh chứa đáp án (Kế hoạch v2 mục 6). Chạy sau `pnpm build`. |
| `tools/check-css-colors.mjs` | Màu chỉ khai báo trong packages/ui (Kế hoạch v2 mục 7.1): chặn mã màu hex trong CSS khác. |
| `tools/check-file-size.mjs` | Chặn tệp mã dài hơn 450 dòng (Kế hoạch v2 mục 6), trừ dữ liệu nạp và tệp sinh tự động. |
| `tools/codemap.ts` | Sinh `Tài liệu/docs/Bản đồ mã nguồn.md`: mỗi tệp mã một dòng, lấy câu chú thích đầu tệp. |
| `tools/content-check.ts` | Kiểm mọi tệp nội dung qua lược đồ và Spec 13.3 (Kế hoạch v2 mục 6: chặn khi có lỗi cấu trúc). |
| `tools/content-seed.ts` | Nạp tệp nội dung vào D1 CỤC BỘ (môi trường dev) — Kế hoạch v2 bước 0.7. |
| `tools/content-summary.ts` | Sinh bảng tóm tắt nội dung để chủ dự án duyệt (Kế hoạch v2 mục 9.2, 12.0 bước 0.5). |
| `tools/lib/bundleSecrets.ts` | Dò dấu hiệu lộ đáp án trong bản build. |
| `tools/lib/content.ts` | Đọc tệp nội dung trong content/. |
| `tools/lib/docfile.ts` | Ghi hoặc so tệp tài liệu sinh tự động. |
| `tools/lib/walk.mjs` | Duyệt tệp mã của kho (bỏ thư mục sinh ra và thư viện). |
| `tools/run-check.mjs` | `pnpm run check` (Mức 2, Kế hoạch v2 mục 6): chạy lần lượt mọi cổng chất lượng, dừng ở lỗi đầu tiên. |
| `tools/texts-doc.ts` | Sinh `Tài liệu/docs/Danh mục chữ Task Form.md` từ packages/content (chữ mặc định lớp 1 và 2). |
