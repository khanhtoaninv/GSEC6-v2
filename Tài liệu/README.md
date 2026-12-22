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

Hai app gọi API cùng nguồn qua `/api` (Vite chuyển sang wrangler dev, giữ header Host nên lớp kiểm Origin thấy cùng nguồn như production, ADR 0001). Không dùng 8787 và 5173: trên máy này hai cổng đó bị ứng dụng khác chiếm.

### Tài khoản thử

Tạo tài khoản ở D1 cục bộ; lệnh in mật khẩu tạm một lần, lần đăng nhập đầu phải đổi (học sinh ≥ 8 ký tự, giáo viên và Admin ≥ 12):

```powershell
pnpm account:create student hocsinh2 "Nguyễn Văn A"
```

```powershell
pnpm account:create admin quantri2
```

Admin cũng tạo tài khoản được trong Console (Tài khoản → Tạo với mật khẩu tạm). Ở `dev`, Admin không bắt buộc bật xác thực hai bước (TOTP); ở staging và production thì bắt buộc.

### Thử trên điện thoại qua mạng LAN (Kế hoạch v2 12.1 Q2)

Máy tính và điện thoại cùng mạng Wi-Fi. Chạy `pnpm dev`; dòng `Network:` của Vite in địa chỉ dạng `http://192.168.x.x:5180`, mở địa chỉ đó trên điện thoại. Chạy qua HTTP được vì cookie ở `dev` không đặt `Secure`. Từ bản 0.4.0 App dùng micro thật, mà trình duyệt chỉ cho dùng micro qua HTTPS hoặc `localhost`: qua mạng LAN thì Speak báo không thu được, đổi sang Type để thử. Micro trên điện thoại thử ở bước 3.15. Sau khi lấy bản mới, chạy lại `pnpm db:migrate` và `pnpm seed` để có bảng và nội dung mới. Việc cần thử: `docs/Danh sách kiểm thử tay.md` mục A8. Nếu không mở được, cho phép Node.js qua tường lửa Windows (mạng Private).

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `pnpm run check` | Mức 2: kiểu, lint (0 cảnh báo), độ dài tệp ≤ 450 dòng, màu chỉ ở `packages/ui`, luật phụ thuộc, test + độ phủ, nội dung qua lược đồ, build, không lộ đáp án trong bản build học sinh, bản đồ mã, danh mục chữ và ma trận phủ trường khớp mã |
| `pnpm test` | Chỉ test (không đo độ phủ) |
| `pnpm content:check` | Kiểm tệp nội dung; in việc chặn xuất bản (`--target=production` để kiểm như production) |
| `pnpm content:summary <mã,mã,…> --out=… --title=…` | Sinh bảng tóm tắt nội dung để duyệt (`docs/Nội dung đợt 1.md`, `docs/Nội dung đợt 2.md`, `docs/Nội dung đợt 3.md`); không có danh sách mã thì lấy mọi tệp |
| `pnpm e2e` | Mức 3: Playwright trên Chrome cài sẵn, khổ 375×812 và máy tính; tự dựng API riêng (cổng 8890, D1 riêng ở `apps/api/.wrangler/e2e`, nạp lại mỗi lần, có tài khoản thử trong `e2e/accounts.ts`) và bản build của hai app (cổng 5280, 5281). Gồm: chạy trọn 47 mã kể cả bước sửa, micro giả của Chrome, dữ liệu liên kết, dịch vụ lỗi, micro bị chặn, dò mạng không lộ đáp án trước card kết thúc, đăng nhập sai 5 lần bị khóa, đổi mật khẩu bắt buộc, Switch/Reset, đo cỡ nút, mép card 26px ở mọi bước, nhắc Submit 2,6 giây, axe (WCAG 2.1 AA), Console tạo tài khoản và xuất bản, một lớp học trọn vòng (giáo viên và học sinh), báo cáo Lesson/Unit và nghe ghi âm, soạn bài (tạo, chạy thử, xuất bản, audio, mở đủ 14 dạng), Task Form, Cấu hình, Báo lỗi và Giám sát. Chụp lại ảnh duyệt: đặt `E2E_SCREENS=1` rồi `pnpm e2e screens.spec.ts --project=mobile -g "GĐ4D"` |
| `pnpm audit` | Lỗ hổng thư viện mức cao trở lên |
| `pnpm codemap`, `pnpm texts:doc`, `pnpm coverage:doc` | Sinh lại `docs/Bản đồ mã nguồn.md`, `docs/Danh mục chữ Task Form.md`, `docs/Ma trận phủ trường Task Form.md` |

Chỉ chạy test và kiểm tra khi được lệnh (CLAUDE.md).

## Khóa bí mật

Không bao giờ ghi khóa vào kho. Môi trường thật: `wrangler secret put DATA_KEY --env staging` (và các khóa dịch vụ khi có). Ở máy: chép `apps/api/.dev.vars.example` thành `apps/api/.dev.vars` (đã nằm trong `.gitignore`) khi cần thử mã hóa trường.

## Môi trường

`apps/api/wrangler.toml` có ba môi trường `dev`, `staging`, `production`, mỗi môi trường D1, R2 và Durable Objects riêng. Id của staging và production điền khi có tài khoản Cloudflare (Kế hoạch v2, C3).
