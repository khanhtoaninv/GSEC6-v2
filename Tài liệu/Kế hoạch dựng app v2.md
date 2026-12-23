# GSEC6 — Kế hoạch dựng app v2

**Ngày lập:** 2026-12-21 · **Căn cứ:** `docs/Spec v2.md`, `docs/Tiêu chuẩn tương tác và giao diện.md`, `docs/adr/0001–0005`, `docs/security/mo-hinh-moi-de-doa.md`, và kinh nghiệm từ bản v1 (`Kế hoạch dựng app.md`, dựng tới v0.10.3 ở thư mục `GSEC6\`).
**Nhãn:** **[Chốt ngày]** chủ dự án đã đồng ý · **[Đề xuất]** Claude đề xuất, cần duyệt · **[Mở]** còn chờ thông tin.

---

## 0. Quan hệ với các tài liệu khác

- Đây là **kế hoạch hiện hành** để dựng GSEC6 trong thư mục `GSEC6-v2\` **[Chốt 2026-12-21]**. Bản v1 là bản tham chiếu, không phải điểm xuất phát của mã.
- `Kế hoạch dựng app.md` (v1) giữ làm **lịch sử và tham chiếu chi tiết**: mục 2.1 (công nghệ), 2.3–2.7 (module, chấm, nội dung, audio/AI, quyền), 3 (vận hành), 5 (rủi ro), 6 (Q1–Q6) **vẫn áp dụng** trừ chỗ tài liệu này ghi khác. Mục 8–9 của v1 là nhật ký dựng v1, chỉ đọc để hiểu vì sao Spec chốt như hiện nay.
- Thứ tự ưu tiên khi các nguồn khác nhau: **Kế hoạch v2 > Spec v2 > Bộ tiêu chuẩn > Kế hoạch v1**. Riêng hành vi sản phẩm (học sinh, giáo viên, Admin thấy gì) thì **Spec v2 là chuẩn**; kế hoạch chỉ quyết định cách dựng.

---

## 1. Sáu điều làm khác bản v1

| # | Điều | Vì sao (rút từ v1) | Trạng thái |
|---|---|---|---|
| K1 | **Mô hình dữ liệu đúng hình cuối từ GĐ0**: khối 6–9, bảng `unit`, Task Form 3 lớp (Cấu hình → Task Form → bài), chữ và tham số lấy từ Task Form, lượt làm ghim `task_version` và `form_version`, `archived_at` | v1 dựng theo "lớp 6, Unit 1, chữ viết trong mã", rồi phải sửa lại ở B1–B8, 0.9 và 0.10 | [Chốt 2026-12-21] |
| K2 | **Task có ID nội bộ cố định; mã 5 số chỉ là thuộc tính** (ADR 0005) | v1 đổi Task ID phải dời lượt làm, phiên bản, liên kết, audio, nhật ký AI; báo cáo đã sinh còn giữ mã cũ | [Chốt 2026-12-21] |
| K3 | **Ngưỡng chất lượng chặn ở CI ngay từ GĐ0** (mục 6) | v1 để lại tệp > 450 dòng, 21 cảnh báo lint, độ phủ nhánh 75,3% | [Chốt 2026-12-21]; con số ở mục 6 là [Đề xuất] |
| K4 | **Bảo mật nền có từ GĐ0**, không để tới đợt audit cuối (mục 8) | v1 làm bảo mật thành một đợt riêng sau GĐ5 | [Chốt 2026-12-21] |
| K5 | **Commit cục bộ từ ngày đầu; có kho riêng tư và staging sớm** | v1 chốt "chỉ cục bộ, chưa commit": không sao lưu, không ai duyệt được trên điện thoại thật | [Đề xuất]: commit/push chỉ khi chủ dự án ra lệnh (CLAUDE.md); đề xuất mở kho GitHub riêng tư và staging khi đóng GĐ0 |
| K6 | **Danh sách kiểm thử tay viết lại theo Spec hiện hành** trước khi dùng cho nghiệm thu | Phần 2–7 của bản cũ còn theo phác thảo (Show answer, Tap, điểm bài mở) | Đã sửa các chỗ trái Spec ngày 2026-12-21; viết lại đầy đủ ở GĐ4 |

---

## 2. Kiến trúc

### 2.1. Các khối và ranh giới

```
 Điện thoại                    Máy tính
 ┌──────────────┐              ┌──────────────────────────┐
 │ apps/student │              │ apps/console             │
 │ chat, keypad │              │ Giáo viên + Admin        │
 │ card bài tập │              │ (menu và gói theo vai trò)│
 └──────┬───────┘              └────────────┬─────────────┘
        │  HTTPS, cookie phiên, cùng hostname (ADR 0001)
        ▼                                   ▼
 ┌──────────────────────────────────────────────────────┐
 │ apps/api (Worker, Hono + Zod)                        │
 │ routes/ (mỏng) → policy/ (quyền) → domain/ → db/     │
 │ chấm bài ở máy chủ (packages/grading, ADR 0002)      │
 └──┬──────────┬───────────┬───────────┬────────────────┘
    ▼          ▼           ▼           ▼
   D1         R2     Durable Objects  adapters/ ──► Claude (AI Gateway), Azure Speech, Zalo
 (Drizzle)  (audio)   (bộ đếm, khóa)   (mặc định Giả lập)
                                    apps/jobs (Queues + Cron): Zalo, xóa ghi âm, sao lưu
```

### 2.2. Nguyên tắc để mở rộng lâu dài

1. **Thêm dạng bài không sửa lõi.** Mỗi Task Form là một bộ ba khai báo ở một chỗ: lược đồ Zod (`packages/content/forms/<id>/`), khai báo chữ và tham số (`formDef`), module giao diện (`packages/task-ui/forms/<id>/`) đăng ký trong `registry.ts` theo id (`choose.matrix`, …). Hàm chấm của dạng nằm ở `packages/grading/<id>.ts`. Lõi (khung chat, khuôn luồng, bậc thang) không có nhánh `if (form === …)`.
2. **Thêm khối, Unit, Lesson là dữ liệu, không phải mã.** Không có hằng số "6", "Unit 1" hay "47" trong mã sản phẩm (trừ dữ liệu nạp ban đầu và test).
3. **Mọi dịch vụ ngoài sau adapter** (`packages/adapters`): một giao diện, bản Giả lập mặc định, bản thật chọn bằng Cấu hình. Đổi nhà cung cấp chỉ thay adapter.
4. **Hợp đồng API có kiểu chung.** Lược đồ Zod của yêu cầu/trả lời đặt ở `packages/content` (phần công khai) hoặc cạnh route; giao diện và API dùng cùng một kiểu. Đổi hợp đồng phá vỡ thì thêm trường mới, không đổi nghĩa trường cũ.
5. **Quyền chỉ ở `policy/`, truy vấn chỉ ở `domain/`.** Route không gọi thẳng `db/`.
6. **Nội dung có phiên bản, kết quả gắn phiên bản.** Xuất bản không bao giờ sửa kết quả cũ (Spec 14.3).
7. **Quyết định kiến trúc ghi ADR** ở `docs/adr/` (bối cảnh, quyết định, hệ quả). Đổi quyết định thì viết ADR mới thay ADR cũ, không sửa lịch sử.

### 2.3. Luật phụ thuộc (CI chặn, dependency-cruiser)

Giữ nguyên năm luật của Kế hoạch v1 mục 2.2a và thêm hai luật:

1. `apps/student` không import `apps/console`, `packages/grading`, `packages/content/private`.
2. `packages/*` không import `apps/*`.
3. `apps/*` không import lẫn nhau.
4. Kiểm tra quyền chỉ trong `apps/api/src/policy/` (luật tự động: `routes/` không import `db/`; mọi route có lớp `policy` — kiểm bằng test liệt kê route).
5. Xem trước của Admin chấm qua API chế độ nháp.
6. **Mới:** `packages/task-ui` không gọi mạng trực tiếp; mọi gọi đi qua `ctx` do app truyền vào.
7. **Mới:** chỉ `packages/adapters` được gọi dịch vụ ngoài (`fetch` tới miền ngoài).

---

## 3. Cây thư mục

Mã dựng ở gốc `GSEC6-v2\`, cùng cấp với `Tài liệu\`. **Chỉ tạo thư mục khi có mã đầu tiên**; tên tính năng giống nhau ở giao diện và API.

```
GSEC6-v2/
  CLAUDE.md                  (chuyển từ Tài liệu/ ra gốc ở GĐ0 để tự nạp)
  package.json  pnpm-workspace.yaml  tsconfig.base.json  .dependency-cruiser.cjs
  Tài liệu/                  nguồn sự thật: Kế hoạch v2, Spec, Tiêu chuẩn, ADR, runbook, mô hình đe dọa
    Bài mẫu HTML/            45 trang mẫu đời đầu + GSEC6-U1.pdf — CHỈ THAM KHẢO, nằm trong kho git riêng tư (đã bỏ khỏi .gitignore ngày 2026-12-22), mã sản phẩm không import hay đọc
  apps/
    student/src/
      app/                   khung, định tuyến, nạp Task Form
      features/              login · chat · keypad · task-runner · join-class · menu · report · bug-report
    console/src/
      app/                   khung, menu theo vai trò, tách gói Admin
      features/
        shared/              login · change-password · layout
        teacher/             classes · progress · wrong-answers · student-detail · reports
        admin/               task-bank · task-create · task-editor · task-forms · audio · accounts · settings · monitoring
    api/src/
      routes/                auth · tasks · attempts · join-class · classes · progress · reports · admin/*
      policy/                ai được xem/sửa gì (một chỗ)
      domain/                accounts · sessions · classes · units · tasks · task-forms · attempts · reports · notifications · media · ai
      db/                    schema.ts · migrations/
      test/                  test cần D1 giả
    jobs/src/                zalo-queue · purge-recordings · backup
  packages/
    codes/                   parseCode · formatCode · mã báo cáo · resolveShortCode
    content/                 lược đồ public/ và private/ · forms/<id>/ (lược đồ + formDef + chữ) · check/ (13.3) · blank/
    grading/                 hàm chấm thuần theo Task Form
    task-ui/                 registry.ts · forms/<id>/ · flows/ (batch, sequence) · shared/ (card, ladder, recorder, scriptPlayer, nudgeSubmit, scrollAnchor…)
    ui/                      token · nút điện thoại 44/32/64 · nút máy tính 36/28 · icon
    adapters/                ai · stt · pronunciation · zalo · audio (mỗi cái: interface + simulated + real)
  content/gsec6-u1/          dữ liệu nạp ban đầu (47 tệp soạn từ sách theo đợt, mục 9.2; cờ provisional)
  e2e/                       student/ · console/ · measure/ (phép đo giao diện)
  tools/                     content-seed · codemap · texts-doc · coverage-doc · check-file-size · check-bundle-secrets
```

Quy ước kiểm thử giữ như v1: hàm thuần đặt `*.test.ts` cạnh mã; test cần D1 ở `apps/api/test/`; luồng thật ở `e2e/`, đặt tên theo tính năng.

---

## 4. Các giai đoạn

Mỗi giai đoạn kết thúc bằng bản chạy để chủ dự án duyệt tay (cục bộ, hoặc staging khi đã có). Cỡ: S nhỏ, M vừa, L lớn.

| GĐ | Nội dung | Xong khi | Cỡ |
|---|---|---|---|
| **C. Chuẩn bị** | Dọn mâu thuẫn tài liệu (đã làm 2026-12-21); chốt nguồn dữ liệu 47 mã (mục 9; C1a đã chốt 2026-12-21: soạn mới từ sách); bắt đầu song song: tài khoản Cloudflare, Claude, Azure, Zalo OA (cần pháp nhân), tư vấn pháp lý | Không còn hai nơi nói ngược nhau; có nguồn dữ liệu hoặc quyết định thay thế | S |
| **0. Nền móng** | pnpm workspace; `CLAUDE.md` ra gốc; `.gitignore` gồm `Tài liệu/Bài mẫu HTML/`, `.dev.vars`; soạn và nạp **đợt 1: 14 bài chuẩn**, mỗi Task Form một bài (mục 9.2); luật phụ thuộc + ngưỡng chất lượng (mục 6) trong `pnpm run check`; lược đồ D1 hình cuối (mục 5, ADR 0005); `packages/codes`; `packages/content` với lược đồ 14 Task Form, `formDef`, danh mục chữ, `toPublic()`, `checkTask()`; `packages/ui` token và nút; bảo mật nền (mục 8.1); ba môi trường trong `wrangler.toml`; CI | `pnpm run check` xanh với mọi ngưỡng; 14 bài chuẩn qua lược đồ và `checkTask()`; test chứng minh bản công khai không có đáp án | M |
| **1. Khung học sinh + Chọn** | Đăng nhập, đổi mật khẩu; chat, keypad, mã 3 số theo Unit hiện tại; bộ neo cuộn; card, bậc thang, khuôn Cả bài; chấm ở máy chủ; 3 Task Form Chọn; card kết thúc, Reset, đổi mã; chữ lấy từ Task Form (lớp 1–3); Admin tối thiểu (đăng nhập + TOTP, tạo tài khoản, xuất bản); thanh phát audio 2 lượt + Script (chuyển từ GĐ2, Q1 của 12.1); soạn **đợt 2**: 20 mã Chọn còn lại (mục 9.2) | 23 mã Chọn chạy trọn trên điện thoại thật; phép đo nút và mép card đạt; không có đáp án trong dữ liệu tải về | L |
| **2. Sắp xếp, Trả lời ngắn** | `order.label`, `order.pieces`, `short.blanks`, `short.sentence`; khuôn Từng đơn vị, dải ô, xem lại; bộ chuyển Speak/Type (giả lập); soạn **đợt 3**: 60133, 60134, 60144 | 30 mã; mép card đứng yên ở mọi bước | M |
| **3. Nói và Mở** | Ghi âm WAV, adapter STT + phát âm (Giả lập, rồi Azure), `repeat`; 7 Task Form Mở; Rubric AI qua AI Gateway; Khóa mềm 60145/60146; cặp liên kết + "Demo notes"; giới hạn lượt AI; thử Azure với giọng học sinh thật; soạn **đợt 4**: 10 mã còn lại (mục 9.2) | 47 mã; bài Mở chỉ hiện nhãn; dịch vụ ngoài lỗi thì báo rõ, không chấm sai | L |
| **4. Admin, Giáo viên, Vào lớp** | Kho Task, "+ Task" (trang riêng, xem trước 400 ms), trình soạn 14 dạng, ghi đè theo bài, Task Form (nháp/xuất bản), đổi Task ID, lưu trữ/xóa, lời sửa AI nháp → duyệt, audio + chia đoạn, kiểm tra 13.3, Cấu hình, Giám sát, Tài khoản và lớp; Giáo viên 5 màn + CSV; vào lớp + menu ☰; mã báo cáo; Zalo (Giả lập); viết lại Danh sách kiểm thử tay | Bản thử một lớp; ma trận phủ trường đủ (trừ ngoại lệ đã duyệt) | L |
| **5. Dữ liệu thật và pilot** | Thay dữ liệu `provisional`; gợi ý 3 bậc còn thiếu; audio thật; bật adapter thật; pháp lý và đồng ý phụ huynh; pen-test; diễn tập khôi phục và xoay khóa (mục 8.3); nghiệm thu Spec 17.3 | Production mở cho lớp pilot | M |

Ghi chú: thứ tự GĐ1–5 giữ như v1 vì nó cho bản chạy được sớm; khác ở chỗ dữ liệu, chữ Task Form và bảo mật nền đã có từ GĐ0 nên GĐ4 chỉ thêm màn, không đổi lược đồ.

---

## 5. Mô hình dữ liệu khởi đầu (GĐ0)

Theo Spec 14.2, với các điểm chốt cho v2:

- Mọi bảng có `id` nội bộ (chuỗi ngẫu nhiên, không lộ thứ tự). Bảng nối và khóa ngoại trỏ `id`, **không trỏ mã 5 số**.
- **task**: `id`, `code` (5 số, duy nhất kể cả bài lưu trữ), `grade`, `unit`, `lesson`, `task_no` (tách từ `code`, cập nhật cùng lúc), `title`, `form_id`, `optional`, `status`, `archived_at`.
- **task_version** (`task_id`, `version`, `content` JSON, `published_at`, `provisional`); liên kết `saveFor`/`from` trong `content` lưu `task_id`, giao diện Admin hiện mã.
- **task_form_version** (`form_id`, `version`, chữ, tham số, trạng thái); **settings** (lớp 1: giới hạn AI, nguồn dịch vụ, mẫu Zalo, 43 câu `chat.*`).
- **unit** (`grade`, `unit_no`, tên, ghi chú cho AI), **lesson_title** (`grade`, `unit_no`, `lesson`, tiêu đề).
- **attempt** (`student_id`, `task_version_id`, `form_version`, trạng thái…), **attempt_unit**, **recording**, **transcript**, **stored_content** (`student_id`, `source_task_id`), **report**, **notification**, **ai_log**, **audit_log**, **session**, **user**, **student_profile**, **class**, **invite**, **enrollment**.
- Đổi Task ID = một giao dịch cập nhật `code` + 4 cột tách + ghi `audit_log` (mã cũ → mã mới). Các chỗ khác tự đúng vì trỏ `id`.

---

## 6. Ngưỡng chất lượng (CI chặn) **[Đề xuất: con số]**

CI chỉ chạy tay, khi có lệnh **[Chốt 2026-12-22]**: push và pull request không tự kiểm tra.

| Kiểm tra | Công cụ | Chặn khi |
|---|---|---|
| Kiểu | `tsc --noEmit` (strict) | Có lỗi |
| Lint | ESLint (`react-hooks`, `max-lines`) | **Có bất kỳ cảnh báo nào** (`--max-warnings 0`) |
| Độ dài tệp | `tools/check-file-size` | Tệp mã > 450 dòng (trừ dữ liệu nạp, test sinh tự động) |
| Luật phụ thuộc | dependency-cruiser | Vi phạm mục 2.3 |
| Kiểm thử đơn vị | Vitest | Lỗi; độ phủ `packages/codes`, `content`, `grading`: dòng ≥ 90%, nhánh ≥ 85%; toàn kho: dòng ≥ 80%, nhánh ≥ 75% |
| Nội dung | `pnpm content:check` | Tệp nội dung không qua lược đồ |
| Lộ đáp án | `tools/check-bundle-secrets` | Bản build `student` chứa trường `key`, `accept`, `fullLines`, đáp án mẫu |
| Bảo mật thư viện | `pnpm audit --prod` | Lỗ hổng mức cao trở lên |
| Lộ khóa | quét bí mật (gitleaks hoặc tương đương) | Phát hiện khóa trong mã/commit |
| Bản đồ mã, danh mục chữ, ma trận phủ | `pnpm codemap`, `texts:doc`, `coverage:doc` | Tệp sinh ra khác bản trong kho |
| Luồng thật | Playwright (`pnpm e2e`) | Lỗi (phải đạt trước khi coi tính năng là xong, chạy khi có lệnh; CI chạy khi có staging) |

**Mức test** (dùng khi ghi `Lịch sử phiên bản`): **Mức 1** = kiểu + test đơn vị của gói vừa sửa; **Mức 2** = `pnpm run check` đầy đủ; **Mức 3** = Mức 2 + `pnpm e2e` đầy đủ. Chỉ chạy test khi chủ dự án ra lệnh (CLAUDE.md); lệnh viết mã không kèm lệnh test.

---

## 7. Giao diện và trải nghiệm

1. **Một nguồn token** ở `packages/ui`: bảng màu (Bộ tiêu chuẩn A7), cỡ nút 44/32/64 (điện thoại), 36/28 (máy tính), nút chính #8B0450, khoảng cách, cỡ chữ. Mã giao diện không ghi số màu hay cỡ cứng (lint chặn màu hex ngoài `packages/ui`).
2. **Thư viện thành phần dùng chung** dựng trước màn: Button, IconButton, Card, StatusLine, Strip (dải ô), Ladder, Recorder, AudioBar, ScriptPlayer, ConfirmDialog, Table, Form field. Màn chỉ ghép thành phần.
3. **Chữ không viết trong mã**: chữ học sinh thấy lấy từ Task Form/Cấu hình (`{var}`, chỉ cho `<b>`); chữ giao diện cố định (nút console…) gom theo tính năng.
4. **Phép đo tự động (Playwright, `e2e/measure/`)**: cỡ nút đúng bậc; mép dưới card cách ô nhập 26 px ở mọi bước (ghi bằng ResizeObserver); dòng trạng thái giữ chỗ (card không đổi chiều cao); nhắc "chưa điền đủ" trên nút Submit 2,6 giây; không có nút Show answer; bài Mở không có số điểm; khổ 375×812 và máy tính.
5. **Thiết bị thật** từ GĐ1: ít nhất một iPhone (Safari) và một Android cũ (Chrome) — micro, bàn phím ảo, cuộn chat.
6. **Trợ năng WCAG 2.1 AA** (Spec 15): bàn phím, `aria-label` cho nút icon, trạng thái có chữ/icon ngoài màu, `prefers-reduced-motion`, độ tương phản; kiểm bằng axe trong e2e.
7. **Duyệt tay mỗi tính năng** theo Danh sách kiểm thử tay trước khi ghi "xong".

---

## 8. Bảo mật trong vận hành

### 8.1. Có từ GĐ0
- Mật khẩu PBKDF2-SHA256 100.000 vòng (ADR 0003); khóa 5 lần sai/15 phút theo tên, 100 lần/15 phút theo IP; bộ đếm ở Durable Objects.
- Phiên: token 256 bit, lưu băm SHA-256; cookie `HttpOnly`, `SameSite=Lax`, `Secure`; hết hạn khi rảnh (nhân viên 8 giờ); kiểm tra Origin cho mọi yêu cầu ghi; CSP chặt; cùng hostname ở production (ADR 0001).
- Mã hóa trường nhạy cảm `enc:v1:` bằng `DATA_KEY` (ADR 0004); thiếu khóa ngoài `dev` là lỗi.
- Khóa bí mật chỉ qua `wrangler secret put`; `.dev.vars` trong `.gitignore`; quét bí mật ở CI.
- `audit_log` cho mọi thao tác Admin và mọi lần nghe ghi âm; AI chỉ nhận mã ẩn danh; Zod kiểm mọi dữ liệu vào; giới hạn và kiểm loại tệp tải lên.

### 8.2. Mỗi tính năng
- Đối chiếu mô hình đe dọa T1–T15; mối đe dọa mới thì thêm dòng và biện pháp.
- Mọi route mới có quy tắc trong `policy/` và test "không có quyền thì 403".
- Không ghi dữ liệu cá nhân vào log; không đưa tên, email người dùng vào dịch vụ ngoài.

### 8.3. Trước pilot
- TOTP bắt buộc cho Admin ở production; pen-test staging; rà quyền theo vai trò.
- **Diễn tập khôi phục D1** (runbook `khoi-phuc-d1.md`) và **diễn tập xoay khóa** (`xoay-khoa-bi-mat.md`) ít nhất một lần, ghi kết quả.
- Pháp lý (O9): đồng ý phụ huynh cho ghi âm và Zalo; chưa đủ điều kiện thì tắt lưu ghi âm.

### 8.4. Khi đang chạy
- Sao lưu: D1 Time Travel + xuất R2 hằng đêm giữ 30 ngày; R2 ghi âm vòng đời 365 ngày; **kiểm tra bản sao lưu hằng tháng**.
- Giám sát và cảnh báo: tỉ lệ lỗi API, độ trễ chấm (> 300 ms), lỗi adapter, chi phí AI so với hạn mức, đăng nhập thất bại bất thường, hàng đợi Zalo tồn.
- Cập nhật thư viện có lỗ hổng trong 7 ngày (mức cao) và theo đợt hằng tháng (còn lại).
- Rà `audit_log` định kỳ; xử lý sự cố theo runbook (`su-co-zalo.md`, `trien-khai-production.md`).

---

## 9. Việc chuẩn bị trước GĐ0

| # | Việc | Trạng thái |
|---|---|---|
| C1 | **Nguồn dữ liệu 47 mã.** Ngày 2026-12-21 đã có `Tài liệu/Bài mẫu HTML/` (45 trang mẫu đời đầu, chỉ tham khảo) và `GSEC6-U1.pdf` (đủ chữ của 47 mã; chưa xem được tranh và biểu đồ). Kết quả đối chiếu ghi ở Spec 16.2 và mục 9.1 dưới đây. Trang mẫu không đủ để nạp thẳng (thiếu 60126, 60136; 11 trang chỉ có khung; gợi ý chỉ 2 bậc), nên chọn soạn mới từ sách (C1a). | **Chốt 2026-12-21**: soạn mới từ sách theo 4 đợt (mục 9.2) |
| C2 | Dọn mâu thuẫn tài liệu: Bộ tiêu chuẩn, Spec 13.3 và 14.1, Kế hoạch v1, Danh sách kiểm thử tay, `BẮT ĐẦU TỪ ĐÂY.md`, `CLAUDE.md` | Xong 2026-12-21 |
| C3 | Tài khoản dịch vụ (Cloudflare gói trả phí, Claude, Azure, Zalo OA cần pháp nhân) và tư vấn pháp lý | [Mở] chủ dự án, chạy song song |
| C4 | Màn chưa phác thảo (đăng nhập, đổi mật khẩu, Admin Tài khoản và lớp, Cấu hình, Giám sát): thiết kế trong phiên dựng theo Spec 13, 15 | Làm ở GĐ1 và GĐ4 |

### 9.1. Kết quả đọc `Bài mẫu HTML` và sách (2026-12-21)

**Quy ước:** thư mục chỉ để tham khảo cách làm. Không chép mã; không import hay đọc từ mã sản phẩm; ở GĐ0 từng đưa vào `.gitignore`; từ 2026-12-22 thư mục nằm trong kho riêng tư để mang sang phiên mới (kho phải giữ private, vì có sách có bản quyền). Khi trang mẫu khác Spec v2 thì theo Spec v2.

| Nhóm | Mã | Dùng thế nào |
|---|---|---|
| Đáp án khớp chữ trong sách | 60113, 60114, 60121, 60122, 60131, 60132, 60142, 60151, 60152, 60153, 60163, 60164, 60171, 60173, 60174 | Nạp làm dữ liệu `provisional`; gợi ý 2 bậc dùng làm bậc 1–2, viết thêm bậc 3 |
| Nội dung mẫu cho bài mở, bài nói | 60135, 60145, 60155, 60166 (chỉ đoạn mẫu), 60175, 60176, 60184, 60185 | Làm dữ liệu demo (Demo notes, câu mẫu); bỏ điểm số, theo nhãn |
| Dữ liệu một phần, tham khảo luồng | 60115, 60116, 60154, 60165 (khung câu, checklist khớp sách; số từ ở 60165 chỉ nhắc, theo Spec); 60123–60125 (từ và câu khớp sách; thứ tự từ nghe ở 60123 là giả định); 60141 (đáp án giả định, Spec 16.2); 60146 (hồ sơ bạn là chỗ giữ tạm); 60186 (3 lựa chọn khớp sách) | Soạn theo sách và Spec; lấy câu, khung từ trang mẫu khi khớp sách |
| Script nghe tự viết | 60161, 60162 | Giữ cờ giả định (Spec 16.2) đến khi có audio thật |
| Lệch sách hoặc lệch Spec | 60111, 60112, 60133, 60134, 60166 (luồng), 60184 (luồng) | Không dùng; soạn lại theo sách và Spec |
| Chưa có dữ liệu | 60126, 60136; khung rỗng 60143, 60144, 60172, 60181, 60182, 60183 | Soạn theo sách (60143, 60182 suy được đáp án từ chữ; 60172, 60181 cần tranh; 60183 cần audio) |

Phát hiện ghi vào Spec 16.2: nhãn 60123 a = /ɑː/, b = /ʌ/; 60144 hội thoại A 4 câu, B 5 câu; đề 60146 trong sách khác quyết định đã chốt (giữ Spec).

**C1a [Chốt 2026-12-21]:** soạn mới 47 tệp nội dung từ sách (`GSEC6-U1.pdf`) theo bảng trên; không chờ `Phác thảo ban đầu/` hay JSON của v1. Soạn theo đợt, kèm các giai đoạn dựng app (mục 9.2), không soạn hết trước.

### 9.2. Thứ tự soạn nội dung (chốt 2026-12-21)

**Vì sao soạn theo đợt:** lược đồ 14 Task Form và lệnh `content:check` có từ GĐ0, nên soạn hết 47 tệp trước thì phải sửa lại khi lược đồ chốt. Nếu để nội dung tới cuối, GĐ1 không nghiệm thu được, và lỗi lược đồ không được dữ liệu thật thử sớm.

| Đợt | Lúc | Mã | Số tệp |
|---|---|---|---|
| 1 | GĐ0 | **Bài chuẩn, mỗi Task Form một bài:** 60113 (Chọn·ma trận), 60121 (Chọn·ngân hàng), 60186 (Chọn không khóa), 60164 (Sắp xếp·nhãn), 60163 (Sắp xếp·mảnh từ), 60131 (Trả lời ngắn·điền chỗ trống), 60174 (Trả lời ngắn·viết câu), 60125 (Nói theo mẫu), 60115 (Viết theo khung), 60116 (Nói với AI), 60154 (Biểu mẫu thẻ), 60165 (Đoạn văn checklist), 60145 (Hỏi–đáp theo thẻ), 60146 (Học sinh hỏi AI) | 14 |
| 2 | Trước GĐ1 | Phần còn lại của dạng Chọn: 60111, 60112, 60114, 60122, 60123, 60132, 60141, 60142, 60143, 60151, 60152, 60153, 60161, 60162, 60171, 60172, 60173, 60181, 60182, 60183 | 20 |
| 3 | Trước GĐ2 | 60133, 60134, 60144 | 3 |
| 4 | Trước GĐ3 | 60124, 60126, 60135, 60136, 60155, 60166, 60175, 60176, 60184, 60185 | 10 |

Cộng 47 mã. Đợt 1 có sẵn cặp liên kết 60115→60116 để thử phần liên kết từ GĐ0. Đợt 1 có cả bài Nói và Mở dù app chạy chúng ở GĐ3: ở GĐ0 chúng chỉ dùng để thử lược đồ.

**Cách soạn:**
- Nguồn chính là chữ trong sách. Từ trang mẫu chỉ lấy phần đã khớp sách (mục 9.1); phần lệch sách hoặc lệch Spec thì soạn lại.
- Mọi tệp gắn cờ `provisional` (Spec 13.3).
- Gợi ý bậc 3 và lời sửa do Claude viết ở trạng thái **nháp**; chủ dự án chưa duyệt thì không xuất bản (Spec 13.3).
- Chỗ cần dữ liệu chưa có thì soạn phần chữ, ghi rõ giả định, chưa xuất bản thật: audio các bài nghe; tranh 60112, 60172, 60181; biểu đồ của Minh ở 60134.

**Cách duyệt:** chủ dự án duyệt theo từng đợt, xếp theo Lesson. Đợt 1 duyệt bằng bảng tóm tắt (đề, đáp án, gợi ý) vì app chưa chạy; từ đợt 2 duyệt bằng cách mở bài trên app cục bộ.

---

## 10. Vòng làm một tính năng

1. Đọc mục Spec và Bộ tiêu chuẩn liên quan.
2. Viết kế hoạch con vào tài liệu này (mục 12): mục tiêu, các bước, khi nào xong, kiểm thử, rủi ro và giải pháp.
3. Chủ dự án duyệt kế hoạch con.
4. Viết mã (chỉ khi được lệnh), gồm cả tệp test. Viết xong thì dừng và báo "đã viết, chưa kiểm tra"; không tự chạy kiểm tra.
5. Chạy test **khi có lệnh riêng**, theo mức được yêu cầu; sửa lỗi test tìm ra. Chưa chạy thì tính năng chưa coi là xong (ngưỡng mục 6 giữ nguyên).
6. Chủ dự án duyệt tay (cục bộ hoặc staging).
7. Ghi quyết định mới vào Spec v2 với nhãn **[Chốt ngày]**; ghi một dòng vào `docs/Lịch sử phiên bản.md`; cập nhật bảng tiến độ (mục 11) khi chủ dự án nói "đóng phiên".

Số phiên bản v2 bắt đầu lại từ **0.1.0** theo quy tắc `a.x.y` của `Lịch sử phiên bản.md` (bảng "Các đợt" của v1 giữ làm lịch sử).

---

## 11. Tiến độ

| GĐ | Trạng thái | Ghi chú |
|---|---|---|
| C | Xong phần chặn GĐ0 | C1 (C1a: soạn mới từ sách) và C2 xong 2026-12-21; C3 chạy song song |
| 0 | Đã viết mã (0.1.0) | |
| 1 | Đã viết mã (0.2.0) | |
| 2 | **Xong [Chốt 2026-12-22]** (0.3.0) | Chủ dự án xác nhận xong; 30 mã; kiểm thử máy đạt (Mức 3) |
| 3 | Đang làm | Xong bước 3.1–3.8 (35/47 mã); còn 3.9–3.19 |
| 4–5 | Chưa bắt đầu | |

---

## 12. Kế hoạch con

(Thêm mỗi tính năng một mục khi bắt đầu, theo mẫu ở mục 10 bước 2.)

### 12.0. GĐ0 — Nền móng **[Chốt 2026-12-21: chủ dự án duyệt kế hoạch và cả 5 đề xuất Q1–Q5]**

**Căn cứ:** mục 2–9 của tài liệu này; Spec 3.1, 3.2a, 3.4, 7, 8, 13.1b, 13.1c, 13.3, 14; ADR 0001–0005; `docs/Danh mục chữ Task Form.md` (219 khóa chữ dạng bài, 43 câu Coach chung: dùng làm danh sách chữ mặc định, nhập lại vào mã); ghi chú GĐ0 của v1 (Kế hoạch v1 mục 8).

**Máy hiện có (kiểm 2026-12-21):** Node 24.22, pnpm 12.29, git 2.56, wrangler 4.176. Chưa có gitleaks. Chưa có tài khoản Cloudflare (C3).

#### 12.0.1. Mục tiêu

Dựng xong phần nền để các giai đoạn sau chỉ thêm tính năng, không phải sửa lại lược đồ, ranh giới hay quy tắc:
1. Kho mã chạy được, có cổng chất lượng (mục 6) chặn ngay từ tệp đầu tiên.
2. Hình cuối của dữ liệu: lược đồ D1 (mục 5, ADR 0005) và lược đồ nội dung của đủ 14 Task Form, có 14 bài chuẩn thật để thử.
3. Các khối bảo mật nền (mục 8.1) có sẵn và có test. Màn đăng nhập thật để GĐ1 làm.
4. Chạy cục bộ trọn vẹn khi chưa có tài khoản Cloudflare.

**Không làm ở GĐ0** (để không tràn phạm vi): màn đăng nhập, TOTP, `packages/task-ui`, `packages/grading`, thành phần giao diện ngoài token và nút, `apps/jobs`, adapter thật, khung bài rỗng (`blank/`, làm ở GĐ4), ma trận phủ trường (`coverage:doc`, làm ở GĐ4 khi có trình soạn), staging (chờ C3).

#### 12.0.2. Các bước

| Bước | Việc | Sản phẩm |
|---|---|---|
| **0.1 Kho và công cụ** | `git init` (xem câu hỏi Q1); `pnpm-workspace.yaml`, `package.json` gốc (ghim phiên bản Node và pnpm); `tsconfig.base.json` strict; ESLint dạng flat (`--max-warnings 0`, `react-hooks`, `max-lines` 450, chặn màu hex ngoài `packages/ui`); Prettier; `.editorconfig`; `.gitignore` (`node_modules`, `dist`, `.wrangler`, `.dev.vars`, `coverage`, `Tài liệu/Bài mẫu HTML/`); chuyển `CLAUDE.md` ra gốc và để lại một dòng trỏ ở `Tài liệu/CLAUDE.md` | `pnpm install` và `pnpm run check` (rỗng) chạy được |
| **0.2 Cổng chất lượng** | `pnpm run check` chạy lần lượt: kiểu → lint → độ dài tệp → luật phụ thuộc (7 luật mục 2.3) → Vitest có ngưỡng độ phủ → `content:check` → build → `check-bundle-secrets` → `codemap` và `texts:doc` (so với bản trong kho). Lệnh riêng: `pnpm audit --prod`, quét bí mật (Q4). Viết `tools/check-file-size`, `tools/check-bundle-secrets`. Tệp CI `.github/workflows/ci.yml` viết sẵn, chạy khi có kho GitHub | Mỗi kiểm tra có **một lần thử vi phạm cố ý** chứng minh nó chặn thật, rồi gỡ |
| **0.3 `packages/codes`** | `parseCode`, `formatCode`, mã báo cáo (`G UU L 0`, `G UU 0 0`), `resolveShortCode` (3 số cuối theo Unit hiện tại), kiểm giới hạn Khối 6–9, Unit 1–99, Lesson 1–9, Task 1–9. Phân tích mã chỉ ở đây (Spec 3.1) | Test phủ mọi nhánh |
| **0.4 `packages/content`** | (a) Lược đồ Zod 14 Task Form, mỗi form tách `public/` và `private/` theo Spec 8 và 13.1b. (b) `formDef` mỗi form: nhóm chữ, tham số và mặc định, theo Danh mục chữ. (c) Danh mục chữ và 43 câu Coach, kèm hàm ghép 3 lớp (Cấu hình → Task Form → bài) có kiểm biến `{…}` và chỉ cho `<b>`. (d) `toPublic()` lọc đáp án **bằng lược đồ công khai** (cho phép liệt kê, không phải liệt kê để loại). (e) `checkTask()` trả 2 loại kết quả: lỗi cấu trúc và việc chặn xuất bản theo 13.3 (đủ khóa, gợi ý 3 bậc, audio có đoạn, mã liên kết tồn tại, không còn "…", không còn lời sửa AI nháp, `provisional` khi Admin bật cờ). (f) Liên kết `saveFor`/`from` trong tệp nội dung ghi bằng mã cho dễ đọc; khi nạp vào D1 thì đổi sang `task_id` (ADR 0005) | Mỗi form có test "bản công khai không còn trường đáp án" |
| **0.5 Nội dung đợt 1** | Soạn 14 bài chuẩn (mục 9.2) vào `content/gsec6-u1/` từ sách, gắn `provisional`; gợi ý bậc 3 và lời sửa Claude viết để trạng thái AI nháp. Xuất **bảng tóm tắt đợt 1** (mã, đề rút gọn, đáp án, gợi ý 3 bậc, chỗ giả định) vào `docs/Nội dung đợt 1.md` để chủ dự án duyệt | 14 tệp qua lược đồ; `content:check` liệt kê đúng các việc chặn xuất bản |
| **0.6 `packages/ui`** | Token (Bộ tiêu chuẩn A7: màu, khoảng cách, cỡ chữ); nút điện thoại 44/32/64 và nút nghe tròn 32; nút máy tính 36/28, nút chính #8B0450, nút nguy hiểm chữ đỏ; icon Lucide qua một chỗ | Test cỡ nút theo bậc |
| **0.7 `apps/api`** | Hono, chia `routes/ → policy/ → domain/ → db/`; lược đồ Drizzle đủ bảng mục 5 và Spec 14.2 (gồm `audio_asset`); migration `0000`; `tools/content-seed` nạp tệp nội dung vào D1 cục bộ (sinh `id`, đổi liên kết sang `task_id`, nạp chữ Task Form làm phiên bản 1); `GET /api/health` | Migration chạy trên D1 cục bộ; nạp 14 bài; health trả OK |
| **0.8 Bảo mật nền** (mục 8.1) | Băm mật khẩu PBKDF2-SHA256 100.000 vòng (ADR 0003); tạo và băm token phiên 256 bit; cookie `HttpOnly`, `SameSite=Lax`, `Secure`; middleware kiểm Origin cho yêu cầu ghi; tiêu đề bảo mật và CSP chặt; middleware Zod cho dữ liệu vào; mã hóa trường `enc:v1:` với `DATA_KEY`, thiếu khóa ngoài `dev` thì dừng (ADR 0004); Durable Object bộ đếm (khóa 5 lần sai/15 phút theo tên, 100 lần/15 phút theo IP); ghi `audit_log`; xử lý lỗi không ghi dữ liệu cá nhân vào log; test liệt kê route: mọi route có lớp `policy` | Mỗi khối có test; chưa có route đăng nhập (GĐ1 dùng lại các khối này) |
| **0.9 Hai app giao diện** | `apps/student` và `apps/console`: Vite + React, khung trống dùng token và nút của `packages/ui`, gọi `/api/health`. Mục đích: có bản build thật để `check-bundle-secrets` và luật phụ thuộc kiểm | Chạy `pnpm dev`, mở được cả hai trên trình duyệt |
| **0.10 Môi trường** | `wrangler.toml` 3 môi trường (`dev` chạy cục bộ; `staging`, `production` để chỗ trống cho id tới khi có tài khoản C3); `.dev.vars.example` (chỉ tên biến, không giá trị) | `wrangler dev` chạy cục bộ với D1, R2, Durable Objects giả lập |
| **0.11 Tài liệu** | `README.md` v2 (cách chạy); cập nhật `SECURITY.md`; sinh lại `docs/Bản đồ mã nguồn.md` và `docs/Danh mục chữ Task Form.md` từ mã; ghi 0.1.0 vào `Lịch sử phiên bản.md` khi đóng GĐ0 | Tài liệu khớp mã |

**Thứ tự:** 0.1 → 0.2 → 0.3 → 0.4 → 0.5 (bắt đầu soạn song song từ khi lược đồ của form tương ứng xong) → 0.6 → 0.7 → 0.8 → 0.9 → 0.10 → 0.11. Cổng chất lượng (0.2) dựng trước mã, để mọi tệp sau đều qua cổng ngay từ đầu.

#### 12.0.3. Xong khi

1. `pnpm run check` xanh với mọi ngưỡng của mục 6. Mỗi kiểm tra đã được thử vi phạm cố ý và chặn đúng.
2. 14 bài chuẩn qua lược đồ. `content:check` không có lỗi cấu trúc, chỉ còn các việc chặn xuất bản đã biết (AI nháp, `provisional`, thiếu audio).
3. Có test chứng minh bản công khai của cả 14 form không có trường đáp án. `check-bundle-secrets` chặn được một đáp án cài thử vào bản build `student`.
4. Migration `0000` chạy được trên D1 cục bộ. Nạp 14 bài xong thì liên kết 60115→60116 trỏ `task_id`, và đổi `code` của 60115 không làm gãy liên kết (test theo ADR 0005).
5. Các khối bảo mật ở bước 0.8 có test đạt.
6. Chủ dự án duyệt bảng tóm tắt đợt 1, và chạy thử `pnpm dev` thấy hai app mở được.

#### 12.0.4. Kiểm thử

- **Đơn vị (Vitest):**
  - `codes`: mọi mã hợp lệ và không hợp lệ ở biên (Khối 5 và 10, Unit 0 và 100, Task 0), mã báo cáo, 3 số cuối khớp 0, 1 hoặc nhiều bài.
  - `content`: mỗi form có một bài đúng và các bài thiếu trường; `toPublic()` cho cả 14 form; `checkTask()` cho từng điều kiện 13.3; ghép chữ 3 lớp (thiếu biến, thẻ lạ).
  - Bảo mật: băm và so mật khẩu, token, Origin, mã hóa và giải mã `enc:v1`, thiếu `DATA_KEY`, bộ đếm khóa theo tên và theo IP.
- **Cần D1 (`apps/api/test/`):** migration; nạp nội dung; đổi `code` giữ liên kết; ghi `audit_log`.
- **Mức test khi đóng GĐ0:** Mức 2 (`pnpm run check` đầy đủ). Chưa có e2e vì chưa có màn hình nào.
- **Duyệt tay:** chủ dự án đọc `docs/Nội dung đợt 1.md`; mở hai app qua `pnpm dev`.

#### 12.0.5. Rủi ro và giải pháp (cao xuống thấp)

| # | Rủi ro | Giải pháp |
|---|---|---|
| R1 | Lược đồ nội dung thiếu trường mà bài sau mới lộ ra | Đợt 1 phủ đủ 14 form. Lược đồ được phép thêm trường ở GĐ1–3: thêm trường tùy chọn, không đổi nghĩa trường cũ; nếu phải đổi thì viết lệnh chuyển dữ liệu cho mọi tệp đã soạn |
| R2 | Đường dẫn có dấu tiếng Việt và dấu cách (`Claude Code`, `Tài liệu`) làm hỏng công cụ trên Windows | Mã đặt ở gốc, không nằm trong `Tài liệu/`; thử `pnpm run check` ngay ở bước 0.1; script luôn đặt đường dẫn trong ngoặc kép; tên tệp mã chỉ dùng chữ không dấu |
| R3 | Công cụ không hợp phiên bản (v1 phải lùi TypeScript vì dependency-cruiser) | Chọn bản ổn định mà mọi công cụ hỗ trợ, ghim trong `package.json`, ghi lý do vào Lịch sử phiên bản |
| R4 | Ngưỡng độ phủ chặn quá sớm khi gói còn ít mã | Ngưỡng áp ngay cho `codes` và `content`; ngưỡng toàn kho áp từ khi có app đầu tiên chạy (bước 0.9) |
| R5 | Chưa có tài khoản Cloudflare: chưa kiểm được giới hạn CPU khi băm 100.000 vòng, chưa có staging | Chạy hết bằng `wrangler dev` cục bộ; đo thời gian băm cục bộ và ghi lại; kiểm trên Cloudflare thật khi có tài khoản (C3). Lưu ý: Durable Objects và CPU cho PBKDF2 cần gói trả phí |
| R6 | Nội dung đợt 1 hiểu sai sách (tranh, biểu đồ không đọc được) | Mọi tệp `provisional`; chỗ giả định ghi rõ trong bảng tóm tắt để chủ dự án sửa |
| R7 | Danh mục chữ v1 có chữ đã lỗi thời so với Spec v2 (Show answer, Tap, điểm bài mở) | Khi nhập lại, rà từng nhóm với Spec v2 và Bộ tiêu chuẩn; bỏ khóa trái Spec và ghi danh sách khóa đã bỏ |

#### 12.0.6. Câu hỏi trước khi viết mã (đã chốt 2026-12-21 theo cột Đề xuất)

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Git: `git init` ngay ở `GSEC6-v2\` không? Làm trên nhánh nào? | `git init` ở bước 0.1, nhánh `main`. Chỉ commit khi chủ dự án ra lệnh (CLAUDE.md) |
| Q2 | Ngưỡng độ phủ (mục 6) | Duyệt như đề xuất: `codes`, `content`, `grading` dòng ≥ 90%, nhánh ≥ 85%; toàn kho dòng ≥ 80%, nhánh ≥ 75% |
| Q3 | Vị trí `CLAUDE.md` | Chuyển ra gốc để tự nạp; để một dòng trỏ ở `Tài liệu/CLAUDE.md` |
| Q4 | Quét bí mật: cài gitleaks (tải tệp chạy từ GitHub của gitleaks) hay chỉ chạy ở CI | Chỉ chạy ở CI khi có kho GitHub; cục bộ dùng `check-bundle-secrets` và `.gitignore`. Cài gitleaks cục bộ thì chủ dự án tự cài |
| Q5 | Bảng tóm tắt đợt 1 để ở đâu | `docs/Nội dung đợt 1.md`, giữ làm hồ sơ duyệt |

#### 12.0.7. Kết quả (2026-12-21, v0.1.0 — chờ chủ dự án duyệt tay)

**Tiêu chí xong (12.0.3):**

| # | Tiêu chí | Kết quả |
|---|---|---|
| 1 | `pnpm run check` xanh, mỗi kiểm tra đã thử vi phạm cố ý | Đạt: 11 bước, 34 giây; 12 lần thử vi phạm (kiểu, màu hex trong mã, `fetch` ngoài adapters, tệp 451 dòng, màu hex trong CSS, student import đáp án, app import lẫn nhau, độ phủ, trường sai tên, đáp án trong bản build, sửa tay hai tệp sinh) đều bị chặn |
| 2 | 14 bài chuẩn qua lược đồ | Đạt: 0 lỗi cấu trúc; việc chặn xuất bản đúng dự kiến (lời sửa AI nháp ở 60115, 60154, 60165; mã nhận 60155, 60166 thuộc đợt 4) |
| 3 | Bản công khai không có đáp án; bắt được đáp án cài thử | Đạt: test cho cả 14 form (giá trị "SECRET", tên trường riêng, trường lạ chèn thêm); `check-bundle-secrets` dò 307 chuỗi riêng |
| 4 | Migration chạy trên D1; đổi mã 60115 không gãy liên kết | Đạt: 22 bảng; đổi 60115 → 60117 → 72315, 60116 vẫn trỏ đúng, có `audit_log` |
| 5 | Khối bảo mật có test | Đạt: 225 test toàn kho, độ phủ dòng 94%, nhánh 94% |
| 6 | Chủ dự án duyệt bảng đợt 1 và chạy `pnpm dev` | **Chờ** |

**Điểm lệch và phát hiện khi làm:**
- Công cụ: TypeScript 6.0.3 (typescript-eslint chưa hỗ trợ TypeScript 7); pnpm 12 phải khai báo `allowBuilds` cho `esbuild`, `workerd`; test D1 dùng `getPlatformProxy` của wrangler (API của Miniflare 5 đã đổi).
- R1 xảy ra đúng như dự kiến: dữ liệu thật 60164 cần **gợi ý theo từng vị trí** (Spec 8.2) nên lược đồ `order.label` thêm trường `placeHints`.
- R2 xảy ra: đường dẫn có dấu cách làm hỏng tham số khi gọi wrangler qua shell Windows; lệnh nạp gọi thẳng wrangler bằng Node với đường dẫn tương đối.
- Cổng 8787 và 5173 trên máy bị ứng dụng khác chiếm; GSEC dùng 8790 (API), 5180 (học sinh), 5181 (console).
- R5: băm PBKDF2 100.000 vòng mất khoảng 50 ms CPU ở máy, vượt 10 ms của gói Workers miễn phí: **bắt buộc gói trả phí** (C3).
- R7: danh mục chữ v1 đã rà, không còn chữ trái Spec v2; đổi một câu: `chat.reportNotFoundVi` bỏ mã cố định "601x0 / 60100" (thành "mã Lesson tận cùng bằng 0, mã Unit tận cùng bằng 00") để không gắn Unit 1.
- Nội dung lưu trong D1 không chứa `code`; liên kết `saveFor`/`from` lưu `task.id`. Liên kết tới mã chưa có (60155, 60166) bị bỏ khỏi bản nạp và được báo; nạp lại khi có đợt 4.
- Bài còn việc chặn xuất bản được nạp ở trạng thái nháp (11 xuất bản, 3 nháp).
- Bản build học sinh 227 KB (72 KB gzip), phần lớn là React.

**Đề xuất chờ duyệt (đã cài làm mặc định, đổi được):**
- Mật khẩu học sinh tối thiểu 8 ký tự (ADR 0003 chỉ quy định Giáo viên/Admin ≥ 12).
- Phiên học sinh hết hạn sau 30 ngày không dùng (nhân viên 8 giờ theo mục 8.1); mọi phiên tối đa 30 ngày.
- Gợi ý (3 bậc) thuộc phần riêng: máy chủ trả từng bậc khi học sinh sửa lỗi, không gửi trước.

### 12.1. GĐ1 — Khung học sinh + Chọn **[Chốt 2026-12-21: chủ dự án duyệt kế hoạch và cả 6 đề xuất Q1–Q6]**

**Căn cứ:** Spec 2.2–2.3, 3.1, 4, 5, 6.1, 7, 8.1, 9, 10.1, 13.1, 14, 15; Bộ tiêu chuẩn A1–A7, B1, D1 và các mục "Cập nhật" về Chọn; ADR 0001–0005; kết quả GĐ0 (12.0.7). Mốc phiên bản: **0.2.x**.

#### 12.1.1. Mục tiêu

Học sinh đăng nhập trên điện thoại, mở mã bằng keypad hoặc ô "Ask your Coach…", làm trọn **23 mã Chọn** (16 ma trận, 6 ngân hàng, 60186 không chấm): card làm bài → First try → Try again theo bậc thang → card kết thúc → Coach nhắc mã kế tiếp. Chấm ở máy chủ; App không bao giờ nhận đáp án trước card kết thúc. Admin có đủ công cụ tối thiểu để tạo tài khoản và xuất bản bài.

Đây là giai đoạn dựng **khung dùng chung** cho mọi dạng sau: chat, keypad, card, bộ neo cuộn, bậc thang, khuôn Cả bài, card kết thúc, chữ lấy từ Task Form. GĐ2–3 chỉ thêm module dạng bài.

**Không làm ở GĐ1:** khuôn Từng đơn vị, Speak/Type, ghi âm, AI (Coach trả lời tự do chỉ bằng câu cố định `chat.fixed`), menu ☰ và vào lớp, mã báo cáo (nhập `G UU L 0` thì Coach trả `chat.later`), trang Giáo viên, trình soạn bài của Admin, Zalo, khen thưởng.

#### 12.1.2. Các bước

| Bước | Việc | Sản phẩm |
|---|---|---|
| **1.1 Nội dung đợt 2** | Soạn 20 mã Chọn còn lại (mục 9.2) từ sách, cờ `provisional`; ba bài nghe có script tự viết (60161, 60162, 60183) và ba bài cần tranh (60112, 60172, 60181) ghi rõ giả định; bảng tóm tắt `docs/Nội dung đợt 2.md`. Làm song song với các bước sau | 34 tệp qua `content:check`; chủ dự án duyệt theo Lesson |
| **1.2 `packages/grading`** | Hàm chấm thuần cho `choose.matrix`, `choose.bank` (kể cả `reuse` và bài ghép 1–1 khóa chữ đã thuộc câu khác), `choose.noKey`; khóa dần lựa chọn sai; bậc gợi ý kế (riêng câu, rồi gợi ý chung, rồi chữ mặc định của Task Form); nhãn lượt (1st try ✓, 2nd–3rd try ✓, 4th try+); dòng kết thúc ("Perfect — first try!" / "x of y on the first try" / "Saved!") | Độ phủ ≥ 90% dòng, ≥ 85% nhánh |
| **1.3 Tài khoản và phiên** | `POST /api/auth/login` (username hoặc email; khóa theo tên và IP bằng `Limiter`; ghi đăng nhập sai), `logout`, `GET /api/me`, đổi mật khẩu (bắt buộc ở lần đầu và sau khi Admin đặt lại); middleware phiên (hết hạn khi rảnh, làm mới `last_seen_at`); TOTP cho Admin; lệnh `pnpm account:create` cho máy dev | Test 401/403 cho mọi route mới (mục 8.2) |
| **1.4 API làm bài** | `GET /api/tasks` (mã của Unit hiện tại kèm dấu đã xong, cho chip Lesson và 3 số cuối); `GET /api/tasks/:code` (bản công khai + chữ và tham số đã ghép 3 lớp; dạng chưa hỗ trợ thì trả `later`); lượt làm: bắt đầu (ghim `task_version` và `form_version`), nộp lần đầu, sửa từng câu, kết thúc (lúc này mới trả đáp án hoàn chỉnh), bỏ dở khi Switch (B2), Reset (giữ lịch sử, 4.4); mã kế tiếp theo Task ID trong cùng Unit (B10) | Chấm < 300 ms phía Worker (Spec 14.4); test "không có đáp án trước card kết thúc" |
| **1.5 Thành phần `packages/ui`** | Card (tiêu đề 40px), dòng trạng thái giữ chỗ, dải kết quả, ô gợi ý (số lần, "Tiếng Việt" từ lần 2), lưới ô chọn và bảng ma trận (ô 44px), chip chat 34px, bong bóng Coach và học sinh, keypad, nhắc trên nút Submit 2,6 giây, bộ neo cuộn (mép dưới cách ô nhập 26px, ResizeObserver, không kéo khi học sinh đã cuộn lên) | Test hiển thị và cỡ |
| **1.6 `packages/task-ui`** | `registry.ts`; hợp đồng `mount(task, ctx)` → `onDone(result)` (ctx gọi API, task-ui không gọi mạng, luật 6); khuôn **Cả bài** (làm bài → First try → Try again → kết thúc); ba module Chọn; card kết thúc (See details, Reset); mọi chữ lấy từ ctx (Task Form) | Mỗi module chạy mọi mã cùng dạng chỉ bằng dữ liệu |
| **1.7 App học sinh** | Màn đăng nhập và đổi mật khẩu (C4: thiết kế theo Spec 15, khổ 375); chat; keypad (5 ô số, chip Lesson, 3 số cuối, Open khi hợp lệ); ô Ask your Coach nhận mã 5 số và 3 số cuối; mở bài; Keep going / Switch; card cũ thu thành dòng "✓ …"; "Ready for the next one?" kèm chip | Chạy trên khổ 375×812 và điện thoại thật |
| **1.8 Bài nghe tổng** (theo Q1) | Card Listen hai lượt (Spec 5.4), bảng đáp án hiện sau lượt 1, Listen đi theo bước sửa, Script ở card kết thúc; nguồn audio **giả lập** vì chưa có audio thật (Spec 16.2) | 7 mã nghe chạy trọn |
| **1.9 Console tối thiểu** | Đăng nhập + TOTP; Tài khoản (tạo học sinh/giáo viên, đặt lại mật khẩu tạm, khóa); danh sách Task theo Task ID có nút Xuất bản / Gỡ xuất bản (chạy `checkTask`, ghi `audit_log`); nút chuẩn 36/28 | Mọi thao tác Admin có nhật ký |
| **1.10 E2E và phép đo** | Playwright (khổ 375×812 và máy tính, cổng riêng 8890/5280/5281); axe (WCAG 2.1 AA); `e2e/measure/`: cỡ nút đúng bậc, mép card cách ô nhập 26px ở mọi bước, dòng trạng thái không đổi chiều cao card, nhắc trên Submit 2,6 giây, không có nút Show answer; luồng: đăng nhập, đổi mật khẩu, mở cả 23 mã, sửa lỗi tới đúng, Switch, Reset; dò mạng: không phản hồi nào trước card kết thúc chứa đáp án | `pnpm e2e` đạt |
| **1.11 Điện thoại thật** (theo Q2) | Thử trên một iPhone (Safari) và một Android cũ (Chrome): bàn phím ảo, cuộn chat, bộ neo cuộn | Chủ dự án duyệt tay |
| **1.12 Tài liệu** | Ghi quyết định mới vào Spec; danh sách kiểm thử tay riêng cho GĐ1 (phần A và D1, theo Spec hiện hành); README; `Lịch sử phiên bản` 0.2.x | |

**Thứ tự:** 1.2 và 1.3 trước (làm song song được) → 1.4 → 1.5 → 1.6 → 1.7 → 1.8 → 1.9 → 1.10 → 1.11 → 1.12. Bước 1.1 chạy song song từ đầu, phải xong trước 1.10.

#### 12.1.3. Xong khi

1. **23 mã Chọn chạy trọn** trên khổ 375×812 và trên điện thoại thật, từ nhập mã tới card kết thúc, kể cả bước sửa và Reset.
2. **Phép đo giao diện đạt:** nút 44/32/64, mép card 26px ở mọi bước, card không đổi chiều cao khi hiện trạng thái hay nhắc thiếu.
3. **Không có đáp án trong dữ liệu tải về:** cả bản build lẫn mọi phản hồi API trước card kết thúc.
4. **Phân quyền:** chưa đăng nhập không mở được bài; học sinh không gọi được API Admin; đăng nhập sai 5 lần bị khóa 15 phút.
5. **Admin:** tạo được tài khoản học sinh, học sinh đăng nhập và bị buộc đổi mật khẩu; Admin xuất bản được bài; có `audit_log`.
6. **Kiểm thử:** `pnpm run check` (Mức 2) và `pnpm e2e` (Mức 3) đạt.
7. **Duyệt tay:** chủ dự án duyệt nội dung đợt 2 và chạy thử trên điện thoại.

#### 12.1.4. Kiểm thử

- **Đơn vị:**
  - Chấm Chọn theo từng dạng: lựa chọn bị khóa, gợi ý theo bậc, nhãn lượt, dòng kết thúc, ghép 1–1 khóa chữ đã dùng.
  - Ghép chữ Task Form ba lớp cho từng phản hồi.
  - Băm mật khẩu và phiên trong luồng đăng nhập; TOTP (cửa sổ thời gian, mã dùng lại).
- **API (D1 thật qua wrangler):**
  - Luồng lượt làm đầy đủ.
  - Lượt làm ghim phiên bản: xuất bản bản mới giữa chừng không đổi lượt đang làm.
  - Bỏ dở, Reset giữ lịch sử.
  - 401/403 cho mọi route.
  - Khóa đăng nhập qua `Limiter`. Cần chạy Worker thật để có Durable Object, không chỉ proxy D1 như ở GĐ0.
- **E2E và phép đo:** như bước 1.10.
- **Duyệt tay:** danh sách kiểm thử tay GĐ1 (bước 1.12).

#### 12.1.5. Rủi ro và giải pháp (cao xuống thấp)

| # | Rủi ro | Giải pháp |
|---|---|---|
| R1 | Bộ neo cuộn chạy sai trên Safari iOS khi bàn phím ảo bật (v1 sửa nhiều lần) | Dựng bộ neo ở 1.5 trước mọi card; đo bằng Playwright WebKit; thử máy thật sớm ở 1.11, không để cuối |
| R2 | Lộ đáp án qua phản hồi API (gợi ý bậc 3 chứa đáp án, trạng thái đúng/sai đủ để suy ra khóa) | Lọc phản hồi bằng lược đồ công khai riêng cho từng bước; e2e dò mạng; người soạn duyệt gợi ý bậc 3 không nói thẳng đáp án |
| R3 | Phạm vi phình (GĐ1 cỡ L) | Bám mục "Không làm ở GĐ1"; mỗi bước xong mới sang bước sau; báo ngay khi phải thêm |
| R4 | Kiểm thử Durable Object và cookie phiên cần Worker thật | Dùng `unstable_startWorker` của wrangler cho test API; e2e chạy trên `wrangler dev` |
| R5 | Đáp án đợt 2 sai do không xem được tranh (60112, 60172, 60181) và script tự viết (60161, 60162, 60183) | Cờ `provisional`; bảng tóm tắt ghi rõ giả định; chủ dự án kiểm theo sách |
| R6 | Cookie `Secure` và micro cần HTTPS khi thử trên điện thoại | GĐ1 chưa dùng micro; thử qua mạng LAN bằng HTTP ở môi trường dev (cookie dev không đặt `Secure`), hoặc staging theo Q2 |

#### 12.1.6. Câu hỏi trước khi viết mã (đã chốt 2026-12-21 theo cột Đề xuất)

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | 7 mã Chọn là bài nghe tổng (60111, 60112, 60123, 60161, 60162, 60182, 60183). Thanh phát audio đang xếp ở GĐ2, nên GĐ1 chưa "chạy trọn" được 7 mã này | **Đưa thanh phát audio (Listen hai lượt + Script) lên GĐ1**, dùng audio giả lập. GĐ2 chỉ còn Sắp xếp và Trả lời ngắn. Tránh phải dựng khuôn Cả bài hai lần |
| Q2 | Thử trên điện thoại thật bằng cách nào | GĐ1: mở qua mạng LAN tới máy dev (không cần HTTPS vì chưa có micro). Mở kho GitHub riêng tư và staging khi có tài khoản Cloudflare (C3), muộn nhất trước GĐ3 vì micro cần HTTPS |
| Q3 | Ba đề xuất còn treo từ GĐ0 | Duyệt cả ba: mật khẩu học sinh ≥ 8 ký tự; phiên học sinh hết hạn sau 30 ngày không dùng; gợi ý 3 bậc thuộc phần riêng, máy chủ trả từng bậc |
| Q4 | TOTP cho Admin | Có ở GĐ1. Bắt buộc ở staging và production; ở dev được tắt để thử nhanh |
| Q5 | Ô "Ask your Coach…" khi học sinh gõ câu không phải mã | GĐ1 chỉ trả câu cố định `chat.fixed` (nhắc gõ mã); Coach trả lời tự do bằng AI để GĐ3, phạm vi theo O2 |
| Q6 | Màn đăng nhập và đổi mật khẩu chưa có phác thảo (C4) | Claude thiết kế theo Spec 5 và 15, chụp ảnh khổ 375×812 để chủ dự án duyệt trước khi làm tiếp bước 1.7 |

#### 12.1.7. Kết quả (2026-12-21, v0.2.0, chưa commit)

**Đã làm:** bước 1.1–1.10 và 1.12. Bước 1.11 (điện thoại thật) và mục 7 của 12.1.3 (duyệt nội dung đợt 2, ảnh màn đăng nhập Q6) chờ chủ dự án.

| Điều kiện "xong" (12.1.3) | Kết quả |
|---|---|
| 1. 23 mã Chọn chạy trọn | Đạt trên khổ 375×812 (e2e mở đủ 23 mã, mỗi mã có câu sai → bậc thang sửa → card kết thúc; 7 bài nghe chạy với audio giả lập). Điện thoại thật: chờ duyệt tay (G1.15) |
| 2. Phép đo giao diện | Đạt: mọi nút 44/32/34/30 ở App học sinh, 36/28 ở Console; mép card 26px ở card làm bài, Try again, sau card kết thúc; card không đổi chiều cao khi nhắc thiếu và khi hiện "Not yet."; nhắc trên Submit 2,2–3,4 giây (đặt 2,6) |
| 3. Không có đáp án trong dữ liệu tải về | Đạt: `check-bundle-secrets` (bản build) và e2e dò mọi phản hồi `/api/` trước card kết thúc của 23 mã (không có `key`, `h`, `fullLines`, `script`, câu đầy đủ hay lời script) |
| 4. Phân quyền | Đạt: test API 401/403 cho mọi route mới; e2e: chưa đăng nhập 401, học sinh gọi API Admin 403, sai 5 lần bị khóa |
| 5. Admin | Đạt: e2e tạo học sinh → học sinh bị buộc đổi mật khẩu; xuất bản, gỡ xuất bản, bài còn lỗi kiểm bị chặn; `audit_log` có test API |
| 6. Kiểm thử | Đạt: `pnpm run check` (325 test, độ phủ dòng 97,3%, nhánh 92,9%), `pnpm e2e` 12/12 |
| 7. Duyệt tay | Chờ chủ dự án: `docs/Danh sách kiểm thử tay.md` mục "GĐ1", `docs/Nội dung đợt 2.md`, `docs/Ảnh GĐ1/` |

**Điểm lệch so với kế hoạch và việc phát sinh:**
- Thứ tự thực hiện: nội dung đợt 2 làm sau giao diện (kế hoạch cho phép song song, chỉ cần xong trước 1.10).
- R4: test API dùng `Limiter` thật (lớp Durable Object) với kho trong bộ nhớ thay cho `unstable_startWorker`; e2e chạy trên `wrangler dev` có Durable Object thật.
- e2e chạy **bản build** qua `vite preview` (Vite 8 không cho hai dev server cùng dự án chạy song song với `pnpm dev`), dùng Chrome cài sẵn (không tải trình duyệt). Chưa đo bằng WebKit (R1): bù bằng thử iPhone thật ở G1.15.
- Proxy `/api` của Vite giữ header Host (`changeOrigin: false`); bản trước dùng dạng viết tắt nên lớp kiểm Origin chặn mọi yêu cầu ghi khi chạy `pnpm dev`. Vite mở cổng ra mạng LAN (`host: true`) để thử điện thoại (Q2).
- Header App học sinh tạm có nút đăng xuất vì menu ☰ chưa thuộc GĐ1 (ghi Spec 18.3, chờ duyệt).
- Cookie dev không phân biệt cổng nên phiên học sinh mở được Console ở máy dev; Console nay không nhận phiên học sinh (production là hai hostname nên không gặp).
- Tham số `?audio=fast` (audio giả lập chạy nhanh 40 lần) chỉ để e2e; bỏ khi có audio thật.
- Chưa đo "chấm < 300 ms phía Worker" (Spec 14.4); đo ở staging khi có tài khoản Cloudflare (C3).
- `pnpm audit`: 1 lỗ hổng mức trung bình ở esbuild cũ trong `drizzle-kit` (chỉ chạy khi sinh migration), dưới ngưỡng chặn "high".

### 12.2. GĐ2 — Sắp xếp, Trả lời ngắn **[Chốt 2026-12-22: chủ dự án duyệt kế hoạch và cả 6 đề xuất Q1–Q6]**

**Căn cứ:** Spec 4.2–4.3, 5.2–5.5, 6.1–6.2, 7, 8.2–8.3, 9, 13.3, 16.2; Bộ tiêu chuẩn A3–A5, B1–B2, D2–D3 và các mục "Cập nhật", "Câu tuần tự", "Quy chuẩn nút"; ADR 0002, 0005; kết quả GĐ1 (12.1.7); sách trang 14, 15, 17, 20, 21, 23. Mốc phiên bản: **0.3.x**. Cỡ: M.

#### 12.2.1. Mục tiêu

Học sinh làm trọn thêm **7 mã** trên khung đã có, đưa tổng số lên **30 mã**:

| Task Form | Mã | Khuôn | Nội dung |
|---|---|---|---|
| `order.label` | 60144 (2 dãy), 60164 (câu đầu cố định) | Cả bài | 60164 có từ đợt 1; 60144 soạn ở GĐ2 |
| `order.pieces` | 60163 | Từng đơn vị | có từ đợt 1 |
| `short.blanks` | 60131 | Cả bài | có từ đợt 1 |
| `short.sentence` | 60133, 60134, 60174 | Từng đơn vị | 60174 có từ đợt 1; 60133, 60134 soạn ở GĐ2 |

Phần dùng lại lâu dài là **khuôn Từng đơn vị** (dải ô, sửa ngay trong card, xem lại, card ở lại sau câu cuối) và **bộ nhập Speak/Type**. GĐ3 dựng Nói theo mẫu và Sản phẩm mở trên đúng hai phần này.

**Không làm ở GĐ2:** ghi âm thật và xin quyền micro, chuyển giọng nói thành chữ thật, `packages/adapters`, AI, các dạng Nói và Mở (GĐ3); trình soạn của Admin (GĐ4). **Không đổi lược đồ D1** (không có migration mới): `attempt.state`, `attempt_unit.answers` và `input_mode` đã đủ chỗ.

#### 12.2.2. Phát hiện khi đọc sách bằng ảnh (2026-12-22)

Trước đây chỉ trích được chữ của `GSEC6-U1.pdf`, nay xem được cả tranh và biểu đồ. Vì vậy một số chỗ "giả định" ở Spec 16.2 có câu trả lời, và **hai bài đợt 2 đang sai đáp án**:

| Mã | Trong sách | Dữ liệu hiện tại | Việc |
|---|---|---|---|
| 60134 | Số ngày Minh làm: câu 1 = 2 (Tue, Thu); 2 = 0; 3 = 4; 4 = 5; 5 = 2 (Mon, Fri) → sometimes, never, usually, always, sometimes | chưa soạn | Soạn theo biểu đồ, không còn là giả định |
| **60112** | A cặp, B thước, C máy tính, D hộp bút, E com-pa, **F bút chì**, G tẩy, H gọt bút chì. Không có tranh quyển vở | **Sai:** 7/8 cặp từ–tranh không khớp; có từ "notebook" không có tranh | Sửa từ và cặp ghép. **Thứ tự 8 từ** vẫn giả định cho tới khi có audio |
| **60172** | 1 b (writing), 2 **a** (playing the piano), 3 **c** (a physics experiment), 4 **b** (dinner time), 5 b | **Sai 3/5 câu:** đang ghi 2 b, 3 a, 4 a | Sửa đáp án, câu đầy đủ, gợi ý |
| 60181 | 1 C, 2 A, 3 B | Đúng | Bỏ ghi chú giả định |
| 60141 | 1 d, 2 b, 3 c, 4 a hợp nghĩa với đoạn in | Đúng | Giữ, chờ đối chiếu đáp án in |

Việc sửa nằm ở bước 2.0 (câu hỏi Q1).

#### 12.2.3. Các bước

| Bước | Việc | Sản phẩm |
|---|---|---|
| **2.0 Sửa nội dung đợt 2** (theo Q1) | Sửa 60112, 60172; bỏ ghi chú giả định ở 60181; cập nhật `docs/Nội dung đợt 2.md` và Spec 16.2 | Đáp án khớp tranh trong sách |
| **2.1 Nội dung đợt 3** | Soạn 60133, 60134, 60144 với cờ `provisional`. 60144: A = b–c–d–a, B = b–c–d–a–e. 60133 và 60134 liệt kê mọi cách viết đúng (`do not`/`don't`; `He`/`Minh`). Gợi ý 3 bậc cho từng câu hoặc từng vị trí. Bảng tóm tắt `docs/Nội dung đợt 3.md`. Làm song song với các bước sau | 37 tệp qua `content:check` |
| **2.2 Tách phần chung khỏi dạng Chọn** | Hiện route và danh sách dạng đã hỗ trợ viết riêng cho Chọn. Chuyển thành **danh mục bộ chấm** theo Task Form (`init`, `submit`, `step`, `finish`), route chỉ tra danh mục. `SUPPORTED_FORMS` suy từ danh mục, không viết tay. Tách khung bậc thang (hàng đợi câu sai, đếm lượt, chọn gợi ý) ra dùng chung. **Chỉ đổi cấu trúc, 23 mã Chọn chạy y như cũ** | Test GĐ1 đạt mà không phải sửa; lõi không có nhánh `if (form === …)` (mục 2.2) |
| **2.3 Bộ chấm mới** (`packages/grading`) | (a) **So câu trả lời**: bỏ qua hoa thường, khoảng trắng thừa, dấu câu; đổi nháy cong `’` thành `'`; coi `7.15` và `7:15` như nhau; **không** tự sửa chính tả. (b) `order.label`: mỗi nhãn dùng một lần; sửa từng vị trí; khóa nhãn đã đúng chỗ và nhãn đã thử sai. (c) `short.blanks`: đúng khi mọi chỗ trống của câu đều đúng. (d) `order.pieces`, `short.sentence`: dùng chung bộ chấm câu, đáp án = `key` + `accept` | Độ phủ ≥ 90% dòng, ≥ 85% nhánh |
| **2.4 API** | Khuôn Cả bài dùng lại `/first` và `/repair` với lược đồ thân bài theo dạng. Khuôn Từng đơn vị thêm `POST /api/attempts/:id/unit` (câu, câu trả lời, cách nhập). Máy chủ giữ thứ tự câu: gửi câu chưa tới lượt hoặc đã xong thì 400. Ghi `input_mode` thật (nay đang ghi cứng `tap`). Mọi phản hồi lọc qua lược đồ công khai | Test 401/403/404; test không có đáp án trước card kết thúc |
| **2.5 Thành phần `packages/ui`** | Dải ô bấm được (thêm trạng thái khóa nét đứt), ô nhập chữ 44px, bộ chuyển Speak/Type 32px, nút ghi âm tròn 64px, ô You said sửa được + Again / That's right, bảng xem lại, hàng ô vị trí cho bài sắp xếp | Test hiển thị và cỡ 44/32/64 |
| **2.6 Hai module Cả bài** (`packages/task-ui`) | `order.label`: hàng ô vị trí + hàng nhãn đứng yên, câu cố định là ô xám, nhiều dãy chung một Submit; card sửa ghi "Conversation A · Place 2", chạm là nộp. `short.blanks`: 1–2 ô mỗi câu; First try lưới 2 cột; sửa bằng gõ + Submit; từ lần sửa 3 có dòng "Open your book…" | 60131, 60144, 60164 chạy trọn |
| **2.7 Khuôn Từng đơn vị** (`flows/sequence`) | Một card cho cả bài, tiêu đề "Sentence 2 · 2/5", dải ô trên đầu. Đúng: chuyển câu sau 0,7 giây. Sai: **chính card đó** chuyển sang bước sửa. Bấm ô đã xong để xem lại, chỉ xem. Sau câu cuối card ở lại với dòng "Tap a number…", card kết thúc hiện bên dưới. Đổi Speak/Type tại chỗ, nhớ lựa chọn theo dạng bài trên máy | Một khuôn cho 4 mã, chỉ khác dữ liệu; GĐ3 dùng lại được |
| **2.8 Speak giả lập** (theo Q2) | Chạm mic → đếm giây → chạm dừng → "Converting…" → ô You said **trống**, học sinh gõ câu vừa nói → That's right → mới chấm. Không xin quyền micro, không thu tiếng. Bộ ghi âm truyền qua `ctx`, GĐ3 chỉ thay bộ thật | Đủ các bước giao diện của bài nói |
| **2.9 Card kết thúc** | Thêm dòng "Order 4 – 2 – 5 – 1 – 3" và các câu theo thứ tự đúng, tách theo dãy; câu đúng của bài viết câu; lời giải thích (`why`) theo Q4 | Khớp Spec 8.2–8.3 |
| **2.10 E2E và phép đo** | 30 mã chạy trọn, có câu sai rồi sửa. Dò mạng: không phản hồi nào trước card kết thúc chứa `key`, `accept`, `sentences`, `fullLines`, `why`. Đo mép card 26px ở **mọi bước** của khuôn Từng đơn vị (đổi Speak/Type, You said, bước sửa, xem lại, sau câu cuối). axe cho các card mới | `pnpm e2e` đạt |
| **2.11 Tài liệu** | Mục "GĐ2" trong Danh sách kiểm thử tay; ghi quyết định vào Spec; bản đồ mã, README, Lịch sử phiên bản 0.3.0; ảnh màn hình `docs/Ảnh GĐ2/` | |

**Thứ tự:** 2.0 → 2.2 → 2.3 → 2.4 → 2.5 → 2.6 → 2.7 → 2.8 → 2.9 → 2.10 → 2.11. Bước 2.1 chạy song song, xong trước 2.10. Bước 2.2 đứng trước mọi dạng mới để không phải chép luồng của Chọn thêm bốn lần.

#### 12.2.4. Điều kiện trước khi viết mã

1. Chủ dự án duyệt kế hoạch này và trả lời Q1–Q6 (xong 2026-12-22); ra lệnh viết mã.
2. **Thử GĐ1 trên điện thoại thật (G1.15)**, ít nhất phần bàn phím ảo. GĐ2 là lần đầu có ô gõ **nằm trong card**; nếu bộ neo cuộn đã lỗi trên iPhone từ GĐ1 thì phải sửa trước bước 2.7.
3. Làm trên nhánh `khanhtoan` (đã có sách và bài mẫu).

#### 12.2.5. Xong khi

1. **30 mã chạy trọn** trên khổ 375×812 (23 mã Chọn không đổi hành vi), từ nhập mã tới card kết thúc, kể cả sửa, Reset và Switch.
2. **Mép card đứng yên** (26px) ở mọi bước của cả hai khuôn; nút đúng 44/32/64.
3. **Không lộ đáp án** trong bản build và trong mọi phản hồi trước card kết thúc.
4. Khuôn Từng đơn vị: không bấm được câu chưa tới lượt; xem lại được mọi câu đã xong; đang sửa mà xem lại rồi quay về thì bước sửa còn nguyên.
5. Không có bước nào tự chấm lời nói trước khi học sinh bấm That's right.
6. `pnpm run check` (Mức 2) và `pnpm e2e` (Mức 3) đạt.
7. Chủ dự án duyệt nội dung đợt 3 và chạy thử theo danh sách "GĐ2", gồm gõ chữ trên điện thoại thật.

#### 12.2.6. Kiểm thử

- **Đơn vị:**
  - So câu: nháy cong, `7.15`/`7:15`, thiếu dấu chấm, thừa khoảng trắng, `don't`/`do not`, sai chính tả thì vẫn sai.
  - Sắp xếp: thiếu nhãn, trùng nhãn, dãy có câu cố định, hai dãy cùng sai.
  - Điền chỗ trống: câu hai chỗ đúng một nửa.
  - Lối nhắc mở sách từ lần sửa 3; nhãn lượt.
- **API (D1 thật):** thứ tự câu ở `/unit`; hai yêu cầu gửi trùng; lượt làm ghim phiên bản; `input_mode` được ghi.
- **Giao diện:** đổi Speak/Type giữa bước sửa không mất trạng thái; chữ gõ dở khi xem lại câu trước vẫn còn.
- **E2E và phép đo:** như bước 2.10.
- **Duyệt tay:** mục "GĐ2" của Danh sách kiểm thử tay.

#### 12.2.7. Rủi ro và giải pháp (cao xuống thấp)

| # | Rủi ro | Giải pháp |
|---|---|---|
| R1 | Bàn phím ảo che ô gõ hoặc làm card nhảy, nhất là Safari iOS; Playwright không giả lập được bàn phím ảo | Thử máy thật trước (12.2.4) và lại ngay sau 2.6, khi mới có ô gõ đầu tiên (60131); không để tới cuối |
| R2 | Học sinh viết đúng nhưng bị chấm sai vì thiếu cách viết trong `accept` | Quy tắc so câu ở 2.3; bảng đợt 3 liệt kê mọi cách được nhận để chủ dự án bổ sung; câu trả lời thô vẫn lưu ở `attempt_unit` để rà sau |
| R3 | Bước 2.2 làm hỏng 23 mã Chọn | Đổi cấu trúc riêng một bước, chạy đủ test GĐ1 trước khi thêm dạng mới |
| R4 | Gợi ý hoặc `why` lộ gần hết đáp án trước card kết thúc (ví dụ 60163 câu 3: "Does + your school + have + …?") | Máy chủ chỉ trả gợi ý đúng bậc; `why` xử lý theo Q4; chủ dự án duyệt gợi ý bậc 2 |
| R5 | Speak giả lập bắt học sinh gõ lại câu vừa nói, dễ gây khó hiểu khi duyệt | Chữ nhỏ cạnh You said đã có sẵn: "speech-to-text is simulated: type what you said"; ghi rõ trong danh sách kiểm thử tay |

#### 12.2.8. Câu hỏi trước khi viết mã (đã chốt 2026-12-22 theo cột Đề xuất)

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Sửa đáp án 60112 và 60172 theo tranh trong sách (12.2.2) ngay ở đầu GĐ2? | **Có.** Hai bài đang chấm sai học sinh. 60112 giữ cờ giả định riêng cho thứ tự từ |
| Q2 | Speak giả lập hoạt động thế nào khi chưa có chuyển giọng nói thật? | **Ô You said để trống, học sinh gõ câu vừa nói.** Không tự điền câu mẫu, vì như vậy phải gửi đáp án xuống máy học sinh. Speak vẫn là cách nhập mặc định, đúng Spec |
| Q3 | Bài sắp xếp đếm "x of y on the first try" theo gì? Spec và Bộ tiêu chuẩn chưa nói rõ | **Dòng kết quả đếm theo vị trí** (60164: "2 of 4", không tính câu cố định), vì đếm theo dãy thì 60164 sai một chỗ đã thành "0 of 1". Nhãn lượt ở See details ghi **theo dãy** như Bộ tiêu chuẩn |
| Q4 | Lời giải thích lỗi (`why`) hiện ở đâu? Spec có trường này nhưng không ghi chỗ hiện | **Chỉ ở See details** của card kết thúc, dưới câu đúng. Hiện sớm hơn sẽ trùng với gợi ý và dễ lộ đáp án |
| Q5 | 60133 có nhận trạng từ đứng đầu câu ("Usually, I do my homework…") không? | **Có**, trừ `often` ở câu 2 và câu hỏi 4. Đúng ngữ pháp, và 60163 đã nhận kiểu đảo tương tự. Muốn chặt theo bài học thì chỉ nhận vị trí trước động từ chính |
| Q6 | Làm trên nhánh nào? | **`khanhtoan`** như CLAUDE.md. Phiên cloud này được cấu hình ở nhánh khác, nên cần chủ dự án xác nhận trước khi đẩy lên |

### 12.3. GĐ3 — Nói và Mở **[Chốt 2026-12-22: chủ dự án duyệt kế hoạch và cả 9 đề xuất Q1–Q9]**

**Căn cứ:** Spec 3.3–3.4, 4.2–4.4, 5.2–5.5, 6, 7, 8.4–8.5, 9, 10.1, 11, 13.1a, 13.3, 14.4, 15, 16; Bộ tiêu chuẩn Phần C, D4, D5 và các mục "Cập nhật" về 60145, 60146, 60154, 60155, 60175, 60176; Kế hoạch v1 mục 2.6, 3.5–3.6; ADR 0002, 0005; mô hình đe dọa T7, T8, T10; kết quả GĐ2; sách trang 11, 13, 15, 17, 19, 21, 23, 25; tài liệu Azure Speech, Cloudflare AI Gateway và hướng dẫn của Anthropic cho sản phẩm có trẻ vị thành niên (tra 2026-12-22). Mốc phiên bản: **0.4.x**. Cỡ: L.

#### 12.3.1. Mục tiêu

Học sinh làm trọn thêm **17 mã**, đưa tổng số lên đủ **47 mã**:

| Task Form | Mã | Khuôn · chấm | Đơn vị |
|---|---|---|---|
| `repeat` | 60124 (8 từ), 60125 (4 câu), 60126 (5 dòng chant) | Từng đơn vị · Thang điểm | 17 |
| `open.write` | 60115 (4 câu), 60135 (4), 60184 (5) | Từng đơn vị · Rubric AI | 13 |
| `open.para` | 60165 | Từng đơn vị (một đoạn) · Rubric AI | 1 |
| `open.form` | 60154 (4 dòng), 60175 (7 dòng) | Cả bài · Rubric AI | 11 dòng |
| `open.dialog` | 60145 | Từng đơn vị · Khóa mềm | 4 |
| `open.ask` | 60146 | Từng đơn vị · Khóa mềm | 4 |
| `open.talk` | 60116, 60136, 60155, 60166, 60176, 60185 | Từng đơn vị · Rubric AI | 2 mỗi mã |

Trong 17 mã, 7 mã có nội dung từ đợt 1, 10 mã soạn ở đợt 4.

Ba phần dùng lại lâu dài: **bộ ghi âm thật**, **`packages/adapters`** (AI, chuyển giọng nói thành chữ, chấm phát âm; mỗi cái có bản Giả lập và bản thật) và **dữ liệu liên kết giữa các mã**.

**Chia hai phần (Q1):**
- **3A, bản 0.4.0: đủ 47 mã với dịch vụ Giả lập.** Không cần khóa hay tài khoản nào, làm được ngay.
- **3B, bản 0.4.1 trở đi: nối dịch vụ thật.** Cần Cloudflare, Azure, Claude (C3).

**Không làm ở GĐ3:** màn Cấu hình, Giám sát, trình soạn, xuất bản cả cặp, cờ "Cần rà lại" (GĐ4); trang Giáo viên và quyền nghe ghi âm (GĐ4); lưu bản ghi âm (Q2); audio mẫu thu thật (GĐ5); chấm nhịp chant (O6); mã báo cáo.

#### 12.3.2. Phát hiện khi chuẩn bị (2026-12-22)

| # | Phát hiện | Hệ quả | Xử lý |
|---|---|---|---|
| F1 | 3 mã đã soạn (60115, 60154, 60165) và 3 mã sắp soạn (60135, 60175, 60184) có lời sửa ở trạng thái **AI nháp**. Kiểm tra 13.3 chặn xuất bản nên App không mở được 6 mã này | Không đủ 47 mã nếu chưa duyệt lời sửa | Q3 |
| F2 | Azure chấm phát âm qua REST tối đa **30 giây**, chuyển thành chữ tối đa **60 giây**. Study with AI yêu cầu nói 30–45 giây | Gửi nguyên bản ghi sang chấm phát âm sẽ vượt giới hạn | Cắt bản ghi ở chỗ lặng thành đoạn ≤ 30 giây, chấm từng đoạn rồi lấy trung bình theo thời lượng; ghi âm tự dừng ở 60 giây |
| F3 | Sách dạy âm **Anh-Anh**: *class, after* đọc /ɑː/. Giọng Mỹ đọc hai từ này là /æ/ | Chấm theo `en-US` thì học sinh đọc đúng sách lại bị trừ điểm | Dùng `en-GB` (Q8). Ngữ điệu và ký hiệu âm từng âm vị chỉ có ở `en-US`, nên chỉ dùng **điểm theo từ và câu**; đủ cho mẹo âm vì mẹo gắn theo từ yếu |
| F4 | Bảng `recording`, `transcript` trỏ `attempt_unit`, nhưng `attempt_unit` chỉ được ghi khi **kết thúc** bài | Không lưu được bản ghi lúc đang làm | Sửa cùng lúc làm phần lưu ghi âm (Q2). Chữ đã xác nhận vẫn nằm trong `attempt_unit.answers` |
| F5 | Chấm hiện đọc rồi ghi đè `attempt.state`. Gọi AI mất vài giây, hai yêu cầu trùng nhau dễ ghi đè lẫn nhau | Mất lượt hoặc tính hai lần | Thêm cột `attempt.rev`; ghi chỉ thành công khi `rev` chưa đổi, trùng thì trả 409 |
| F6 | `getUserMedia` chỉ chạy trên HTTPS hoặc `localhost` | Điện thoại mở qua mạng LAN không dùng được micro | Duyệt micro trên điện thoại ở staging (3B). Trong lúc chờ, bản dev không có HTTPS giữ bộ ghi âm giả lập của GĐ2 |
| F7 | Từ khóa dạng cụm dễ trượt: "It's in Da Nang" không chứa "is in"; "6A" có thể thành "six A"; "art" lại nằm trong "start" | Câu đúng bị báo thiếu, câu thiếu được nhận | Bộ so cụm mới: khớp **nguyên từ**, mở dạng rút gọn (it's = it is), đọc số viết chữ; bổ sung cụm còn thiếu ở 60145, 60165 |
| F8 | AI Gateway **mặc định lưu** toàn bộ câu gửi và câu trả lời | Bài của trẻ em nằm trong nhật ký của bên thứ ba | Gửi kèm `cf-aig-collect-log-payload: false`, không bật Logpush; đầu ra thô chỉ lưu ở `ai_log` của ta |

#### 12.3.3. Thiết kế chính

**Luồng một lần chấm có dịch vụ ngoài.** `packages/grading` vẫn là hàm thuần, không gọi mạng:

```
App ── câu trả lời hoặc WAV ──► API
  1. bộ chấm: plan(body, state, item, answer) → cần gì: không | rubric | phát âm
  2. domain/ kiểm hạn mức, gọi adapter (Giả lập hoặc thật), ghi ai_log
  3. bộ chấm: apply(body, state, kết quả) → trạng thái mới, bước sửa hoặc kết thúc
  4. ghi state nếu rev chưa đổi
```

Dịch vụ lỗi ở bước 2 thì dừng tại đó: `state` không đổi, **không tính là một lần làm**, App báo rõ. Không tự chuyển sang điểm giả lập.

**API mới:**

| Route | Thân | Trả về |
|---|---|---|
| `POST /api/attempts/:id/transcribe?item=` | WAV | chữ nghe được (Giả lập: trống). Bài Study with AI: điểm phát âm giữ ở máy chủ, không gửi về |
| `POST /api/attempts/:id/read?item=` | WAV | điểm, đạt hay chưa, bước sửa (`repeat`) |
| `POST /api/attempts/:id/keep` | `{ item }` | bỏ qua hoặc giữ bài; máy chủ kiểm đã tới lúc được phép chưa |
| `/unit`, `/first`, `/repair` | như cũ | thêm lời khen, góp ý, nhãn tiêu chí; độ dài chữ tối đa theo dạng (câu 300, đoạn và bài nói 1.200 ký tự) |
| `GET /api/tasks/:code` | | thêm `source` (bài đã lưu ở mã nguồn, hoặc "Demo notes") và dịch vụ nào đang Giả lập |

Route nhận WAV: tối đa 2,2 MB, đếm byte khi đọc (không tin `Content-Length`), kiểm đầu tệp `RIFF…WAVE`, đúng 16 kHz mono 16-bit, thời lượng 0,3–60 giây (đọc theo mẫu 0,3–30 giây).

**Bản Giả lập cho kết quả cố định** để test và duyệt tay được:
- Chuyển thành chữ: trả trống, học sinh gõ câu vừa nói, như GĐ2.
- Phát âm: lấy `sim.score` của đơn vị; mỗi lần đọc lại cộng 12 điểm, tối đa 95. Card ghi "simulated".
- Rubric: chấm bằng quy tắc từ khóa có sẵn trong nội dung (`rules`, `keywords`, `count`, `schools`). Card ghi "AI is simulated".

**Bản thật của Rubric:** AI quyết định từng tiêu chí; quy tắc từ khóa đi kèm trong lời nhắc để AI hiểu ý người soạn. Riêng đếm số mục (60175) và chọn trường (60154) luôn chấm bằng quy tắc. Đầu ra JSON theo lược đồ: một lời khen, từng tiêu chí đạt hay chưa, tối đa một góp ý (Study with AI tối đa hai). Kết quả bị từ chối, sai lược đồ hoặc quá thời gian đều coi là **lỗi dịch vụ**. Gợi ý bậc 2, 3 vẫn là lời người soạn đã duyệt.

**Riêng tư:**
- Chỉ gửi mã ẩn danh tính từ id lượt làm. Không gửi tên, username, email, lớp.
- Trước khi gửi, thay họ tên trong hồ sơ học sinh (có dấu và không dấu) và phần sau "My name is…" bằng `[name]`. Tên trường vẫn gửi vì là tiêu chí của 60165. Giọng nói **không che được tên**, nên phải có đồng ý của phụ huynh trước khi bật bản thật cho học sinh.
- Khóa dịch vụ chỉ đặt bằng `wrangler secret put`.

#### 12.3.4. Các bước

**Phần 3A — 47 mã với dịch vụ Giả lập (0.4.0)**

| Bước | Việc | Sản phẩm |
|---|---|---|
| **3.1 Nội dung đợt 4** | Soạn 60124, 60126, 60135, 60136, 60155, 60166, 60175, 60176, 60184, 60185, cờ `provisional`; thêm mốc audio mẫu giả lập cho 60124–60126; bổ sung cụm từ khóa (F7). Bảng `docs/Nội dung đợt 4.md` gồm **toàn bộ lời sửa nháp của 6 mã** (F1), câu hỏi thêm và tiêu chí của 6 bài Study with AI. Làm song song | 47 tệp qua `content:check` |
| **3.2 Nền dữ liệu và hợp đồng** | Migration 0002, **chỉ thêm cột**: `attempt.rev`, `ai_log.status`, `ai_log.model`. Mở rộng `Finish` và nhãn: điểm, Ready, Improved, tiêu chí, dòng "saved for". Khóa ghi theo `rev` cho mọi route chấm (F5) | 30 mã cũ chạy y như trước, test cũ không phải sửa |
| **3.3 `packages/adapters`** | Ba giao diện `ai`, `stt`, `pronunciation` + bản Giả lập; chọn nguồn theo `settings`, lệnh `pnpm services` để xem và đổi (màn Cấu hình ở GĐ4); thời gian chờ, thử lại một lần; hạn mức bằng `Limiter` (Q7); ghi `ai_log`; che tên | Test: lỗi, quá giờ, hết hạn mức, tên không lọt ra ngoài |
| **3.4 Bộ ghi âm thật** | AudioWorklet thu PCM, đổi tần số lấy mẫu, xuất WAV 16 kHz mono; xin quyền **lúc bấm mic**; tự dừng khi hết giờ; nghe lại từ bộ nhớ máy; tắt micro khi dừng, đổi mã, rời trang. Đủ các thông báo `rec.*` có sẵn (bị chặn, không có micro, đang bận…). Route `/transcribe`. Thay bộ giả lập ở 4 mã GĐ2 | 60133, 60134, 60163, 60174 dùng micro thật |
| **3.5 Bộ chấm mới** | So cụm từ (F7); `scale` (ngưỡng theo tên đơn vị, mẹo theo từ yếu); `softKey` (từ khóa + đủ số từ, từ để hỏi); `rubric` cho câu, đoạn, biểu mẫu, bài nói; quyền Keep và Move on; nhãn theo Spec 7.1 | Độ phủ ≥ 90% dòng, ≥ 85% nhánh |
| **3.6 Thành phần giao diện** | Card nghe mẫu; điểm trần bên trái và nút nghe lại bên phải mic; nút nghe tròn 32px; mic nhỏ 32px cạnh ô; ô nhiều dòng có đếm từ; dải tiêu chí; khối You said ở bước sửa; card nguồn 3 kiểu (danh sách, thẻ, đoạn); cặp hội thoại vạch dọc; bong bóng Example màu vàng; nút lối ra 44px | Test hiển thị, cỡ 44/32/64 |
| **3.7 Nói theo mẫu** | Card "Listen to the model" luôn nằm trên card đang làm. Card ghi "Read word 3 from your book.", **không gửi chữ luyện đọc xuống máy**. Dải ô xem lại hiện điểm | 60124, 60125, 60126 |
| **3.8 Hỏi–đáp** | 60145: câu hỏi trong card kèm nút nghe (Q6), trả lời đạt thì hiện cặp Coach/You phía trên card. 60146: hỏi đạt thì Coach trả lời bằng chữ, máy chủ chỉ gửi câu trả lời **sau khi** câu hỏi đạt; học sinh ghi vào sách rồi bấm Next question. Move on hiện câu mẫu có nhãn Example | 60145, 60146 |
| **3.9 Viết theo khung, Đoạn văn** | Khung câu trong card, Speak/Type, góp ý + You said, Keep. Đoạn văn: dải tiêu chí thay dải câu, số từ chỉ nhắc | 60115, 60135, 60184, 60165 |
| **3.10 Biểu mẫu** | Nộp một lần; mic nhỏ mỗi ô, mỗi lúc chỉ một mic chạy; First try ✓ hoặc •; sửa từng dòng, Keep it. 60154 kiểm theo trường đã chọn; 60175 đếm đủ 3 mục | 60154, 60175 |
| **3.11 Study with AI và dữ liệu liên kết** | Lưu `stored_content` khi xong mã nguồn; Reset mã nguồn thì xóa bản lưu (Spec 3.3). Chưa có bản lưu thì dùng "Demo notes" và Coach nhắc mã nguồn (D6). Card nguồn → Start speaking → Question 1 → Question 2; nhãn theo 4 tiêu chí; giữ bản nói tốt nhất | 6 mã Study with AI, 6 cặp liên kết |
| **3.12 Card kết thúc** | "Average score 83/100"; "4 sentences saved for 60116"; bảng tiêu chí chỉ nhãn; chữ luyện đọc và điểm ở See details; nhãn Example cho câu bỏ qua | Bài Mở không có con số điểm nào |
| **3.13 E2E và phép đo** | 47 mã chạy trọn. Chrome dùng micro giả đọc tệp WAV mẫu. Ca dịch vụ lỗi, từ chối micro, hết hạn mức. Dò mạng: chữ luyện đọc, câu mẫu, từ khóa, câu trả lời của AI không lộ sớm. Mép card 26px ở mọi bước, axe | `pnpm e2e` đạt |
| **3.14 Tài liệu** | Mục "GĐ3" ở danh sách kiểm thử tay; Spec; mô hình đe dọa (thêm: bài làm chứa câu lệnh lừa AI; giọng nói trẻ em gửi ra ngoài; AI trả nội dung không hợp lứa tuổi); ảnh `docs/Ảnh GĐ3/`; phiên bản 0.4.0 | |

**Phần 3B — dịch vụ thật (0.4.1 trở đi, bắt đầu khi có tài khoản)**

| Bước | Việc | Cần |
|---|---|---|
| **3.15 Staging** | D1, R2, Durable Objects, hai hostname HTTPS, TOTP Admin, triển khai từ CI. Duyệt micro trên iPhone và Android | Cloudflare gói trả phí, tên miền |
| **3.16 Azure Speech** | Adapter chuyển thành chữ và chấm phát âm `en-GB`, cắt đoạn ≤ 30 giây (F2). Thử với **10–20 giọng học sinh**, so với đánh giá của giáo viên, rồi đề xuất giữ hay chỉnh ngưỡng 70/65 | Khóa Azure; giấy đồng ý của phụ huynh cho nhóm thử |
| **3.17 Rubric AI thật** | Adapter Claude qua AI Gateway (F8); lời nhắc có số phiên bản; chọn model bằng Cấu hình, xét cả **thời hạn lưu dữ liệu** của model. Trước khi bật: **bộ 80 câu trả lời mẫu** có nhãn đúng do chủ dự án duyệt, gồm câu đúng ý khác khung, câu sai, câu lạc đề, câu cố lừa AI | Khóa Claude |
| **3.18 Nghiệm thu dịch vụ thật** | Đo độ trễ, chi phí một lượt và một học sinh; thử ngắt từng dịch vụ; rà yêu cầu của Anthropic cho sản phẩm có trẻ vị thành niên: nói rõ đang dùng AI, lọc nội dung, có kênh báo cáo, công bố việc tuân thủ | |
| **3.19 Coach trả lời tự do** | Chỉ làm nếu Q9 chọn có | Khóa Claude; chốt O2 |

**Thứ tự:** 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.7 → 3.8 → 3.9 → 3.10 → 3.11 → 3.12 → 3.13 → 3.14. Bước 3.1 chạy song song, xong trước 3.7. Nói theo mẫu và Khóa mềm đứng trước vì không cần Rubric; Study with AI đứng sau cùng vì cần mã nguồn đã lưu. **Điểm dừng để duyệt:** sau 3.4 (micro thật), sau 3.8 và sau 3.11.

#### 12.3.5. Điều kiện trước khi viết mã

1. Chủ dự án duyệt kế hoạch và trả lời Q1–Q9; ra lệnh viết mã.
2. Thử G2.15 trên điện thoại thật (60131, 60163). GĐ3 thêm ô nhiều dòng và 7 ô gõ trong một card, nên lỗi bàn phím ảo phải lộ ra trước.
3. Mở tài khoản cho 3B càng sớm càng tốt; 3A không phải chờ.

#### 12.3.6. Xong khi

**3A:**
1. **47 mã chạy trọn** trên khổ 375×812, gồm sửa, Keep, Move on, Reset, Switch. 30 mã cũ không đổi hành vi, trừ 4 mã GĐ2 nay dùng micro thật.
2. Sáu cặp liên kết: làm mã nguồn rồi mở mã nhận thấy đúng bài vừa lưu; chưa làm thì thấy "Demo notes".
3. **Bài Mở không hiện số điểm** ở bất kỳ đâu; chữ luyện đọc 60124–60126 không có trong dữ liệu tải về trước card kết thúc.
4. Dịch vụ lỗi, hết hạn mức hoặc bị chặn micro: App báo rõ, không tính lượt, học sinh vẫn đi tiếp được.
5. Micro chỉ bật khi học sinh bấm, tắt hẳn khi dừng, đổi mã hoặc rời trang.
6. `pnpm run check` (Mức 2) và `pnpm e2e` (Mức 3) đạt.
7. Chủ dự án duyệt nội dung đợt 4 và danh sách "GĐ3".

**3B:**

8. Micro chạy trên một iPhone (Safari) và một Android (Chrome) qua HTTPS.
9. Rubric AI khớp nhãn duyệt ở **≥ 90%** của bộ 80 câu, và báo sai **không quá 5%** số câu đúng **[Đề xuất: con số]**.
10. Kiểm được rằng yêu cầu gửi ra ngoài không có tên, username, email.
11. Có báo cáo thử giọng học sinh thật và số đo chi phí.

#### 12.3.7. Kiểm thử

- **Đơn vị:** so cụm từ (F7); điểm đúng bằng ngưỡng; Move on trước lúc được phép; thiếu một trong nhiều tiêu chí; 60175 đủ 3 mục theo dấu phẩy, "and", "/"; 60154 chọn Pine Hill mà ghi "smart board"; đổi tần số lấy mẫu và đầu tệp WAV; che tên có dấu, không dấu.
- **API (D1 thật):** hai yêu cầu cùng lúc (409); tệp không phải WAV, quá cỡ, khai sai `Content-Length`; hết hạn mức; adapter lỗi thì `state` nguyên vẹn; học sinh khác không gửi được âm thanh vào lượt của mình; Reset xóa bản lưu; 401/403 cho mọi route mới.
- **Giao diện:** đổi Speak/Type giữa chừng không mất chữ; đang thu mà xem lại câu khác thì bỏ lần thu; hai mic nhỏ không chạy cùng lúc.
- **E2E và phép đo:** như bước 3.13. **Dịch vụ thật không chạy trong CI**; có lệnh riêng chạy tay ở staging vì tốn tiền.
- **Duyệt tay:** mục "GĐ3".

#### 12.3.8. Rủi ro và giải pháp (cao xuống thấp)

| # | Rủi ro | Giải pháp |
|---|---|---|
| R1 | Chấm phát âm không hợp giọng trẻ em Việt Nam: đọc rõ vẫn điểm thấp | Thử 10–20 giọng thật (3.16) trước khi bật cho học sinh; ngưỡng chỉnh ở Task Form; Move on luôn có; adapter đổi được nhà cung cấp |
| R2 | Pháp lý về giọng nói và dữ liệu trẻ em gửi ra nước ngoài chưa rõ (O9) | 3A không gửi gì ra ngoài; không lưu bản ghi (Q2); 3B chỉ dùng với nhóm thử có giấy đồng ý; tư vấn pháp lý bắt đầu ngay |
| R3 | AI chê câu đúng hoặc khen câu sai | Bộ 80 câu mẫu; mỗi lần đổi lời nhắc hoặc model phải chạy lại; học sinh luôn có Keep; lưu đầu ra thô và phiên bản lời nhắc |
| R4 | Ghi âm lỗi trên Safari iOS (âm thanh bị khóa, tần số khác 16 kHz, mất quyền khi chuyển app) | Mở âm thanh ngay trong thao tác chạm; tự đổi tần số; xử lý sự kiện micro bị ngắt; thử máy thật ngay khi có HTTPS |
| R5 | GĐ3 quá lớn, làm lâu mới duyệt được | Chia 3A/3B, ba điểm dừng duyệt, mỗi dạng một lần commit |
| R6 | Học sinh viết câu lệnh để AI khen, hoặc viết nội dung không phù hợp | Bài làm đặt trong vùng dữ liệu riêng, AI không có công cụ nào, đầu ra theo lược đồ và giới hạn độ dài; nội dung không hợp thì Coach nhắc trung tính và đánh dấu trong `ai_log` |
| R7 | AudioWorklet bị CSP chặn: Vite nhúng tệp nhỏ thành `data:` | Bắt Vite xuất thành tệp riêng, cùng nguồn; e2e chạy bản build với đúng CSP |
| R8 | Chi phí tăng ngoài dự kiến | Hạn mức Q7; chặn tổng theo ngày ở AI Gateway và Azure; câu trống, quá ngắn bị chặn trước khi gọi AI |

#### 12.3.9. Câu hỏi trước khi viết mã

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Chia GĐ3 thành 3A (Giả lập) và 3B (dịch vụ thật)? | **Có.** 3A làm ngay, không chờ tài khoản |
| Q2 | Có lưu bản ghi âm ngay ở GĐ3 không? Spec T5 chốt lưu 1 năm | **Chưa lưu.** Âm thanh chỉ đi qua máy chủ để chấm rồi bỏ. Lưu ở GĐ4, cùng lúc với trang Giáo viên (người được nghe), việc tự xóa sau 1 năm và đồng ý của phụ huynh. T5 không đổi, chỉ đổi thời điểm làm |
| Q3 | 6 mã còn lời sửa AI nháp xử lý thế nào? | **Bản dev và e2e mở được cả khi còn nháp**; staging và production vẫn chặn cho tới khi chủ dự án duyệt bảng đợt 4 |
| Q4 | Dịch vụ lỗi hoặc máy không có micro thì học sinh đi tiếp ra sao? | Báo rõ, cho thử lại. Bài có Type thì chuyển sang Type. Study with AI hiện ô gõ thay thế. Nói theo mẫu cho Move on ngay. Phần chưa chấm mang **nhãn mới "Not checked"** (xám), không tính là sai |
| Q5 | Lối ra và số lần sửa | Bài Rubric: Keep có từ góp ý đầu tiên; sau **3 lần sửa** thì không gọi AI nữa, chỉ còn Keep. Nói theo mẫu và Khóa mềm: Move on hiện **cùng gợi ý 3/3** (sau lần chưa đạt thứ ba) |
| Q6 | Nút nghe câu hỏi ở 60145 và Study with AI dùng giọng nào? | **Giọng đọc có sẵn của trình duyệt**: không gửi gì ra ngoài, không tốn tiền. 60146 giữ câu trả lời bằng chữ như đã chốt. Audio mẫu 60124–60126 vẫn là thanh giả lập không tiếng tới khi có bản thu thật |
| Q7 | Hạn mức mỗi học sinh mỗi ngày | **30 lần AI một mã, 100 lần AI tất cả các mã, 15 phút âm thanh.** Làm trọn một lượt cả 12 mã Rubric tốn khoảng 28 lần AI, nên mức này đủ rộng. Chỉnh được trong `settings` |
| Q8 | Chấm phát âm theo giọng và ngưỡng nào? | **Giọng Anh-Anh `en-GB`** theo sách (F3); giữ ngưỡng 70 và 65 (O4); chant chấm từng dòng như câu, không chấm nhịp (O6) |
| Q9 | Coach trả lời câu hỏi tự do bằng AI (Q5 của 12.1 đã hẹn GĐ3) | **Làm sau cùng, khi 47 mã và Rubric thật đã ổn.** Phạm vi: cách làm bài và nội dung Unit; không cho đáp án, không trò chuyện ngoài bài học; 20 câu một ngày; lưu nhật ký. Muốn gọn GĐ3 thì dời sang GĐ4 |

---

### 12.4. GĐ4 — Admin, Giáo viên, Vào lớp **[Chốt 2026-12-22: chủ dự án duyệt kế hoạch và cả 8 đề xuất Q1–Q8]**

**Căn cứ:** Spec 3.2a–3.3, 7.3, 10, 11.2, 12, 13, 14, 15, 17; Bộ tiêu chuẩn (keypad, menu, chuẩn nút máy tính); Kế hoạch v1 mục 9 (Kho Task, Task Form, B1–B8); ADR 0004, 0005; mô hình đe dọa T6, T11, T14, T15; kết quả GĐ3 phần 3A. Mốc phiên bản: **0.5.x**. Cỡ: L.

#### 12.4.1. Mục tiêu

Một lớp dùng thử được trọn vòng: Admin tạo tài khoản → giáo viên tạo lớp và gửi mã → học sinh chấp nhận vào lớp → làm bài → giáo viên xem tiến độ, nghe bản ghi → học sinh xem báo cáo, phụ huynh nhận tin (Giả lập). Admin tự sửa và tạo bài trên giao diện, không sửa tệp.

**Chia bốn phần, mỗi phần duyệt một lần (Q1):**

| Phần | Nội dung | Bản |
|---|---|---|
| **4A** Lớp học | Tài khoản đầy đủ, lớp, vào lớp, menu ☰, trang Giáo viên, CSV | 0.5.0 |
| **4B** Báo cáo và phụ huynh | Mã báo cáo, hoàn thành Lesson, huy hiệu, lưu ghi âm, Zalo (Giả lập), việc nền | 0.5.1 |
| **4C** Soạn bài | Kho Task, "+ Task", trình soạn 14 dạng, audio, lời sửa, xuất bản | 0.5.2 |
| **4D** Cấu hình và giám sát | Task Form, Cấu hình, Giám sát, danh sách kiểm thử tay viết lại | 0.5.3 |

4A đứng trước vì 47 mã đã nạp sẵn: thử lớp không cần trình soạn.

**Không làm ở GĐ4:** dịch vụ thật (3B); Coach trả lời tự do (3.19); trang phụ huynh; điểm thưởng (O7); nhập hàng loạt (Spec 13.1b); giáo viên sửa kết quả; audio thật, dữ liệu thật (GĐ5).

#### 12.4.2. Phát hiện khi chuẩn bị (2026-12-22)

| # | Phát hiện | Hệ quả | Xử lý |
|---|---|---|---|
| F1 | Bảng `class`, `invite`, `enrollment`, `report`, `notification`, `audio_asset`, `stored_content` đã có từ GĐ0 | Phần lớn GĐ4 không đổi lược đồ | Chỉ thêm migration cho F2, F3 |
| F2 | `recording` bắt buộc trỏ `attempt_unit`, nhưng dòng này chỉ ghi khi **kết thúc** bài (F4 của GĐ3) | Không lưu được bản ghi lúc đang làm | Tạo lại bảng `recording` (đang trống): trỏ `attempt_id` + số đơn vị |
| F3 | `notification` chưa có khóa chống trùng | Có thể gửi phụ huynh hai tin cho một Lesson | Thêm cột khóa duy nhất (học sinh, Lesson) |
| F4 | Học sinh nhận phiên bản **đã xuất bản** mới nhất, bản chưa xuất bản không lộ ra. `task.title`, `task.optional` lại nằm ngoài phiên bản | Sửa nháp mà đổi tên là đổi ngay trên bản đang chạy | Trình soạn giữ tên và cờ trong nội dung nháp, chỉ chép ra `task` lúc xuất bản |
| F5 | `audio_asset` gắn theo phiên bản bài | Xuất bản bản mới thì mất audio | Bản mới chép dòng audio, dùng lại tệp trên R2; chỉ xóa tệp khi không còn dòng nào trỏ tới |
| F6 | Câu Coach chung (`chat.*`) đang nằm trong `packages/content` | Cấu hình chưa sửa được | Giữ bản trong mã làm mặc định; Cấu hình ghi đè vào `settings` |
| F7 | Spec nhắc phác thảo `Phác thảo Giáo viên/`, `Vào lớp/`, `Admin/`; kho v2 không có | Không có mẫu màn để bám | Thiết kế theo chữ của Spec; chụp ảnh mỗi phần để duyệt |
| F8 | "Báo lỗi" trong menu ☰ chưa được Spec mô tả | Chưa biết gửi gì, ai đọc | Q6 |
| F9 | Khen thưởng (Spec 12) nằm trong GĐ4 ở Spec 17.2 nhưng không có ở mục 4 của kế hoạch này | Dễ bị sót | Đưa vào 4B (Q5) |
| F10 | "Bản thử một lớp" cần máy học sinh mở được App qua HTTPS | Không thử lớp thật được nếu chưa có staging | Viết và kiểm trên máy trước; thử lớp thật sau bước 3.15 |

#### 12.4.3. Thiết kế chính

- **Quyền** vẫn chỉ ở `policy/`: thêm `teacherPolicy` (giáo viên, Admin). Mọi truy vấn của giáo viên đi qua một hàm "học sinh này đang ở lớp của tôi"; sai thì trả 404, không lộ là có hay không (T6).
- **Mã lớp** 6 ký tự, bỏ ký tự dễ nhầm (0 O 1 I L). Nhập sai 5 lần thì khóa nhập mã 15 phút theo tài khoản, đếm bằng `Limiter`; lời mời theo username vẫn nhận được.
- **Số liệu giáo viên** tính trực tiếp từ `attempt`, `attempt_unit`; chưa lập bảng tổng hợp. Bài mở chỉ hiện nhãn và tiêu chí.
- **Báo cáo** `G UU L 0`, `G UU 0 0` tính lúc xem. Bản học sinh khích lệ, không so sánh; bản giáo viên đầy đủ.
- **Ghi âm:** chỉ lưu khi hồ sơ có đồng ý của phụ huynh; mặc định không lưu. R2 không công khai; nghe qua API có kiểm quyền; mỗi lần giáo viên hoặc Admin nghe ghi `audit_log`; hết hạn sau 1 năm.
- **Việc nền:** thêm `apps/jobs` chạy theo giờ (Cron): gửi thông báo đang chờ, xóa ghi âm quá hạn. Hàng đợi là bảng `notification`, chưa dùng Cloudflare Queues (Q7).
- **Zalo:** adapter `zalo` trong `packages/adapters`, bản Giả lập ghi nhật ký thay vì gửi. Chỉ gửi khi có đồng ý và số điện thoại.
- **Trình soạn:** mỗi Task Form một tệp biểu mẫu dựng từ lược đồ riêng của dạng; bảng nhập và ô chip dùng chung. Xem trước dùng `packages/task-ui`, chấm qua API chế độ nháp (luật phụ thuộc 5).

#### 12.4.4. Các bước

**4A — Lớp học (0.5.0)**

| Bước | Việc | Xong khi |
|---|---|---|
| 4.1 | Tài khoản: tạo giáo viên, hồ sơ học sinh (họ tên, SĐT phụ huynh mã hóa, hai ô đồng ý kèm thời điểm), sửa hồ sơ, tìm và lọc | Admin tạo đủ tài khoản cho một lớp |
| 4.2 | API lớp và lời mời: tạo lớp theo khối, mã lớp, mời theo username, hủy, chấp nhận, từ chối, rời, bỏ khỏi lớp; giới hạn T11 | Test 403/404 cho từng route |
| 4.3 | App học sinh: menu ☰ thay nút đăng xuất, màn "Lớp học" (lời mời, nhập mã, thẻ xem trước, lớp của em), chấm báo, chip "Xem lời mời", câu nhắc mỗi phiên | Đủ 5 mục a–e của Spec 10.4a |
| 4.4 | Trang Giáo viên: Lớp của tôi, Tiến độ lớp, Câu sai nhiều, Chi tiết học sinh; bộ chọn Unit | Nút 36/28; chỉ thấy lớp mình |
| 4.5 | Xuất CSV (chặn ô bắt đầu bằng `= + - @`), e2e một lớp, tài liệu, ảnh duyệt | Mức 3 đạt khi có lệnh |

**4B — Báo cáo và phụ huynh (0.5.1)**

| Bước | Việc | Xong khi |
|---|---|---|
| 4.6 | "Hoàn thành Lesson" (10.2, bỏ mã `optional`); báo cáo Lesson và Unit: card ở App học sinh, màn thứ năm của trang Giáo viên | `60110`, `60100` trả báo cáo thay cho `chat.later` |
| 4.7 | Khen thưởng nhẹ: hiệu ứng khi xong mã và xong Lesson, huy hiệu, chuỗi ngày học trong báo cáo | Không điểm, không so sánh |
| 4.8 | Lưu ghi âm (migration F2), nghe lại ở Chi tiết học sinh, xóa quá hạn (`apps/jobs`) | Không đồng ý thì không có tệp nào; test quyền nghe |
| 4.9 | Zalo Giả lập: xếp hàng khi hoàn thành Lesson, thử lại, hủy nhận tin, nhật ký | Đúng một tin cho một Lesson |

**4C — Soạn bài (0.5.2)**

| Bước | Việc | Xong khi |
|---|---|---|
| 4.10 | Kho Task theo Khối, Unit, Lesson; đổi Task ID, ẩn, khôi phục, xóa hẳn; tên Unit và Lesson | Quy tắc 13.3 về xóa và lưu trữ có test |
| 4.11 | Khung trình soạn: nháp, xuất bản, xem trước 400 ms chạy thử được; 3 dạng Chọn làm mẫu | Sửa nháp không đổi bản đang chạy |
| 4.12 | 11 dạng còn lại; ghi đè chữ, tham số theo bài; "Dữ liệu giả lập" | Mở rồi lưu không sửa thì JSON giống hệt, đủ 47 mã |
| 4.13 | "+ Task" (trang riêng, khung bài rỗng, dấu "…" chặn xuất bản) | Tạo được bài mới ở cả 14 dạng |
| 4.14 | Lời sửa: AI nháp (Giả lập) → duyệt; cặp liên kết, Xuất bản cả cặp, "Cần rà lại" | 6 mã còn nháp duyệt được trên giao diện |
| 4.15 | Audio: tải lên, chia đoạn, chọn nguồn; App phát tệp thật khi có | Kiểm loại và cỡ tệp (T7) |
| 4.16 | `coverage:doc`: bảng phủ mọi trường của 14 dạng | Không còn trường thiếu ô, trừ ngoại lệ đã duyệt |

**4D — Cấu hình và giám sát (0.5.3)**

| Bước | Việc | Xong khi |
|---|---|---|
| 4.17 | Trang Task Form: chữ, tham số, nháp, xuất bản, "Về mặc định", xem trước | Chưa chỉnh thì học sinh không thấy khác |
| 4.18 | Cấu hình: nguồn dịch vụ, hạn mức, câu Coach chung, mẫu Zalo; Kho nội dung phụ (chỉ xem) | Thay được lệnh `pnpm services` |
| 4.19 | Giám sát: nhật ký Zalo, lỗi AI, hàng đợi, ghi âm sắp hết hạn, `audit_log` | |
| 4.20 | Viết lại Danh sách kiểm thử tay theo Spec hiện hành (K6); mô hình đe dọa; runbook | Nghiệm thu GĐ4 bằng một danh sách duy nhất |

#### 12.4.5. Điều kiện trước khi viết mã

1. Chủ dự án duyệt kế hoạch và trả lời Q1–Q8 (**đã duyệt 2026-12-22**); ra lệnh viết mã.
2. Phần 3A đã được kiểm (gồm bản sửa mất chữ) và duyệt tay, để lỗi cũ không lẫn vào phần mới.

#### 12.4.6. Xong khi

1. Kịch bản một lớp ở 12.4.1 chạy trọn trong e2e.
2. Giáo viên không xem được học sinh ngoài lớp mình; học sinh rời lớp thì giáo viên mất quyền ngay.
3. Bài Mở không hiện số điểm ở báo cáo, trang Giáo viên, CSV, tin Zalo.
4. Không đồng ý ghi âm thì không lưu; không đồng ý Zalo thì không gửi.
5. Admin sửa, tạo, xuất bản được bài ở cả 14 dạng; ma trận phủ đủ.
6. `pnpm run check` và `pnpm e2e` đạt (khi có lệnh test).
7. Chủ dự án duyệt tay từng phần và ảnh chụp.

#### 12.4.7. Kiểm thử

Viết cùng mã, chạy khi có lệnh.

- **Đơn vị:** hoàn thành Lesson, tính báo cáo, câu sai nhiều, mã lớp, huy hiệu và chuỗi ngày (mốc 0 giờ Việt Nam), thoát ô CSV.
- **API:** 403/404 cho mọi route mới; khóa mã lớp; chống gửi trùng; xóa quá hạn; xuất bản và phiên bản.
- **E2E:** một lớp (Admin, giáo viên, học sinh); tạo một bài mới rồi học sinh làm; axe; nút 36/28 và 44/32/64.

#### 12.4.8. Rủi ro và giải pháp (cao xuống thấp)

| # | Rủi ro | Giải pháp |
|---|---|---|
| R1 | Lộ dữ liệu học sinh cho giáo viên khác | Một hàm kiểm quyền duy nhất; test 404 cho mỗi route; CSV và ghi âm đi cùng đường kiểm đó |
| R2 | Trình soạn 14 dạng quá lớn, lâu mới duyệt được | Làm 3 dạng mẫu và duyệt trước (4.11) rồi mới làm 11 dạng |
| R3 | Lưu rồi mở lại làm mất hoặc đổi trường của bài đang chạy | Test giống hệt JSON trên 47 mã; `coverage:doc` |
| R4 | Ghi âm và Zalo khi pháp lý chưa rõ (O9) | Mặc định tắt; chỉ chạy Giả lập; hỏi pháp lý trước pilot |
| R5 | Đoán mã lớp, dò username bằng lời mời | Khóa 5 lần sai; 30 lời mời/giờ; phản hồi giống nhau dù username có hay không |
| R6 | Trang Giáo viên chậm khi lớp đông, nhiều lượt | Chỉ mục theo học sinh và bài; đo với dữ liệu mẫu 40 học sinh × 47 mã |

Mô hình đe dọa thêm: đoán mã lớp; công thức trong tệp CSV; nghe ghi âm trái quyền; SĐT phụ huynh lộ qua danh sách (chỉ hiện 3 số cuối).

#### 12.4.9. Câu hỏi trước khi viết mã (đã chốt 2026-12-22 theo cột Đề xuất)

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Chia 4 phần và làm Lớp học trước trình soạn? | **Có.** Thử lớp được sớm; 47 mã đã có sẵn |
| Q2 | Giáo viên thấy kết quả nào của học sinh trong lớp? | Kết quả **thuộc khối của lớp**, kể cả làm trước khi vào lớp; thẻ xem trước nói rõ điều này |
| Q3 | "Câu sai nhiều" tính thế nào? | Tỉ lệ học sinh **không đúng ngay lần đầu** của mỗi câu, lấy lượt hoàn thành đầu tiên của từng em |
| Q4 | Lưu bản ghi nào? | Chỉ **bản cuối của mỗi câu** trong một lượt, khi có đồng ý. Ít dữ liệu trẻ em hơn lưu mọi lần thu |
| Q5 | Khen thưởng (Spec 12) làm ở GĐ4? | **Có,** mức nhẹ ở 4B |
| Q6 | "Báo lỗi" trong menu làm gì? | Một ô gõ tối đa 500 ký tự, kèm mã bài đang mở; Admin đọc ở Giám sát; 5 lần mỗi ngày. Thêm một bảng mới |
| Q7 | Hàng đợi gửi tin dùng gì? | Bảng `notification` + việc chạy theo giờ; chuyển sang Cloudflare Queues khi nhiều lớp. Khác Spec 14.1 (đang là đề xuất) |
| Q8 | Nút "Sinh lời sửa" khi chưa có khóa Claude? | Bản Giả lập điền chữ mẫu có dấu "…", bị chặn xuất bản cho tới khi người soạn sửa |

### 12.5. Kế hoạch B — An toàn dữ liệu và vận hành **[Để sau, chốt 2026-12-23]**

**Trạng thái:** chủ dự án quyết định lưu lại và **chỉ triển khai sau khi App đã đi vào hoạt động**. Chưa viết mã. Q1–Q6 ở 12.5.8 vẫn là đề xuất, hỏi lại khi kích hoạt. Kích hoạt bằng lệnh "Triển khai Kế hoạch B"; lúc đó rà lại 12.5.2 với mã hiện hành và lấy số phiên bản, số migration kế tiếp thay cho các số ghi dưới đây.

**Trong lúc chưa triển khai:** Admin chưa xóa hay xuất được dữ liệu học sinh trên giao diện; sao lưu dựa vào Time Travel của D1 và lệnh xuất tay (`docs/runbooks/khoi-phuc-d1.md`); nhật ký không tự dọn; sự cố chỉ thấy khi mở màn Giám sát. Mục 8.3 (diễn tập khôi phục và xoay khóa trước pilot) không đổi.

**Căn cứ:** Spec 14.3, 15 (T5); mục 8.3, 8.4 của kế hoạch này; ADR 0004, 0006; phần "Rủi ro dư" của mô hình đe dọa; đợt tự rà soát 2026-12-22. Mốc phiên bản: **0.5.7–0.5.9**. Cỡ: M. Không đổi gì ở App học sinh.

#### 12.5.1. Mục tiêu

1. Phụ huynh yêu cầu thì Admin xuất được, xóa được dữ liệu của một học sinh, và xóa là hết thật.
2. Nhật ký có thời hạn, tự dọn.
3. Mất cơ sở dữ liệu thì dựng lại được từ bản sao lưu, đã diễn tập.
4. Việc nền dừng hoặc sao lưu hỏng thì có người biết mà không phải mở màn Giám sát.

**Không làm ở Kế hoạch B:** xóa tài khoản giáo viên (vẫn chỉ khóa); tự xóa học sinh nghỉ lâu; trang phụ huynh; biểu đồ theo dõi; cảnh báo chi phí AI (chờ 3B, hiện chi phí bằng 0); phần giao diện của nhóm C (đường dẫn từng trang Console, tách gói tải, phân trang tài khoản, biểu tượng cài App, e2e Safari, danh sách mật khẩu phổ biến dài hơn).

#### 12.5.2. Phát hiện khi chuẩn bị

| # | Phát hiện | Hệ quả | Xử lý |
|---|---|---|---|
| F1 | Xóa dòng `user` kéo theo mọi bảng của học sinh, gồm cả `recording`; tệp ghi âm trên R2 thì không | Tệp giọng nói còn lại mà không dòng nào trỏ tới, việc xóa quá hạn không tìm ra | Xóa tệp trước, xóa dòng sau |
| F2 | `ai_log` không có khóa ngoại; `anon_id` là băm của id lượt làm | Xóa lượt làm rồi thì không tìm được nhật ký AI của em đó nữa | Tính `anon_id` từ các lượt làm và xóa `ai_log` trước |
| F3 | Khôi phục bản cũ làm học sinh đã xóa **sống lại**; sổ ghi việc xóa nằm trong D1 cũng bị lùi theo | Trái với yêu cầu xóa | Ghi id đã xóa ra R2, ngoài D1; việc chạy theo giờ đọc và xóa lại |
| F4 | `session` hết hạn chỉ bị xóa khi chính cookie đó quay lại | Bảng tăng mãi | Dọn mỗi giờ |
| F5 | `notification.dedupe_key` là thứ chặn gửi trùng | Dọn dòng cũ có thể làm phụ huynh nhận lại tin | **Không dọn** `notification`; dòng này không có tên hay số, xóa theo học sinh |
| F6 | Lệnh xuất D1 của Cloudflare chặn mọi yêu cầu khác khi đang chạy, và cần một token có quyền **ghi** D1 | Thêm một khóa rất mạnh; không thử được trên máy | Tự đọc bảng qua binding, xem 12.5.3 |
| F7 | Việc nền dừng thì chính nó không báo được | Cảnh báo gửi từ việc nền là chưa đủ | Thêm địa chỉ kiểm tra cho dịch vụ theo dõi bên ngoài |
| F8 | Runbook triển khai nhắc ba biến không có trong mã (`ENV`, `ALLOW_PROVISIONAL`, `REQUIRE_ADMIN_TOTP`); mô hình đe dọa trỏ năm tệp test không tồn tại (`security`, `task-lifecycle`, `kho-task`, `publishing`, `content`) | Người làm theo sẽ sai hoặc tin nhầm là đã có test | Sửa ở bước B.12 |

#### 12.5.3. Thiết kế chính

**Xóa dữ liệu một học sinh**
- Console → Tài khoản → "Xóa dữ liệu": hộp hỏi nêu số lượt làm, số bản ghi âm sẽ mất; phải gõ đúng tên đăng nhập.
- Xác nhận xong thì khóa tài khoản và đăng xuất ngay, đặt lịch xóa sau **7 ngày** (Q1). Trong thời gian đó bấm "Hủy xóa" được. Mỗi thao tác một dòng `audit_log`, chỉ có id.
- Tới hạn, việc chạy theo giờ làm theo thứ tự: ghi id ra R2 → xóa tệp ghi âm → xóa `ai_log` → xóa `user` (kéo theo hồ sơ, lớp, lượt làm, tin, báo lỗi). Hỏng giữa chừng thì giờ sau làm tiếp.
- Bản sao lưu vẫn còn dữ liệu em đó tối đa 30 ngày rồi tự hết; ghi rõ điều này trong hộp hỏi và biểu mẫu đồng ý.

**Xuất dữ liệu một học sinh:** `GET /api/admin/accounts/:id/export` trả một tệp HTML đọc được ngay, gồm hồ sơ, đồng ý và thời điểm, lớp, từng bài với câu trả lời và nhãn, tin đã gửi, báo lỗi. Không có đáp án; bài Mở không có điểm; số điện thoại chỉ 3 số cuối. Ghi âm tải từng tệp ở cùng màn. Mỗi lần xuất ghi nhật ký.

**Thời hạn giữ (Q2):** hằng số trong mã, dọn mỗi giờ theo lô như `purgeRecordings`.

| Dữ liệu | Giữ |
|---|---|
| Ghi âm | 365 ngày (T5, không đổi) |
| `ai_log` | 90 ngày |
| `problem_report` đã xử lý | 180 ngày sau khi xử lý; chưa xử lý thì giữ |
| `audit_log` | 365 ngày |
| `session` | Xóa khi hết hạn |
| Bản sao lưu | 30 ngày |
| Kết quả học, hồ sơ | Tới khi có yêu cầu xóa |

**Sao lưu hằng đêm**
- `Jobs.nightly()` chạy 2:37 giờ Việt Nam: đọc từng bảng theo trang, nén, mã hóa AES-256-GCM, ghi vào bucket riêng `gsec-backup-<môi trường>`. Tệp kê (số dòng, mã băm từng tệp, phiên bản migration) ghi **cuối cùng**: thiếu tệp kê là bản hỏng.
- Bỏ bảng `session`. Khóa riêng `BACKUP_KEY`, để xoay `DATA_KEY` không làm hỏng bản cũ. Chủ dự án giữ một bản của hai khóa ngoài Cloudflare.
- Tệp ghi âm không sao lưu (ít bản sao giọng trẻ em hơn). Audio bài nghe thì chủ dự án giữ tệp gốc.
- Xóa bản cũ hơn 30 ngày bằng quy tắc vòng đời của bucket.
- Hạn chế: đọc nhiều trang nên không phải ảnh chụp một thời điểm. Chạy lúc không ai học; khi khôi phục có bước kiểm khóa ngoại. Time Travel 30 ngày của D1 vẫn là cách khôi phục đầu tiên; bản này dành cho lúc mất hẳn cơ sở dữ liệu. **Cả hai cùng nằm ở Cloudflare**, nên mỗi tháng tải một bản về cất nơi khác (đưa vào runbook).
- Lệnh `pnpm backup:restore` giải mã, kiểm mã băm và số dòng, sinh tệp SQL nạp vào D1 **trống**; từ chối ghi vào D1 đã có dữ liệu.

**Cảnh báo**
- Bảng mới `job_run`: mỗi việc nền một dòng (lần chạy tốt gần nhất, lần lỗi gần nhất, lần báo gần nhất). Màn Giám sát hiện thêm "Sao lưu gần nhất" và "Việc nền gần nhất".
- `GET /api/health/jobs`: 200 khi ổn, 503 khi việc theo giờ quá 3 giờ hoặc sao lưu quá 26 giờ chưa chạy tốt. Chỉ trả đúng hoặc sai. Dịch vụ theo dõi bên ngoài gọi địa chỉ này (F7).
- Email cho Admin qua Cloudflare Email, có bản Giả lập chỉ ghi nhật ký. Mỗi loại tối đa một thư trong 24 giờ, chỉ có loại cảnh báo và số đếm, không tên hay mã học sinh. Địa chỉ nhận đặt bằng secret, không nằm trong kho mã.

| Cảnh báo | Ngưỡng đề xuất |
|---|---|
| Việc nền hoặc sao lưu lỗi | Lần chạy gần nhất hỏng |
| Dịch vụ AI, giọng nói lỗi | Từ 10 lần gọi lỗi và quá 20% trong 1 giờ |
| Tin Zalo hỏng | Từ 5 tin hỏng trong 24 giờ |
| Đăng nhập sai bất thường | Từ 50 lần trong 1 giờ |

Tỉ lệ lỗi API và độ trễ xem bằng nhật ký của Cloudflare (bật `observability`), chưa tự báo.

**Lược đồ (migration 0007):** cột `user.delete_at`; bảng `job_run`; chỉ mục `session.expires_at`. **ADR 0007:** cách sao lưu và sổ xóa ngoài D1. Quyền: mọi route mới chỉ Admin, trừ `health/jobs`.

#### 12.5.4. Các bước

| Bước | Việc | Xong khi |
|---|---|---|
| **B1 — Dữ liệu học sinh (0.5.7)** | | |
| B.1 | Migration 0007; đặt lịch, hủy, thực hiện xóa (F1, F2); ghi sổ xóa ra R2 | Sau khi xóa, không bảng nào và không tệp R2 nào còn của em đó |
| B.2 | Màn Console: Xóa dữ liệu, Hủy xóa, nhãn "Sẽ xóa ngày …" | Gõ sai tên đăng nhập thì không xóa; nút 36/28 |
| B.3 | Xuất dữ liệu ra HTML, tải ghi âm | Chữ của học sinh không chạy thành mã; không lộ đáp án |
| B.4 | Dọn `ai_log`, `audit_log`, `problem_report`, `session` | Đúng thời hạn; dọn theo lô, hỏng một việc không chặn việc khác |
| **B2 — Sao lưu và khôi phục (0.5.8)** | | |
| B.5 | ADR 0007; `nightly()`, bucket và khóa riêng, tệp kê | Thiếu `BACKUP_KEY` ngoài dev thì báo lỗi, không ghi bản không mã hóa |
| B.6 | `pnpm backup:restore`; đọc sổ xóa sau khôi phục (F3) | Khôi phục xong số dòng khớp tệp kê; em đã xóa không sống lại |
| B.7 | `pnpm datakey:rotate` thay cho "script tạm" trong runbook xoay khóa | Đọc lại được SĐT và TOTP bằng khóa mới |
| B.8 | Diễn tập trên máy: sao lưu, khôi phục vào D1 trống, xoay khóa; ghi kết quả vào runbook | Cần lệnh test |
| **B3 — Cảnh báo và tài liệu (0.5.9)** | | |
| B.9 | `job_run`, `health/jobs`, hai dòng mới ở Giám sát | Dừng việc nền thì chuyển 503 |
| B.10 | Email cảnh báo (Giả lập và Cloudflare), ngưỡng, chống báo dồn | Một sự cố kéo dài chỉ một thư mỗi 24 giờ |
| B.11 | `.github/dependabot.yml` (Q6) | |
| B.12 | Sửa F8; runbook mới "Yêu cầu xóa, xuất dữ liệu"; mô hình đe dọa thêm xóa nhầm, lộ bản sao lưu, sống lại sau khôi phục; dòng chú thích cũ trong `.gitignore`; danh sách kiểm thử tay | Mọi tệp test được nhắc tên đều có thật |

#### 12.5.5. Điều kiện

1. Chủ dự án duyệt và trả lời Q1–Q6; ra lệnh viết mã.
2. **Chờ C3 (tài khoản Cloudflare, tên miền):** bucket thật và vòng đời 30 ngày, email thật, dịch vụ theo dõi bên ngoài, diễn tập trên staging. Mã và diễn tập trên máy không phải chờ.
3. **Chờ tư vấn pháp lý:** theo các bài tóm tắt Nghị định 356/2025 (chưa đối chiếu văn bản gốc), yêu cầu xóa phải được phản hồi trong 2 ngày làm việc và làm xong trong 20 ngày; lịch 7 ngày nằm trong hạn đó. Cần hỏi thêm: việc bản sao lưu còn giữ tới 30 ngày sau khi xóa có được chấp nhận không, và chữ trong biểu mẫu đồng ý.

#### 12.5.6. Kiểm thử (viết cùng mã, chạy khi có lệnh)

- **API:** xóa rồi quét mọi bảng và R2; hủy trong hạn; hỏng giữa chừng rồi chạy lại; giáo viên và học sinh gọi thì 403; dọn đúng mốc ngày; bản sao lưu thiếu tệp hoặc sai mã băm bị từ chối; khôi phục khứ hồi giống hệt.
- **Kiểm sót bảng:** một test liệt kê mọi bảng trong lược đồ; thêm bảng mới mà chưa khai báo cách xóa và sao lưu thì test hỏng.
- **E2E:** Admin đặt lịch xóa, học sinh bị đăng xuất, hủy, đăng nhập lại được; axe.

#### 12.5.7. Rủi ro (cao xuống thấp)

| # | Rủi ro | Giải pháp |
|---|---|---|
| R1 | Xóa nhầm học sinh | Gõ tên đăng nhập, chờ 7 ngày, hủy được |
| R2 | Mất `BACKUP_KEY` hoặc `DATA_KEY` thì bản sao lưu vô dụng | Giữ bản sao ngoài Cloudflare; diễn tập hằng quý dùng chính bản sao đó |
| R3 | Bản sao lưu lộ | Mã hóa, bucket riêng không công khai, chỉ Worker API ghi |
| R4 | Xóa còn sót | Test kiểm sót bảng |
| R5 | Dữ liệu lớn làm việc đêm quá giờ | Đọc theo trang, ghi số dòng và thời gian chạy vào `job_run`; đo với 40 học sinh × 47 mã |

#### 12.5.8. Câu hỏi trước khi viết mã

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Xóa ngay hay chờ? | **Khóa ngay, xóa hẳn sau 7 ngày,** hủy được trong thời gian đó |
| Q2 | Thời hạn giữ nhật ký? | Như bảng ở 12.5.3: AI 90 ngày, báo lỗi đã xử lý 180 ngày, thao tác 365 ngày |
| Q3 | Spec 14.3 ghi "giữ số liệu ẩn danh" khi xóa. Giữ gì? | **Không giữ gì của em đó,** chỉ một dòng nhật ký có id. Bài viết và câu trả lời có thể chứa tên, khó chắc là ẩn danh. Cần sửa câu này trong Spec |
| Q4 | Tệp xuất dạng nào? | **HTML,** phụ huynh mở được ngay; ghi âm tải riêng từng tệp |
| Q5 | Cảnh báo gửi về đâu? | **Email của Admin qua Cloudflare.** Địa chỉ này nằm ở Cloudflare nên cần bạn đồng ý; chưa có tên miền thì dùng bản Giả lập và màn Giám sát |
| Q6 | Bật Dependabot? | **Có, mỗi tháng một lần,** chỉ mở pull request, không tự gộp. Tệp chỉ có tác dụng khi nằm ở nhánh `main`, nên cần bạn cho gộp khi tới lúc |

### 12.6. Kế hoạch C — UI/UX học sinh đạt 9/10 **[Chốt 2026-12-23: chủ dự án duyệt C1 và C2 cùng đề xuất Q1–Q5; C3 và Q6 chưa chốt]**

**Mốc hiện tại:** 8,2/10 (tự chấm trên ảnh 0.5.7–0.5.8, chưa thử máy thật; bài mẫu 60111 7,7). **Đích:** trung bình 11 tiêu chí từ 9,0 và không tiêu chí nào dưới 8,5. Điểm tự chấm là chủ quan, nên mỗi việc có điều kiện "đạt" đo được, và điểm chỉ được công nhận sau đợt C3.

| Tiêu chí | Nay | Đích | Việc |
|---|---|---|---|
| 1 Nhận diện | 8 | 9 | C2.3 |
| 2 Đầu trang | 7,5 | 9 | 0.5.9 (tên bài hai dòng), C1.1 |
| 3 Bố cục | 7,5 | 9 | C1.2, C1.3, C3.1 |
| 4 Nút chính | 8 | 9 | C2.1 |
| 5 Màu sắc | 8 | 9 | C2.4 |
| 6 Ô nhập, bảng chọn | 8 | 9 | C1.4 |
| 7 Nhập mã | 9 | 9 | Giữ |
| 8 Đúng/sai, gợi ý | 8,5 | 9 | C1.5 |
| 9 Hoàn thành | 8 | 9 | C2.2 |
| 10 Cỡ chữ, vùng chạm | 9 | 9 | Giữ, kiểm lại ở C3.1 |
| 11 Nhất quán | 8,5 | 9 | C2.1, C3.1 |

**Đợt C1 — không đổi quy chuẩn**

| # | Việc | Đạt khi |
|---|---|---|
| C1.1 | Đầu trang thêm "Unit · Lesson" bằng chữ nhỏ cạnh mã (dữ liệu đã có trong danh sách bài) | Ở 320px thấy đủ mã, Unit, Lesson, tên bài |
| C1.2 | Bỏ dải trống cuối card Try again: dòng trạng thái nằm trong lề đáy card | Lề đáy không quá 24px (*đổi từ 16px khi viết mã: dòng chữ cao 20px cần chừa lề*); chiều cao card không đổi khi hiện ✓/✗ |
| C1.3 | Màn chào: gộp hai bong bóng hướng dẫn đầu thành ngắn hơn (chữ sửa được ở Cấu hình) | Màn đầu 375×667 thấy đủ lời chào không phải cuộn |
| C1.4 | Card làm bài ghi "3/5" đã chọn; cả ô trong bảng bấm được | Người dùng biết còn thiếu câu nào trước khi Submit |
| C1.5 | Sai thì đưa dòng cần sửa vào tầm nhìn cùng gợi ý | Ở 375×667 thấy gợi ý và dòng đang sửa cùng lúc |

**Đợt C2 — đổi quy chuẩn, cần duyệt từng mục**

| # | Việc | Đổi gì |
|---|---|---|
| C2.1 | Nút ghi âm nền tím khi là việc chính; nút nghe nền hồng nhạt | Spec 5.1–5.2, Bộ tiêu chuẩn A7 (ghi âm đang là nút xám) |
| C2.2 | Card hoàn thành: huy hiệu ✓ lớn chuyển động nhẹ một lần, tắt khi máy bật giảm chuyển động. Không pháo giấy | Thêm hiệu ứng vào Spec |
| C2.3 | Avatar vẽ lại rõ ở 32px; Coach có thêm nét mặt vui ở card hoàn thành | Hình mới; tốt nhất do người vẽ cung cấp SVG |
| C2.4 | Nền khung chat từ xám sang trắng ngả hồng | Token màu mới, kiểm tương phản AA |

**Đợt C3 — kiểm chứng**

| # | Việc | Đạt khi |
|---|---|---|
| C3.1 | Chụp mọi dạng bài ở 320px và 375px, soát card đã thụt 40px | Không tràn ngang, không chữ bị cắt, nút đúng bậc |
| C3.2 | Chủ dự án thử tay trên điện thoại thật | Hết lỗi đã ghi |
| C3.3 | 3–5 học sinh lớp 6 làm 3 bài, không được chỉ dẫn | Ít nhất 4/5 em tự mở được bài và nộp; ghi lại chỗ lúng túng |

**Câu đã hỏi (Q1–Q5 theo đề xuất; Q6 còn mở)**

| Q | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Nút ghi âm nền tím? | Có |
| Q2 | Hiệu ứng ở card hoàn thành? | Có, nhẹ, không pháo giấy |
| Q3 | Nền chat ngả hồng? | Có |
| Q4 | Avatar: tôi vẽ tiếp hay bạn đưa hình? | Bạn đưa hình nếu có; không thì tôi vẽ |
| Q5 | Card vẫn thụt 40px trên màn 320px? | Giữ; nếu C3.1 thấy chật thì bỏ thụt dưới 360px |
| Q6 | Có tổ chức được C3.3 không? | Nếu không, điểm 9 chỉ là tự chấm |


### 12.7. Kế hoạch D — UI/UX trang Admin đạt 9/10 **[Chốt 2026-12-23: chủ dự án duyệt kế hoạch và các đề xuất Q1–Q5; D1–D3 viết chung trong bản 0.5.11; D4.1, D4.2 làm ở bản 0.5.12, D4.3 chờ người thử]**

**Mốc hiện tại:** 6,6/10, riêng tính ngắn gọn 5,5 (tự chấm theo 10 nguyên tắc Nielsen và WCAG 2.2, dựa trên mã 0.5.10 và ảnh chụp 0.5.6; chưa có người dùng thử). **Đích:** trung bình từ 9,0 và không tiêu chí nào dưới 8,5. Điểm chỉ được công nhận sau đợt D4.

**Phạm vi:** 6 trang Tài khoản, Kho Task, Task Form, Nội dung phụ, Cấu hình, Giám sát và khung chung. Khung, bảng và câu báo dùng chung với Lớp học và trang Giáo viên, nên hai nơi này đổi theo phần chung, không sửa nội dung riêng. **Không làm:** nhập hàng loạt, lịch sử phiên bản, biểu đồ, chế độ tối, thay đổi cách chấm hay quyền. Không có migration.

| Tiêu chí | Nay | Đích | Việc |
|---|---|---|---|
| 1 Ngắn gọn | 5,5 | 9 | D2.1–D2.7 |
| 2 Điều hướng | 6 | 9 | D3.1, D3.3 |
| 3 Nhất quán | 8 | 9 | D2.2, D2.6, D3.6 |
| 4 Phân cấp thị giác | 6,5 | 9 | D2.1–D2.3 |
| 5 Tốc độ thao tác | 5,5 | 9 | D3.2–D3.5 |
| 6 Phản hồi | 6 | 9 | D1.1–D1.3, D1.6 |
| 7 Ngăn lỗi | 8,5 | 9 | D1.4, D3.6 |
| 8 Ngôn ngữ | 7 | 9 | D1.7, D2.5 |
| 9 Trợ năng | 7,5 | 9 | D3.6, D4.2 |
| 10 Màn hẹp | 5 | 8,5 | D3.7 |

**Đợt D1 — sửa chỗ gây hiểu nhầm (không đổi quy chuẩn)**

| # | Việc | Đạt khi |
|---|---|---|
| D1.1 | Mật khẩu tạm hiện trong hộp riêng, có nút **Chép**, chỉ đóng khi Admin bấm "Đã chép, đóng" | Câu báo khác không làm mất mật khẩu; đóng rồi thì không xem lại được |
| D1.2 | "Sửa hồ sơ" và "Sửa tên" mở hộp giữa màn hình (`Modal` của console; `Dialog` trong `packages/ui` là cặp câu hội thoại, không phải hộp) | Bấm ở dòng cuối vẫn thấy ngay; đóng thì tiêu điểm về đúng nút vừa bấm |
| D1.3 | Câu báo kết quả nổi ở góc dưới, luôn trong tầm nhìn. Báo thành công tự ẩn sau 6 giây; báo lỗi ở lại tới khi đóng | Làm việc ở dòng cuối của 47 bài vẫn thấy kết quả không phải cuộn |
| D1.4 | Trình soạn: danh sách lỗi mở sẵn, bấm một lỗi thì cuộn tới ô và đặt con trỏ vào đó; khối đang gấp thì tự mở | Mọi lỗi gắn với một ô đều nhảy đúng ô |
| D1.5 | Trạng thái xuất bản gộp một dòng và nêu lý do nút mờ: "Học sinh đang làm v1 · Chưa có thay đổi" | Không còn "Đủ điều kiện xuất bản" cạnh nút Xuất bản bị mờ |
| D1.6 | Đang tải thì hiện "Đang tải…", không hiện số 0; tìm không ra thì có câu báo và nút **Xóa bộ lọc** | Tài khoản và Kho Task đủ ba trạng thái: đang tải, trống, không khớp |
| D1.7 | Giám sát: bấm mã bài trong báo lỗi là mở bài đó; nút "Đã xử lý" thành "Đánh dấu đã xử lý"; chi tiết nhật ký viết bằng tiếng Việt, ẩn mã nội bộ | Từ báo lỗi tới trình soạn đúng bài trong một lần bấm; không còn "via: code" hay chuỗi UUID |

**Đợt D2 — làm gọn (mục có dấu * đổi quy chuẩn)**

| # | Việc | Đạt khi |
|---|---|---|
| D2.1 | Tài khoản: danh sách là chính; nút **+ Tài khoản** mở hộp tạo. Gợi ý nằm dưới đúng ô, chỉ một câu ngắn. Ô đồng ý chỉ hiện sau khi nhập số điện thoại (trừ đồng ý lưu ghi âm) | Ở 1280×800 thấy ít nhất 14 tài khoản |
| D2.2* | Mỗi dòng bảng còn **một nút** (Sửa hoặc Soạn); việc ít dùng vào menu **⋯** (Đặt lại mật khẩu, Khóa; Xuất bản, Gỡ xuất bản, Khôi phục). Việc nguy hiểm vẫn chữ đỏ và vẫn hỏi lại | Không còn cột nút đỏ; menu dùng được bằng bàn phím |
| D2.3* | Chỉ nêu trạng thái **khác bình thường** bằng nhãn cạnh tên: Nháp, Có bản nháp, Đang ẩn, Cần rà lại, giả định, 2 lỗi; Đã khóa, Mật khẩu tạm, Chưa bật xác thực hai bước. Bỏ các cột toàn giá trị giống nhau | Kho Task còn 3 cột (mã, tên kèm nhãn, dạng bài), Tài khoản còn 4 (tên đăng nhập, họ tên, vai trò, phụ huynh). Phiên bản xem trong trình soạn |
| D2.4 | Đầu trang gọn một hàng cao 56px; tên người dùng và số bản chuyển vào menu tài khoản cùng Đăng xuất. Tiêu đề, bộ lọc và nút chính của trang nằm chung một hàng khi đủ chỗ | Ở 1280×900 Kho Task thấy ít nhất 16 bài (nay 12) |
| D2.5 | Rà toàn bộ câu giải thích: mỗi trang tối đa một câu, không quá 90 ký tự; phần còn lại về cạnh ô liên quan hoặc bỏ. Đổi từ kỹ thuật: "TOTP" → "Xác thực hai bước", "Khuôn · chấm" → "Cách làm · cách chấm", "Bài ghi đè" → "Bài có chữ riêng" | Có ca kiểm độ dài câu giải thích đầu trang; các từ cũ không còn trên giao diện |
| D2.6 | Nội dung phụ và mọi khối gấp: dòng cao 36px, bỏ khoảng trống dưới; hiện số mục, ví dụ "60146 · Ask about a friend · 5 mục"; nút Soạn nằm ngay trên dòng. Task Form chỉ hiện số khi khác 0 | Ở 1280×900 Nội dung phụ thấy ít nhất 15 bài |
| D2.7 | Cấu hình: 66 câu Coach chia nhóm gấp theo màn (Chào, Nhập mã, Làm bài, Hoàn thành, Báo cáo, Lớp học, Báo lỗi), mỗi nhóm ghi số câu đã sửa | Mở trang chỉ thấy tên nhóm; tìm kiếm tự mở nhóm có kết quả |

**Đợt D3 — nhanh và tiện (mục có dấu * đổi quy chuẩn)**

| # | Việc | Đạt khi |
|---|---|---|
| D3.1 | Mỗi trang, mỗi bài và mỗi tab có địa chỉ riêng (`#/tasks/<id nội bộ>`), bộ lọc giữ trong địa chỉ. Tự viết, không thêm thư viện; không đưa tên hay từ khóa tìm người dùng vào địa chỉ | Tải lại vẫn ở đúng chỗ; Back và Forward chạy đúng và vẫn hỏi khi còn phần chưa lưu |
| D3.2 | Thanh tên bài, trạng thái, Lưu nháp, Xuất bản dính ở đầu khi cuộn (trình soạn, Task Form, Cấu hình); **Ctrl/Cmd + S** lưu nháp | Ở cuối biểu mẫu vẫn lưu được không phải cuộn; thanh không che ô đang nhập |
| D3.3 | Trình soạn có mục lục dính (Thông tin chung, Nội dung, Audio, Lời sửa, Liên kết, Chữ riêng, Quản lý), có dấu ở phần còn lỗi; nút **Bài trước / Bài sau** theo bộ lọc | Tới bất kỳ phần nào trong một lần bấm; đi 47 bài không phải về danh sách |
| D3.4 | Bấm tiêu đề cột để sắp xếp; tiêu đề bảng dính khi cuộn; Kho Task gấp được theo Lesson và lọc được "Cần xử lý" (nháp, có lỗi, cần rà lại) | Có `aria-sort`; lọc "Cần xử lý" ra đúng các bài có nhãn |
| D3.5* | Chọn nhiều bài để **xuất bản hoặc gỡ xuất bản cùng lúc**; hỏi một lần, nêu số bài; bài nào lỗi thì báo riêng bài đó | 10 bài làm trong 3 bước; dùng API từng bài đang có, không thêm quyền |
| D3.6 | Hộp hỏi dùng chung thay hộp của trình duyệt: tiêu đề là việc, một câu hậu quả, nút mang tên việc ("Gỡ xuất bản", "Giữ nguyên"). Riêng câu hỏi khi đóng thẻ vẫn của trình duyệt. Xóa hẳn phải gõ lại mã bài | Esc là không làm; tiêu điểm đầu ở nút an toàn |
| D3.7 | Dưới 768px: 7 mục thành menu, bảng thành danh sách thẻ, xem trước mở bằng nút | Ở 375px và 768px không tràn ngang; xem, tìm, khóa tài khoản và gỡ bài làm được. Soạn bài vẫn khuyên dùng máy tính |

**Đợt D4 — kiểm chứng (cần lệnh test riêng)**

| # | Việc | Đạt khi |
|---|---|---|
| D4.1 | Chụp 6 trang ở 1280, 768 và 375px, đối chiếu từng điều kiện "đạt" ở trên | Đủ điều kiện; nút đúng bậc 36/28 |
| D4.2 | axe trên mọi trang và hộp; đi hết bằng bàn phím; thử một lượt bằng trình đọc màn hình | Không lỗi axe; không kẹt tiêu điểm |
| D4.3 | Chủ dự án và một người chưa từng dùng làm 6 việc: tạo học sinh và gửi mật khẩu; đặt lại mật khẩu; tìm và sửa một bài rồi xuất bản; xử lý một báo lỗi; sửa một câu Coach; gỡ một bài | Mỗi người tự xong ít nhất 5/6 việc, không cần hướng dẫn; ghi lại chỗ lúng túng |
| D4.4 | Chấm lại 10 tiêu chí theo ảnh mới và kết quả D4.3 | Trung bình từ 9,0; tiêu chí nào dưới 8,5 thì sửa tiếp |

**Kết quả D4 (2026-12-23, bản 0.5.12)**

- **D4.1 đạt:** 43 màn và hộp ở 1280, 768 và 375px, không tràn ngang, không lỗi axe. Kho Task ở 1280×900 thấy 19 bài (mốc 16). Tài khoản: dòng cao 35px nên ước tính đủ 14 dòng, dữ liệu thử chỉ có 9. Nội dung phụ: mới có 11 bài nên chưa đo được mốc 15, cả 11 hiện đủ.
- **D4.2 đạt phần bàn phím:** cả 6 việc của D4.3 làm được chỉ bằng bàn phím (`e2e/admin-keyboard.spec.ts`). **Chưa làm:** trình đọc màn hình, cần người và máy thật.
- **D4.3 chưa làm:** cần chủ dự án và một người chưa từng dùng.
- **Lỗi tìm ra và đã sửa:** tiêu điểm rơi về đầu trang khi mở bài, khi dòng vừa xử lý biến mất, khi nút vừa bấm bị mờ; mục lục trình soạn bị cắt ở 375px; bảng Lớp học chưa thành thẻ ở màn hẹp; nhật ký bị gãy dòng; nhật ký không ghi khi phụ huynh rút đồng ý.
- **D4.4, tự chấm:** ngắn gọn 8,5; điều hướng 9; nhất quán 9; phân cấp 8,5; tốc độ 9; phản hồi 9; ngăn lỗi 9; ngôn ngữ 8,5; trợ năng 8,5; màn hẹp 8,5. Trung bình **8,75**, không tiêu chí nào dưới 8,5 nhưng chưa tới 9,0. Kế hoạch D chỉ khép lại sau D4.3.
- **`pnpm audit`:** thư viện chạy thật không có lỗ hổng. Còn 1 mức vừa ở `drizzle-kit` (kéo theo `esbuild` ≤ 0.24.2, GHSA-67mh-4wv8-2f99), chỉ là công cụ lập trình, không vào bản build.

**Ước lượng điểm:** sau D1 khoảng 7,3; D2 khoảng 8,2; D3 khoảng 8,8; phần còn lại tới 9 phụ thuộc các chỗ sửa từ D4.

**Thứ tự và rủi ro**
- Làm D1 → D2 → D3 → D4. Chủ dự án yêu cầu viết liền D1–D3, nên ba đợt chung một bản; viết xong dừng chờ lệnh test. D1.2 và D1.3 dựng hộp và câu báo dùng chung nên phải làm trước D2.
- D3.6 thay hộp của trình duyệt nên phải viết lại các ca e2e đang bắt hộp đó; D2 đổi tên cột và vị trí nút nên các ca Tài khoản, Kho Task cũng đổi theo.
- D3.1 chạm cách chuyển trang và chặn mất phần chưa lưu: viết ca kiểm cho Back, Forward và tải lại trước khi đổi.
- Tệp gần ngưỡng 450 dòng thì tách; hiện tệp dài nhất của console là `TaskList.tsx`, 222 dòng.
- Khi duyệt: ghi mục có dấu * vào Spec 5.2, 13.1, 13.1c và Bộ tiêu chuẩn với nhãn **[Chốt ngày]**.

**Câu cần chốt**

| Q | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Mỗi dòng một nút, việc ít dùng vào menu ⋯? (D2.2) | Có; đổi lại Khóa và Gỡ xuất bản thêm một lần bấm |
| Q2 | Ẩn trạng thái bình thường, bỏ cột lặp? (D2.3) | Có |
| Q3 | Xuất bản, gỡ nhiều bài cùng lúc? (D3.5) | Có; đây là tính năng mới ngoài Spec nên cần bạn đồng ý riêng |
| Q4 | Xóa hẳn phải gõ lại mã bài? (D3.6) | Có |
| Q5 | Hỗ trợ điện thoại tới đâu? (D3.7) | Xem và xử lý nhanh; soạn bài vẫn ở máy tính |
| Q6 | Có tìm được một người chưa dùng để thử D4.3 không? | Nếu không, điểm 9 chỉ là tự chấm |
