# Lịch sử phiên bản

> **Bản v2 (`GSEC6-v2`, từ 2026-12-21):** đánh số lại từ **0.1.0**, cùng quy tắc `a.x.y`. Mức test: **Mức 1** = kiểu + test đơn vị của gói vừa sửa; **Mức 2** = `pnpm run check` đầy đủ; **Mức 3** = Mức 2 + `pnpm e2e` đầy đủ (Kế hoạch v2 mục 6). Hai bảng dưới là của bản v1 (tới 0.10.3), giữ làm lịch sử; bảng của v2 thêm ở cuối tệp khi có đợt code đầu tiên.

Quy tắc `a.x.y`:

- **a**: 0 = giai đoạn thử nghiệm; 1 = chạy chính thức với học sinh thật.
- **x**: mốc tính năng (bảng dưới). Sang mốc mới thì `y` về 0.
- **y**: tăng 1 sau mỗi đợt code.

Số phiên bản nằm ở `package.json` gốc (nguồn duy nhất), hiện ở menu ☰ của App học sinh và thanh trên của console.
Mỗi đợt code ghi một dòng vào bảng "Các đợt" bên dưới, kèm mức test đã chạy (xem quy ước mức 1/2/3).

## Các mốc (bản v1)

| Mốc | Nội dung | Trạng thái |
|---|---|---|
| 0.1 | Nền: kho mã, mã bài, lược đồ, đăng nhập, tài khoản | Xong |
| 0.2 | Học sinh làm bài dạng Chọn | Xong |
| 0.3 | Sắp xếp và Trả lời ngắn | Xong |
| 0.4 | Nói theo mẫu và Sản phẩm mở | Xong |
| 0.5 | Admin và giáo viên: trình soạn, lớp học, báo cáo, Zalo | Xong |
| 0.6 | Nối dịch vụ thật: Azure, Claude, Zalo | Xong (chờ khóa thật) |
| 0.7 | Bảo mật và chuẩn hóa (Đợt A–F), đổi Mentor thành Coach | Xong |
| 0.8 | Task Form và Kho Task (B3–B8) | Xong (B8 ghi Spec ngày 2026-12-19) |
| 0.9 | Tạo Task mới từ Task Form: "+ Task", xóa và lưu trữ (Kế hoạch 9.11) | Xong |
| 0.10 | Nhiều khối GSEC và nhiều Unit (Kế hoạch 9.12) | Xong |
| 0.11 | Thử nghiệm với lớp thật: staging, pen-test, pháp lý dữ liệu trẻ em | Chưa |
| 1.0.0 | Chạy chính thức | Chưa |

## Các đợt (bản v1)

Ghi chú 2026-12-21: dòng 0.10.3 ghi ngày 2026-12-18 nhưng nằm sau 0.10.2 (2026-12-19). Theo Spec (mục lịch sử), quyết định bỏ đối chiếu sách là ngày 2026-12-18; số phiên bản cho thấy phần mã làm sau 0.10.2. Giữ nguyên để không sửa lịch sử.

| Phiên bản | Ngày | Việc đã làm | Mức test |
|---|---|---|---|
| 0.10.3 | 2026-12-18 | Bỏ hàng Trang sách / Số câu theo sách / Số bài trên sách khỏi trang soạn mọi Task; bỏ hai tiêu chí chặn xuất bản đối chiếu sách và mục "Số câu khớp sách" ở danh sách kiểm tra; ghi Spec 13.3 | Mức 3: typecheck, `pnpm check`, e2e 121/121 ở cổng riêng | (xem dòng 0.10.0) |
| 0.10.2 | 2026-12-19 | Trang tạo Task riêng (9.12.3c): "+ Task" mở trang hai phần (màn thao tác theo Task Form, xem trước tự cập nhật và chạy thử được); `POST /api/admin/tasks` nhận kèm nội dung; Lưu nháp hoặc Lưu và xuất bản; thay hộp "+ Task" cũ | Mức 3: typecheck, `pnpm check` (398 test, 0 lỗi lint), e2e 121/121 ở cổng riêng | (xem dòng 0.10.0) |
| 0.10.1 | 2026-12-18 | Unit và Lesson chỉ là thông tin của Task (9.12.3b): bỏ "+ Unit", "+ Lesson", xóa Unit/Lesson và API tạo/xóa tương ứng; form "+ Task" có ô Khối, Unit, Lesson, Task đồng bộ với Task ID; Unit tự có khi có Task, tự mất khi hết Task; tên Unit và ghi chú AI tùy chọn; đổi Task ID sang Unit mới không cần dựng trước | Mức 3: typecheck, `pnpm check` (397 test); e2e 121/121 ở cổng riêng (lần chạy đầu có 1 test coverage lỗi do trình duyệt, chạy lại đạt) | (xem dòng 0.10.0) |
| 0.10.0 | 2026-12-17 | Đợt 2 (9.12 D1–D9): bảng `unit` (tên, ghi chú cho AI) và khối của lớp (migration 0008, Unit 1 khối 6 "My new school"); API cây Khối → Unit → Lesson, tạo/sửa/xóa Unit và Lesson khi rỗng; Kho Task chọn Khối và Unit, "+ Unit", "+ Lesson"; đổi Task ID sang Unit khác; báo cáo, Zalo, tiến độ tính theo Unit của mã; lớp học chọn khối 6–9, báo cáo lớp có bộ chọn Unit và Lesson theo dữ liệu; khối hiện tại của học sinh (lớp chấp nhận gần nhất, rồi mã mở gần nhất, mặc định 6); App học sinh: "mã kế tiếp" và hoàn thành Lesson trong cùng Unit, "You finished Unit N!", nhận 3 số cuối theo Unit hiện tại, bỏ dự phòng 60111; lời nhắc AI theo khối, tên Unit, ghi chú (Unit 1 khối 6 giống hệt từng ký tự, có test); `pnpm demo:seed` nạp Unit 2 khối 6 và Unit 1 khối 7 | (xem dòng 0.9.0) |
| 0.9.0 | 2026-12-17 | Đợt 1 (9.11 C1–C8): `sourceRef` tùy chọn (Task của App không gắn sách in, chỉ 47 mã ban đầu đối chiếu trang và số câu); khung rỗng 14 dạng (`blankTask`, chỗ chưa nhập ghi "…" và chặn xuất bản); "Nói với AI" thiếu `link.from` chuyển từ lỗi sang việc chặn; `POST /api/admin/tasks`; nút "+ Task" ở Kho Task (chọn Task Form, Task ID kiểm tra ngay, tên bài); xóa Task: chưa có lượt làm thì xóa hẳn, có rồi thì lưu trữ (migration 0007), chặn khi còn liên kết, "Hiện bài lưu trữ" và Khôi phục; Lesson 9 | Mức 3 (chung cho 0.9.0 và 0.10.0): typecheck, `pnpm check` (397 test); e2e lần cuối 119/121 ở cổng riêng. Hai test lỗi: một do test viết sai (đã sửa, chạy lại đạt); một là test trợ năng chập chờn ở 60164/60163 (ô cố định của 60164 còn hiện khi đổi sang 60163), chạy lại riêng 2/2 đạt |
| 0.8.8 | 2026-12-17 | B7 kiểm thử chứng minh đủ 100%: 14 tệp mẫu đầy đủ (`pnpm fixtures:gen`) kèm test phủ lược đồ; lược đồ không bỏ/thêm trường (47 mã); lưu rồi đọc lại giống hệt qua API (47 mã + 14 mẫu); không có khóa chữ hay tham số chết; e2e đọc 47 mã và lưu không sửa giống hệt, e2e sửa mọi ô của 14 tệp mẫu (lệnh lưu bị chặn, không ghi D1), e2e mở đủ 14 trang Task Form, đổi Task Form ở 5 dạng và ghi đè một bài thấy ở App học sinh; ma trận phủ `pnpm coverage:doc` | Mức 3: typecheck, `pnpm check` (367 test), e2e 118/118 ở cổng riêng; ma trận 357/357 trường |
| 0.8.7 | 2026-12-17 | Sửa nguyên tắc B6: Task ID đổi được cho mọi mã (bỏ khóa), tự kiểm tra mã đã có trong Kho Task ngay khi nhập, hộp xác nhận nêu ảnh hưởng; đổi mã chuyển lượt làm, audio, nội dung lưu, liên kết, nguồn audio; Kho Task và học sinh tự xếp theo Task ID, bỏ đổi chỗ ↑ ↓ và kéo thả | Chưa chạy (chờ lệnh test) |
| 0.8.6 | 2026-12-17 | B6 Kho Task: menu bỏ Cấu trúc sách, "Soạn bài" đổi thành Kho Task (`#/book` chuyển về), danh sách theo Unit → Lesson có sửa tên Lesson và đổi chỗ mã (↑ ↓, kéo thả, tắt khi lọc), cột "vị trí · Task"; khối "Ghi đè Task Form" ở trình soạn (mọi chữ và tham số, thay ô ghi đè lẻ của B4); ô Task ID tự tách Grade · Unit · Lesson · Task, chỉ đổi được mã chưa dùng (Spec T7), đổi trong một lô | Mức 3: `pnpm check` đạt (299 test), e2e 49/49 (cổng riêng 8890/5283/5284), ảnh chụp trình duyệt ba màn mới |
| 0.8.5 | 2026-12-17 | B5 Trang Task Form: khai báo cấu trúc 14 form (`formDefs.ts`) và ghi chú 219 khóa chữ (`textNotes.ts`) kèm test phủ lược đồ; API Task Form trả cấu trúc, ghi chú, mã đang dùng và phần ghi đè; trang `#/forms` và `#/forms/:id` (Chữ, Tham số, Cấu trúc, Mã đang dùng, Xem trước; lưu nháp, xuất bản có xác nhận); trình soạn lấy mặc định từ Task Form hiệu lực, xem trước ghi rõ khi dùng Task Form nháp | Mức 3: `pnpm check` đạt (299 test), e2e 49/49 (cổng riêng 8890/5283/5284), ảnh chụp trình duyệt ba màn mới |
| 0.8.4 | 2026-12-17 | B4 đợt 2: sáu trường mới (Nói theo mẫu: dòng tiếng Việt và giọng mẫu từng đơn vị; Mảnh từ: cách sắp xếp khác vẫn đúng; Điền chỗ trống: gợi ý riêng từng câu; Viết theo khung: từ khóa kiểm tra và Thử câu; Nói với AI: thời lượng Question 2; Chọn ma trận: hiển thị bảng/hộp), ô Thử câu cho kho chi tiết 60154, cách nhập được phép thành tham số Task Form (10 mã bỏ giá trị trùng mặc định) | Mức 2: `pnpm check` đạt (vitest 258 + test mới), e2e chưa chạy (cổng 8790 bị tiến trình cũ giữ) |
| 0.8.3 | 2026-12-17 | B4 đợt 1: ô số bài trên sách, sửa liên kết `saveFor`/`from` kèm kiểm tra hai chiều (API trả `links`), khối "Dữ liệu giả lập" cho 13 form | Mức 2: `pnpm check` đạt, vitest tools/content 12/12 |
| 0.8.2 | 2026-12-17 | Sửa lỗi sau rà soát B3: lưu nháp Task Form chỉ ghi đè khi dòng còn là nháp (bản đã xuất bản bất biến); màn chat chờ chữ Coach tối đa 1,5 giây | Mức 1: typecheck đạt, vitest forms 7/7, e2e 46/46 |
| 0.8.1 | 2026-12-17 | B3: nền Task Form (danh mục 219 khóa chữ + 43 câu Coach chung, lược đồ, bảng `task_form_version`, ghim phiên bản vào lượt làm, API Admin, chấm theo Task Form, ngưỡng đạt chuyển từ bài sang Task Form, luật chặn chữ cứng); thêm hiển thị số phiên bản | Mức 3: `pnpm check` đạt (254 test, 0 lỗi lint), e2e 46/46, coverage 92,7% dòng |

## Các đợt (bản v2)

| Phiên bản | Ngày | Nội dung | Test |
|---|---|---|---|
| 0.1.0 | 2026-12-21 | GĐ0 Nền móng (Kế hoạch v2 mục 12.0): kho pnpm + git (`main`, chưa commit); cổng chất lượng `pnpm run check` 11 bước (mỗi bước đã thử vi phạm cố ý và chặn đúng); `packages/codes`; `packages/content` (lược đồ 14 Task Form tách công khai/riêng, 219 khóa chữ + 43 câu Coach, ghép 3 lớp, `toPublic()` lọc bằng lược đồ công khai, `checkTask()` theo 13.3); nội dung đợt 1: 14 bài chuẩn + `docs/Nội dung đợt 1.md`; `packages/ui` (token, nút 44/32/64 và 36/28, chữ `<b>` an toàn); `apps/api` (Hono, D1 22 bảng, migration 0000, nạp nội dung, đổi Task ID giữ liên kết theo ADR 0005, khối bảo mật nền mục 8.1, Durable Object `Limiter`); khung `apps/student`, `apps/console`; `wrangler.toml` 3 môi trường; CI viết sẵn | Mức 2: `pnpm run check` đạt (225 test, độ phủ dòng 94%, nhánh 94%), `pnpm audit` không lỗ hổng; chạy thử `pnpm dev` và đo nút 44px trên khổ 375×812. **Chờ chủ dự án duyệt tay** |
| 0.2.0 | 2026-12-21 | GĐ1 Khung học sinh + Chọn (Kế hoạch v2 mục 12.1): `packages/grading` (chấm Chọn ma trận, ngân hàng có `reuse` và ghép 1–1, không khóa; khóa dần lựa chọn sai; gợi ý theo bậc; nhãn lượt); API tài khoản và phiên (đăng nhập tên/email, khóa 5 lần qua Durable Object, đổi mật khẩu bắt buộc, TOTP Admin, `pnpm account:create`), API làm bài (ghim phiên bản, gợi ý từng bước, đáp án và script chỉ ở card kết thúc, mã kế tiếp), API Admin (tài khoản, xuất bản/gỡ có `audit_log`); `packages/ui` (card, dòng trạng thái giữ chỗ, ô gợi ý, ô đáp án, bảng ma trận, chat, keypad, nhắc trên Submit 2,6 giây, bộ neo cuộn 26px, thanh nghe hai lượt và Script với audio giả lập); `packages/task-ui` (`TaskView`, danh mục module, khuôn Cả bài, 3 module Chọn, card kết thúc, card Listen); App học sinh (đăng nhập, đổi mật khẩu, chat, keypad, Keep going/Switch, Reset, mã kế tiếp, `chat.fixed`, `chat.later`); Console tối thiểu (đăng nhập + TOTP, tài khoản, Kho Task xuất bản); nội dung đợt 2: 20 mã Chọn + `docs/Nội dung đợt 2.md`; e2e Playwright (`pnpm e2e`); ảnh duyệt `docs/Ảnh GĐ1/` | Mức 2: `pnpm run check` đạt (325 test, độ phủ dòng 97,3%, nhánh 92,9%); Mức 3: `pnpm e2e` 12/12 (23 mã Chọn chạy trọn kể cả bước sửa, dò mạng không lộ đáp án, đo nút, mép 26px, nhắc 2,6 giây, axe WCAG 2.1 AA); `pnpm audit` 1 mức trung bình (esbuild cũ trong `drizzle-kit`, chỉ dùng khi dev). **Chờ chủ dự án duyệt tay** và thử điện thoại thật |
