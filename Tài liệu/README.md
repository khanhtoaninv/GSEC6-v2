# GSEC6 — mã nguồn (bản v2)

Đọc trước: `BẮT ĐẦU TỪ ĐÂY.md`, `Kế hoạch dựng app v2.md`, `docs/Spec v2.md`. Bản đồ mã tự sinh: `docs/Bản đồ mã nguồn.md`.
Mã nằm ở thư mục gốc `GSEC6-v2\` (cùng cấp với `Tài liệu\`); mọi lệnh dưới đây chạy ở thư mục gốc đó.

## Cài đặt

Cần Node 24 và pnpm 12.

```powershell
pnpm install
```

## Chạy cục bộ

Tạo D1 cục bộ (áp migration) rồi nạp nội dung trong `content/gsec6-u1/`. Chạy lại được nhiều lần (lệnh nạp xóa nội dung cũ của D1 cục bộ):

```powershell
pnpm db:migrate
```

```powershell
pnpm seed
```

Chạy API (wrangler dev) và hai app (Vite) cùng lúc:

```powershell
pnpm dev
```

| Phần | Địa chỉ |
|---|---|
| App học sinh | http://localhost:5180 |
| Console (Giáo viên + Admin) | http://localhost:5181 |
| API | http://127.0.0.1:8790/api/health |

Hai app gọi API cùng nguồn qua `/api` (Vite chuyển sang wrangler dev), giống production (ADR 0001). Không dùng 8787 và 5173: trên máy này hai cổng đó bị ứng dụng khác chiếm.

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `pnpm run check` | Mức 2: kiểu, lint (0 cảnh báo), độ dài tệp ≤ 450 dòng, màu chỉ ở `packages/ui`, luật phụ thuộc, test + độ phủ, nội dung qua lược đồ, build, không lộ đáp án trong bản build học sinh, bản đồ mã và danh mục chữ khớp mã |
| `pnpm test` | Chỉ test (không đo độ phủ) |
| `pnpm content:check` | Kiểm tệp nội dung; in việc chặn xuất bản (`--target=production` để kiểm như production) |
| `pnpm content:summary` | Sinh bảng tóm tắt nội dung để duyệt (`docs/Nội dung đợt 1.md`) |
| `pnpm audit` | Lỗ hổng thư viện mức cao trở lên |
| `pnpm codemap`, `pnpm texts:doc` | Sinh lại `docs/Bản đồ mã nguồn.md`, `docs/Danh mục chữ Task Form.md` |

Chỉ chạy test và kiểm tra khi được lệnh (CLAUDE.md).

## Khóa bí mật

Không bao giờ ghi khóa vào kho. Môi trường thật: `wrangler secret put DATA_KEY --env staging` (và các khóa dịch vụ khi có). Ở máy: chép `apps/api/.dev.vars.example` thành `apps/api/.dev.vars` (đã nằm trong `.gitignore`) khi cần thử mã hóa trường.

## Môi trường

`apps/api/wrangler.toml` có ba môi trường `dev`, `staging`, `production`, mỗi môi trường D1, R2 và Durable Objects riêng. Id của staging và production điền khi có tài khoản Cloudflare (Kế hoạch v2, C3).
