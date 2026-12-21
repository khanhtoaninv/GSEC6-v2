# GSEC6 — Kế hoạch dựng app (nền tảng code và vận hành)

> **Ghi 2026-12-21:** đây là kế hoạch và nhật ký dựng **bản v1** (thư mục `GSEC6\`, tới v0.10.3). Kế hoạch hiện hành là **`Kế hoạch dựng app v2.md`**; mục 2.1, 2.3–2.7, 3, 5, 6 ở đây vẫn áp dụng trừ chỗ v2 ghi khác. Các chỗ đã bị quyết định sau thay được đánh dấu *(đã thay …)*.

**Ngày:** 2026-12-16 · **Căn cứ:** `docs/Spec v2.md` (bản 2.0) và bốn bản phác thảo (`Phác thảo dạng gốc/`, `Phác thảo Admin/`, `Phác thảo Giáo viên/`, `Phác thảo Vào lớp/`).
**Nhãn:** **[Đề xuất]** = Claude đề xuất, chủ dự án cần duyệt. Chỗ nào Spec đã chốt thì ghi theo Spec.

---

## 1. Kết quả rà soát

### 1.1. Đủ để dựng

- **Nội dung và hành vi:** 47 mã quy về 5 dạng gốc, 14 biến thể dữ liệu (đếm trên `DEMOS` của phác thảo: Chọn ma trận 16, ngân hàng 6, không khóa 1; Sắp xếp theo nhãn 2, mảnh 1; Trả lời ngắn điền 1, câu 3; Nói theo mẫu 3; Mở: viết 3, nói với AI 6, biểu mẫu 2, đoạn văn 1, hỏi–đáp 1, hỏi AI 1). Hai khuôn luồng, bốn kiểu chấm, bậc thang 3 bậc, card kết thúc, quy tắc bố cục: Spec mục 4–8.
- **Giao diện:** phác thảo học sinh đã duyệt tay từng mã; quy chuẩn nút, nhắc thiếu, thanh phát, thanh tiến độ đã chốt.
- **Admin, Giáo viên, Vào lớp:** có phác thảo chạy được và mục Spec tương ứng (10.4, 10.4a, 13).
- **Dữ liệu:** mô hình thực thể (14.2), quy tắc phiên bản task (T7), dữ liệu ghi cho mỗi lần làm (10.1).
- **Nghiệm thu:** Spec 17.3 + `docs/Danh sách kiểm thử tay.md` (106 dòng).

### 1.2. Mâu thuẫn và chỗ thiếu trong tài liệu

| # | Chỗ | Vấn đề | Cách xử lý |
|---|---|---|---|
| R1 | Spec U3 | Ghi giáo viên "thêm học sinh vào lớp", trái với 10.4a (giáo viên không tự thêm) | **Đã sửa** trong Spec |
| R2 | Spec 17.3 | Nghiệm thu "nút 3 bậc ở mọi màn hình", trong khi Admin và Giáo viên dùng chuẩn 36/28 | **Đã sửa**: 44/32/64 cho App học sinh, 36/28 cho máy tính |
| R3 | Spec 4.1, D4 và 10.4a | "Một màn hình duy nhất dạng chat" nhưng đã chốt có **menu** chứa "Lớp học"; header hiện chỉ có nút keypad, chưa có chỗ đặt menu | **Đã chốt (Q1):** nút ☰ riêng; Spec đã cập nhật |
| R4 | Spec 14.4 và phác thảo | Phác thảo giữ đáp án (`key`, `accept`, `fullLines`) trong trình duyệt. Bản thật nếu làm vậy thì học sinh mở công cụ trình duyệt là thấy đáp án, trái nguyên tắc "không lộ đáp án" | **Chấm ở máy chủ** (mục 2.4) |
| R5 | Spec 14.1 | Đề xuất KV cho giới hạn tốc độ; KV không nhất quán tức thời nên đếm lượt (5 lần sai mã lớp, lượt AI/ngày) có thể sai | Dùng **Durable Objects** hoặc bảng D1 cho bộ đếm |
| R6 | Chưa có phác thảo | Đăng nhập, đổi mật khẩu, quên mật khẩu (Admin đặt lại), Admin Tài khoản và lớp chi tiết, Cấu hình, Giám sát | Thiết kế ngay trong giai đoạn dựng tương ứng (mục 4), duyệt trên bản chạy thật |
| R7 | Spec 11.3–11.4 | Chưa nói định dạng ghi âm. iPhone (Safari) thu ra AAC/MP4; dịch vụ chấm phát âm thường cần WAV PCM 16 kHz hoặc Opus | Thu bằng Web Audio, xuất **WAV PCM 16 kHz mono** ngay trên máy (mục 2.6) |
| R8 | Spec 7.3, 16.1 | Mastery (O3), Coach tự do (O2), pháp lý (O9) chưa chốt | Không chặn dựng; lưu dữ liệu thô, bật tính năng theo cờ cấu hình |
| R9 | Thư mục dự án | Chưa phải kho git, chưa có sao lưu mã | Khởi tạo git + kho riêng tư ở Giai đoạn 0 |

---

## 2. Nền tảng code **[Đề xuất]**

### 2.1. Chọn công nghệ

| Lớp | Chọn | Lý do |
|---|---|---|
| Ngôn ngữ | **TypeScript** khắp nơi | Một kiểu dữ liệu nội dung dùng chung cho App, Admin, máy chủ |
| Giao diện (3 mặt) | **React + Vite** **[Chốt 2026-12-16, Q2]** | Phổ biến nhất, dễ tìm người tiếp quản, nhiều thư viện. Bù phần nặng hơn Preact (~40 KB) bằng tách mã theo màn và theo dạng bài, chỉ tải module khi mở mã |
| CSS | CSS thuần theo biến (giữ token của phác thảo: `--p`, `--ps`, xám #6b7280…) | Phác thảo đã có hệ màu và kích thước đã duyệt; chuyển thẳng, không qua framework CSS |
| Icon | **Lucide** (như phác thảo) | Đã chốt |
| API | **Cloudflare Workers + Hono** (định tuyến) + **Zod** (kiểm tra dữ liệu vào) | Theo T6; Hono nhỏ, chạy tốt trên Workers |
| Cơ sở dữ liệu | **Cloudflare D1** (SQLite) + **Drizzle ORM** và migration | Theo Spec 14.1; Drizzle sinh kiểu TypeScript từ lược đồ |
| Tệp | **R2**: audio sách, bản ghi âm (quy tắc vòng đời 365 ngày), tệp xuất CSV | Theo T5 |
| Bộ đếm, khóa | **Durable Objects** | Đếm chính xác (R5) |
| Việc nền | **Queues** (Zalo, xử lý audio) + **Cron Triggers** (xóa bản ghi quá hạn, tổng hợp báo cáo, sao lưu) | Theo Spec 14.1 |
| Gen AI | **Claude API** qua **Cloudflare AI Gateway** (nhật ký, giới hạn, đổi model không sửa code). Model nhỏ (Haiku 5.5) cho phân loại/kiểm tra nhanh; model mạnh (Sonnet 5.5) cho nhận xét Rubric | Spec 11.5; chọn model bằng cấu hình |
| STT + chấm phát âm | **Azure Speech** (vùng Đông Nam Á) qua adapter: một dịch vụ làm cả STT lẫn Pronunciation Assessment | Spec 11.4 đã nêu; phải thử với giọng học sinh Việt Nam trước khi chốt |
| Zalo | Zalo OA + ZNS qua adapter | Spec 10.5 |
| Kiểm thử | **Vitest** (đơn vị: chấm điểm, phân tích mã, kiểm tra xuất bản) + **Playwright** (luồng thật trên khổ 375×812 và máy tính) | Tự động hóa `docs/Danh sách kiểm thử tay.md` và các phép đo (nút đúng bậc, mép card đứng yên) |
| Quản lý mã | Git + GitHub riêng tư, **pnpm workspaces** | Một kho cho mọi phần |

Không chọn: SvelteKit/Next.js (thêm lớp máy chủ không cần), app gốc iOS/Android (D8: web app), offline (D9).

### 2.2. Cấu trúc kho **[Chốt 2026-12-16: dựng ngay ở thư mục gốc `GSEC6\`]**

Mã sản phẩm nằm cùng cấp với `docs\` và `Phác thảo ban đầu\`. `Phác thảo ban đầu\` (phác thảo, PDF sách, WS) chỉ để tham chiếu, đã loại khỏi git (`.gitignore`) và **xóa được bất cứ lúc nào** miễn là mã dựng không import hay đọc gì từ đó: dữ liệu 47 mã được sao một lần thành tệp trong `content/`, tài liệu chuẩn đã dời sang `docs\`, icon lấy từ npm.

```
GSEC6\
  docs\               Spec v2, Bộ tiêu chuẩn, Danh sách kiểm thử tay, Spec v1.1 (lịch sử), Bản mã nguồn (tự sinh)
  Phác thảo ban đầu\  chỉ tham chiếu, không nằm trong git
  package.json, pnpm-workspace.yaml, tsconfig.base.json
  apps/
    student/           App học sinh (điện thoại: chat + keypad + card)
      src/features/    chat · keypad · join-class · menu · report · login
    console/           Bảng điều khiển máy tính cho GIÁO VIÊN và ADMIN (một app, menu và quyền theo vai trò)
      src/features/    giáo viên: classes · progress · wrong-answers · student-detail · reports
                       Admin: book-structure · authoring (forms/ mỗi biến thể một tệp) · audio · accounts · settings · monitoring
                       chung: login · menu theo vai trò
    api/               Worker
      src/routes/      theo tính năng (join-class, attempts, progress, tasks…), mỏng
      src/domain/      theo thực thể: attempts · classes · tasks · accounts · reports · notifications
      src/policy/      MỘT chỗ duy nhất trả lời "ai được xem/sửa gì" (học sinh, giáo viên, Admin)
    jobs/              Worker: hàng đợi Zalo, cron xóa ghi âm, sao lưu
  packages/            chỉ chứa thứ dùng chung từ 2 nơi trở lên
    content/           Lược đồ nội dung (Zod), tách public/ (nhãn, số câu, gợi ý) và private/ (đáp án) — một nguồn cho mọi nơi
    grading/           Hàm chấm thuần. CHỈ api và console được import
    codes/             Phân tích mã G UU L T (một hàm duy nhất, O1)
    task-ui/           5 module dạng bài + 2 khuôn luồng + thành phần chung (card, ladder, recorder, scriptPlayer…); học sinh làm bài và Admin xem trước
    ui/                Token, nút 3 bậc (điện thoại), nút máy tính 36/28, icon
    adapters/          Giao diện chung + bản giả lập cho STT, phát âm, AI, Zalo, audio
  content/
    gsec6-u1/          47 tệp JSON nội dung ban đầu (sinh một lần từ phác thảo, cờ provisional)
  e2e/                 Kịch bản Playwright, chia student/ và console/
  tools/               Script nạp nội dung, sinh bản đồ mã nguồn, kiểm tra luật phụ thuộc
```

### 2.2a. Nguyên tắc tổ chức mã **[Chốt 2026-12-16]**

**Mục tiêu:** sửa nội dung của một loại tài khoản thì vào `apps/student` hoặc `apps/console`, tìm đúng thư mục tính năng; vẫn giữ các thành phần kết nối với nhau.

- **Chia theo tính năng, gom file liên quan một chỗ.** Trong mỗi app, mỗi tính năng một thư mục chứa màn hình, văn bản, kiểu, kiểm thử. Ví dụ màn nhập mã lớp: `apps/student/src/features/join-class/`; API tương ứng `apps/api/src/routes/join-class.ts`. **Tên tính năng giống nhau ở giao diện và API** để lần theo là thấy.
- **Hai app giao diện, không phải ba.** Giáo viên và Admin dùng chung `console` vì cùng là máy tính, cùng bộ bảng, biểu mẫu, hộp xác nhận, nút 36/28, màn đăng nhập. Khác nhau ở menu và quyền. Bảo mật nằm ở API (kiểm quyền mọi truy vấn), không phụ thuộc việc tách app; mã Admin được tách gói để giáo viên không tải về.
- **API chia theo thực thể, quyền gom một chỗ.** `attempts`, `classes`, `tasks`… được nhiều vai trò cùng đọc nên truy vấn nằm ở `domain/`, route chỉ mỏng; mọi kiểm tra quyền nằm trong `policy/`, không rải trong route.
- **Chỉ đặt vào `packages/` thứ dùng từ hai nơi trở lên.** Dạng bài nằm ở `packages/task-ui`, vì học sinh làm bài và Admin xem trước cùng dùng; giao diện hẹp `mount(task, ctx) → onDone(result)`, Admin truyền `ctx` giả lập.
- **Chỉ tạo thư mục khi có mã đầu tiên** và tách thêm khi một tính năng lớn quá, tránh chia thừa từ đầu.

**Luật phụ thuộc, kiểm tra tự động trong CI** (công cụ như dependency-cruiser hoặc eslint boundaries):
1. `apps/student` **không** import `apps/console`, `packages/grading`, `packages/content/private`: không để đáp án lọt vào bản tải của học sinh.
2. `packages/*` không import `apps/*`.
3. `apps/*` không import lẫn nhau (trừ qua `packages/`).
4. Kiểm tra quyền chỉ trong `apps/api/src/policy/`.
5. Bản xem trước của Admin **chấm qua API ở chế độ nháp**, không chấm trong trình duyệt.

**Bản đồ mã nguồn tự sinh:** script trong `tools/` quét thư mục tính năng và sinh `docs/Bản đồ mã nguồn.md` (theo vai trò: tính năng, giao diện, API, kiểm thử), chạy ở CI; không viết tay để tránh lỗi thời.

### 2.3. Module dạng bài

- Mỗi dạng một module trong `task-ui` với giao diện chung `mount(task, ctx) → onDone(result)` (Spec 14.1). Thành phần dùng chung lấy từ `engine.js` của phác thảo: `ladder`, `unitFlow`, `unitStrip`, `repairQueue`, `recorder`, `confirmTranscript`, `modeSwitch`, `answerInput`, `scriptPlayer`, `finishTask`, `nudgeSubmit`, bộ neo cuộn.
- Phác thảo là **mẫu hành vi**: viết lại có kiểu, có kiểm thử, không chép nguyên. Mỗi module xong phải chạy được mọi mã cùng dạng bằng dữ liệu, không có nhánh riêng theo mã (trừ biến thể đã khai báo trong lược đồ).
- Admin xem trước bằng **chính module này** với `ctx` giả lập; việc chấm của bản xem trước đi qua API ở chế độ nháp (luật 5 ở 2.2a), không chấm trong trình duyệt.

### 2.4. Chấm điểm và bảo vệ đáp án

- App chỉ nhận **bản công khai** của task: nhãn, số câu, gợi ý, cấu hình hiển thị. Không có `key`, `accept`, `fullLines`, đáp án mẫu.
- Mỗi lần nộp gọi `POST /attempts/:id/submit`; máy chủ chấm bằng `packages/grading`, trả đúng/sai, lựa chọn bị khóa, gợi ý bậc kế. Mục tiêu < 300 ms (Spec 14.4).
- Đáp án hoàn chỉnh chỉ trả về ở bước kết thúc (`See details`).
- Bài làm dở không lưu (B2): máy chủ tạo `attempt` khi mở mã, đánh dấu bỏ dở nếu không tới card kết thúc; lần bỏ dở không tính vào báo cáo.
- Dữ liệu giả lập (`demo*` của phác thảo) chỉ nằm trong adapter giả lập, không gửi cho học sinh ở môi trường thật.

### 2.5. Nội dung, phiên bản, xuất bản

- `task` + `task_version` (JSON theo lược đồ Zod của dạng). Lưu nháp tự do; **xuất bản** chạy kiểm tra 13.3 bằng cùng một hàm ở Admin và API; mỗi lần xuất bản tăng phiên bản; kết quả gắn phiên bản đã làm (14.3).
- Môi trường thật từ chối nội dung `provisional`; môi trường thử cho phép (để duyệt).
- Cặp liên kết (13.1a): xuất bản cả cặp, mã nhận không xuất bản trước mã nguồn, cờ "Cần rà lại".
- Nạp ban đầu: script chuyển `DEMOS` của phác thảo thành 47 tệp JSON, chạy qua lược đồ, gắn `provisional` cho các mã ở Spec 16.2. Admin thay dữ liệu thật dần.

### 2.6. Âm thanh, ghi âm, AI

- **Ghi âm:** chỉ khi học sinh bấm; AudioWorklet thu PCM, xuất WAV 16 kHz mono (R7); tải lên R2 qua địa chỉ ký hạn ngắn; xử lý từ chối quyền micro và mất mạng bằng thông báo rõ.
- **Luồng bài nói:** thu → STT → ô You said sửa được → That's right → chấm (B5). Nói theo mẫu: gửi audio + văn bản mẫu sang chấm phát âm, không qua STT.
- **Rubric AI:** prompt có phiên bản, tiêu chí lấy từ task, đầu ra JSON theo lược đồ; lưu prompt + đầu ra thô (`ai_log`). Timeout và thử lại; lỗi thì báo "chưa đánh giá", không chấm sai (11.3, 14.4).
- **Ba nguồn mỗi khả năng** (T2): Tải lên / Gen AI / Giả lập; mặc định Giả lập, đổi ở Cấu hình theo task hoặc toàn hệ thống.
- **Giới hạn chi phí:** lượt AI mỗi mã/ngày/học sinh (Durable Objects), mẫu cố định cho câu Coach ở mốc chuẩn (4.1), gửi mã ẩn danh thay tên học sinh (15).

### 2.7. Tài khoản và quyền

- Ba vai trò: học sinh, giáo viên, admin. Phiên bằng cookie HttpOnly, SameSite=Lax, Secure. Mật khẩu băm PBKDF2-SHA256 qua WebCrypto (chạy được trên Workers; số vòng chọn theo giới hạn CPU của gói trả phí).
- Kiểm quyền ở API cho mọi truy vấn: học sinh chỉ dữ liệu của mình; giáo viên chỉ học sinh **đã chấp nhận** vào lớp mình; nghe ghi âm có `audit_log`.
- Admin: đề xuất thêm mã xác thực 2 bước (TOTP) trước khi chạy thật.

---

## 3. Vận hành **[Đề xuất]**

### 3.1. Môi trường

| Môi trường | Dùng cho | Dữ liệu |
|---|---|---|
| **dev** | Máy lập trình (`wrangler dev`, D1/R2 cục bộ) | Dữ liệu mẫu |
| **staging** | Chủ dự án duyệt, Academic Team soạn và thử; mỗi thay đổi có bản xem trước riêng | Cho phép `provisional`; adapter giả lập mặc định |
| **production** | Học sinh thật | Chặn `provisional`; adapter thật khi đã có khóa |

Mỗi môi trường có D1, R2, hàng đợi, khóa bí mật riêng (cấu hình môi trường của Wrangler). Không dùng chung dữ liệu.

### 3.2. Quy trình phát hành

1. Mỗi thay đổi đi qua nhánh + pull request.
2. CI (GitHub Actions): kiểm tra kiểu, lint, Vitest, Playwright trên bản xem trước.
3. Gộp vào nhánh chính → tự triển khai **staging** (chạy migration D1 trước rồi mới triển khai Worker).
4. Chủ dự án duyệt trên staging → bấm triển khai **production** (thủ công, có ghi chú phiên bản).
5. Migration chỉ thêm, không xóa cột trong cùng một lần phát hành (để quay lại bản trước được).

### 3.3. Giám sát và sự cố

- Nhật ký Workers (lưu có thời hạn, không ghi nội dung câu trả lời hay giọng nói vào log).
- Bắt lỗi giao diện (Sentry hoặc tương đương, bật lọc dữ liệu cá nhân).
- Màn **Giám sát** của Admin (13.1 mục 7): hàng đợi Zalo, lỗi AI/STT, tỉ lệ lỗi theo adapter, bản ghi âm sắp hết hạn.
- Cảnh báo khi tỉ lệ lỗi adapter vượt ngưỡng hoặc chi phí AI trong ngày vượt hạn mức; khi đó tự chuyển sang Giả lập và báo rõ trên App.

### 3.4. Sao lưu và dữ liệu

- D1: dùng khả năng khôi phục theo thời điểm của D1 + bản xuất đêm sang R2 (giữ 30 ngày).
- R2: quy tắc vòng đời xóa bản ghi âm sau 365 ngày (T5) + cron đối chiếu để xóa bản ghi trong cơ sở dữ liệu.
- Xóa tài khoản theo yêu cầu: xóa dữ liệu cá nhân và ghi âm, giữ số liệu ẩn danh (14.3).

### 3.5. Riêng tư và pháp lý (cần làm trước khi chạy thật)

- Học sinh 11–14 tuổi: cần **đồng ý của phụ huynh** (và của học sinh theo quy định) cho ghi âm và nhận Zalo; lưu thời điểm và bằng chứng (Spec 15).
- Dữ liệu được xử lý ở máy chủ ngoài Việt Nam (Cloudflare, Anthropic, Microsoft): **cần pháp lý xác nhận** nghĩa vụ theo quy định bảo vệ dữ liệu cá nhân của Việt Nam, gồm hồ sơ chuyển dữ liệu ra nước ngoài.
- Chính sách quyền riêng tư và điều khoản dùng cho học sinh, phụ huynh, giáo viên.
- Gửi AI mã ẩn danh, không gửi tên, số điện thoại.

### 3.6. Chi phí (định tính; kiểm lại bảng giá khi chốt)

| Khoản | Đặc điểm |
|---|---|
| Cloudflare | Gói Workers trả phí (cần cho giới hạn CPU khi băm mật khẩu và chấm); D1, R2, Queues tính theo dùng, nhỏ ở quy mô vài lớp |
| Claude API | Lớn nhất và biến động nhất: tỉ lệ theo số lượt bài Mở và Study with AI; kiểm soát bằng giới hạn lượt, mẫu cố định, model nhỏ cho việc đơn giản |
| Azure Speech | Tính theo phút âm thanh; bài nói ngắn (5–45 giây/lượt) |
| Zalo ZNS | Tính theo tin; một tin mỗi Lesson hoàn thành |

Trước pilot: đo chi phí thật trên staging với một lớp thử, đặt hạn mức tháng ở AI Gateway và Azure.

### 3.7. Vận hành nội dung

- Người soạn làm trên **staging**: soạn → AI nháp lời sửa → duyệt → xuất bản staging → chủ dự án/Academic duyệt → xuất bản production (sao chép phiên bản, không nhập lại).
- Mỗi Unit mới: thêm nội dung qua Admin; chỉ cần code mới khi có **dạng bài mới** (Spec 8: thêm một thẻ + một module).

### 3.8. Hỗ trợ người dùng

- Admin đặt lại mật khẩu, khóa/mở khóa tài khoản; giáo viên gửi lại mã lớp.
- Hướng dẫn ngắn (1 trang) cho giáo viên và học sinh trước pilot.
- Kênh báo lỗi: mục "Báo lỗi" trong menu App gửi kèm mã bài, thiết bị, thời điểm (không kèm ghi âm).

---

### 3.9. Chuyển giao tài khoản (theo Q3)

Ghi lại từng tài khoản (Cloudflare, GitHub, Claude API, Azure, tên miền) ngay khi tạo: chủ sở hữu hiện tại, email đăng ký, nơi lưu khóa. Trước pilot: chuyển GitHub và Cloudflare sang tổ chức của pháp nhân (chuyển được không mất dữ liệu); tạo khóa Claude API và Azure mới dưới pháp nhân rồi thay khóa bí mật trong Workers; thu hồi khóa cũ. Không ghi khóa vào kho mã.

---

## 4. Kế hoạch dựng theo giai đoạn

Mỗi giai đoạn kết thúc bằng bản chạy trên staging để chủ dự án duyệt tay (như cách đã làm với phác thảo). Kích cỡ: S nhỏ, M vừa, L lớn (tương đối, không hẹn ngày).

| GĐ | Nội dung | Kết quả kiểm chứng | Cỡ |
|---|---|---|---|
| **0. Nền móng** | Git + kho riêng tư; khung pnpm (hai app `student` và `console` + `api`); luật phụ thuộc và script sinh bản đồ mã nguồn (2.2a); Worker API + D1 + R2 + Drizzle; ba môi trường; CI/CD; lược đồ `content` cho 14 biến thể; script nạp 47 mã từ phác thảo; `codes`; token giao diện và nút | Staging chạy; 47 tệp nội dung qua lược đồ không lỗi; CI xanh | M |
| **1. Khung học sinh + Chọn** | Đăng nhập (màn mới); khung chat, keypad, Ask your Coach, mã 3 số; bộ neo cuộn; card, ladder, khuôn Cả bài; chấm máy chủ; module **Chọn** (ma trận, ngân hàng, không khóa); card kết thúc, Reset, đổi mã Keep going/Switch; Admin tối thiểu (đăng nhập, tạo tài khoản, xuất bản) | 23 mã Chọn chạy trọn luồng trên điện thoại thật; đáp án không có trong dữ liệu gửi xuống trình duyệt; Playwright đo nút 44/32 | L |
| **2. Sắp xếp, Trả lời ngắn, audio** | Module Sắp xếp (nhãn, nhóm, mảnh), Trả lời ngắn (điền, câu); khuôn Từng đơn vị, thanh tiến độ và xem lại; thanh phát audio + script; bộ chuyển Speak/Type (Speak giả lập) | 30 mã; mép card đứng yên ở mọi bước (đo tự động) | M |
| **3. Nói và Mở** | Ghi âm WAV, adapter STT + phát âm (giả lập, rồi Azure), Nói theo mẫu; Mở: viết theo khung, biểu mẫu, đoạn văn, hỏi–đáp, hỏi AI, Study with AI; Rubric AI qua AI Gateway; dữ liệu liên kết giữa mã; thử Azure với giọng học sinh thật | 47 mã; bài Mở chỉ hiện nhãn; lỗi dịch vụ ngoài thì báo rõ, không chấm sai | L |
| **4. Admin, Giáo viên, Vào lớp** | Admin đầy đủ theo 13.1b (cấu trúc sách, bộ soạn 14 biến thể, chip + thử câu, lời sửa AI nháp → duyệt, audio + chia đoạn, kiểm tra xuất bản, cặp liên kết, Cấu hình, Giám sát, Tài khoản và lớp); trang Giáo viên 5 màn + CSV (trong app `console`); luồng vào lớp + menu App; mã báo cáo 60110…60100; Zalo (giả lập); khen thưởng nhẹ | Bản thử với một lớp trên staging | L |
| **5. Dữ liệu thật và pilot** | Thay dữ liệu `provisional`; nhập gợi ý cho 13 mã; audio thu thật; đối chiếu đáp án in; bật adapter thật; hoàn tất pháp lý và đồng ý phụ huynh; kiểm thử chấp nhận với học sinh | Production mở cho lớp pilot | M |

Phụ thuộc bên ngoài cần bắt đầu **song song từ Giai đoạn 0** vì mất thời gian chờ: tài khoản Cloudflare (gói trả phí), khóa Claude API, tài khoản Azure, đăng ký Zalo OA và duyệt mẫu ZNS, tư vấn pháp lý, Academic Team thu audio và đối chiếu đáp án.

---

## 5. Rủi ro chính

| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| Chấm phát âm kém với giọng trẻ em Việt Nam | Điểm Nói theo mẫu sai, học sinh nản | Thử sớm ở GĐ3 với 10–20 mẫu giọng thật; ngưỡng chỉnh ở Admin; giữ lối ra Move on |
| Micro trên iPhone/Android cũ không ổn định | Không thu được | Kiểm thử thiết bị thật ở GĐ1–3; luôn có Type thay Speak (B9) |
| Chi phí AI vượt dự kiến | Tốn tiền | Hạn mức AI Gateway, giới hạn lượt, model nhỏ, mẫu cố định |
| Zalo duyệt mẫu tin chậm | Chưa gửi được tin phụ huynh | Chạy giả lập (ghi nhật ký), không chặn pilot |
| Pháp lý dữ liệu trẻ em và chuyển dữ liệu ra nước ngoài | Không được chạy thật | Bắt đầu tư vấn từ GĐ0; tắt ghi âm lưu trữ nếu chưa đủ điều kiện |
| Dữ liệu sách chưa đủ | Không xuất bản được mã | Kiểm tra 13.3 chặn tự động; bảng theo dõi trên màn Tổng quan Admin |
| Bố cục chat nhảy trên trình duyệt di động | Trải nghiệm kém | Bộ neo chung + phép đo tự động trong Playwright |

---

## 6. Quyết định trước Giai đoạn 0 **[Chốt 2026-12-16]**

| # | Câu hỏi | Quyết định |
|---|---|---|
| Q1 | Menu App (Lớp học, Đăng xuất, Báo lỗi) đặt ở đâu | **Thêm nút ☰ riêng** ở header, cạnh nút keypad; có lời mời chờ thì nút ☰ hiện chấm báo. Nút theo bậc phụ 32px hay chính 44px: chọn khi dựng, giữ đồng cỡ với nút keypad |
| Q2 | Bộ công nghệ | Duyệt mục 2.1, **đổi Preact thành React** |
| Q3 | Ai sở hữu tài khoản dịch vụ | **Tài khoản cá nhân ở dev/staging, chuyển sang pháp nhân trước pilot.** Ngoại lệ: Zalo OA/ZNS bắt buộc doanh nghiệp đã xác thực, nên cần pháp nhân sớm. Ghi danh sách tài khoản để chuyển giao (mục 3.9) |
| Q4 | Quên mật khẩu | **Chỉ Admin đặt lại** mật khẩu tạm; học sinh đổi mật khẩu ở lần đăng nhập kế. Giáo viên không sửa tài khoản. Không cần dịch vụ gửi email ở bản đầu |
| Q5 | Tên miền riêng | **Có, mua trước pilot.** Dev/staging dùng địa chỉ miễn phí của Cloudflare |
| Q6 | Quy mô pilot | **Một trường, vài trăm học sinh.** Đủ để đo tải và chi phí thật; đặt hạn mức AI và Azure theo quy mô này |

---

## 7. Cách làm giữa các phiên

- Mỗi phiên làm trọn một phần của một giai đoạn; mở đầu bằng đọc `BẮT ĐẦU TỪ ĐÂY.md`, tài liệu này và mục Spec liên quan.
- Mỗi tính năng xong: chạy Vitest + Playwright, triển khai staging, gửi đường dẫn để chủ dự án duyệt; quyết định mới ghi vào Spec với nhãn [Chốt ngày].
- Cập nhật bảng tiến độ ở cuối tài liệu này sau mỗi phiên.

## 8. Tiến độ

| GĐ | Trạng thái | Ghi chú |
|---|---|---|
| 0 | **Xong phần cục bộ** (2026-12-16); còn staging thật | Xem ghi chú GĐ0 bên dưới |
| 1 | **Xong** (2026-12-16) | Khung học sinh, dạng Chọn (23 mã), Admin tối thiểu |
| 2 | **Xong** (2026-12-16) | Sắp xếp, Trả lời ngắn, khuôn Từng đơn vị, audio bài nghe |
| 3 | **Xong** (2026-12-16) | Nói theo mẫu (3 mã), Sản phẩm mở (14 mã), ghi âm, chấm phát âm giả lập |
| 4 | **Xong** (2026-12-16) | Admin đầy đủ, Giáo viên, Vào lớp, báo cáo, Zalo giả lập, khen thưởng |
| 5 | **Xong phần mã** (2026-12-16); còn dịch vụ thật | Nối Azure Speech, Claude, Zalo ZNS, ghi âm R2, cron; chờ khóa dịch vụ và dữ liệu thật |
| Audit | **Xong** (2026-12-17) | Chuẩn hóa công cụ, bảo mật API (giới hạn tốc độ, TOTP, mã hóa SĐT), trợ năng WCAG AA, CI; xem `docs/adr/` |
| Kho Task / Task Form | **B1–B6 xong** (2026-12-17); còn B7–B8 *(đã thay: B7, B8, 0.9.x, 0.10.x đều xong tới v0.10.3, xem `docs/Lịch sử phiên bản.md`)* | Mục 9; B3 = v0.8.1–0.8.2, B4 = v0.8.3–0.8.4, B5 = v0.8.5, B6 = v0.8.6–0.8.7. Test mức 3 đạt (299 test, e2e 50/50); chờ người dùng kiểm tay |

Số phiên bản và mức test từng đợt: `docs/Lịch sử phiên bản.md`. Hiện **0.8.7** *(đã thay: bản cuối của v1 là 0.10.3)*. Kho mã: nhánh `khanhtoan`, chỉ cục bộ.

### Việc tiếp theo (cập nhật 2026-12-17, đóng phiên) *(đã thay: B7–B8 đã xong; việc tiếp theo nay ở `Kế hoạch dựng app v2.md`)*

**Làm tiếp theo thứ tự (mục 9.3):**
1. **Kiểm tay B3–B6** (người dùng): `docs/Danh sách kiểm thử tay.md` mục 10 (Task Form, Kho Task, Task ID, ghi đè Task Form); lỗi hoặc ý kiến thì ghi lại để sửa.
2. **B7** — kiểm thử chứng minh đủ 100%: (a) mọi đường dẫn có dữ liệu ở 47 mã có ô trong trình soạn (đã có khai báo `formDefs.ts` và test phủ lược đồ, còn đối chiếu với ô thật); (b) mở mã rồi lưu không sửa thì JSON giống hệt; (c) e2e mở đủ 14 form.
3. **B8** — ghi quyết định vào Spec v2 với nhãn **[Chốt ngày]**: quyết định 1–8 ở 9.5, xóa `noKey`, bỏ Cấu trúc sách (§13.1b), ngưỡng đạt chuyển sang Task Form (§8.4, §13.1), Task ID đổi được cho mọi mã và Kho Task xếp theo Task ID (đã có dòng điều chỉnh ở T7).

**Quyết định đã chốt trong phiên (2026-12-17):** Task ID sửa được mọi mã, tự kiểm tra mã đã có khi nhập, đổi mã chuyển lượt làm/liên kết/audio; Kho Task tự xếp theo Task ID, bỏ đổi chỗ tay (9.9). Trang Task Form: chỉ sửa chữ và tham số, cấu trúc chỉ xem; không có "Bỏ nháp" và lịch sử phiên bản (9.8).

**Cách chạy cục bộ (nguyên tắc cổng):** dev API 8790 (`--ip 127.0.0.1`), học sinh 5190, console 5191 (`--host 0.0.0.0` để vào từ LAN); e2e dùng cổng riêng 8890/5283/5284 (`--bypass-lock`) nên chạy được khi dev đang mở. Dev và e2e dùng chung D1 cục bộ, e2e xóa bản nháp bài (phiên bản >1) và Task Form.

**Tồn đọng kỹ thuật:**
- Tách các tệp >450 dòng (`OpenTask.tsx`, `ChooseTask.tsx`, `ChatScreen.tsx`, `EditorPage.tsx`, …) và 21 cảnh báo lint (chủ yếu `exhaustive-deps`, `max-lines`); hiệu chỉnh ngưỡng coverage (hiện nhánh 75,3%).
- Lối ra từ lần mấy và nhãn trợ năng còn trong mã, chưa đưa lên Task Form.
- Dọn tài khoản `hs01` và các lớp "E2E-…" trong D1 cục bộ.
- Cột trong bảng Kho Task của mỗi Lesson không thẳng hàng với nhau (nhỏ). Báo cáo đã sinh sẵn giữ mã cũ sau khi đổi Task ID. Chưa kiểm tay đổi Task ID trên dữ liệu thật.
- Phần Spec §13.1b, §8.4 chưa sửa theo các quyết định B3–B6 (B8).
- Chưa push GitHub/Cloudflare; chưa có staging.

**Việc chờ bên ngoài:** khóa Azure Speech, Claude, Zalo OA/ZNS; `DATA_KEY` thật; staging và pen-test; pháp lý dữ liệu trẻ em và ghi âm (O9); dữ liệu thật của sách (audio, tranh, đáp án in).

**Việc nội dung (người soạn):** `sourceRef.page` trống 47/47; thiếu gợi ý 3 bậc ở 13 mã + 60144, 60163; 6 mã còn lời sửa AI nháp (60115, 60135, 60154, 60165, 60175, 60184).

### Ghi chú Giai đoạn 0 (2026-12-16)

**Đã làm:**
- Git (nhánh `main`, chưa commit, chưa có kho GitHub); pnpm workspace; `tsconfig.base.json`.
- `packages/codes`: `parseCode`, `formatCode`, mã báo cáo, `resolveShortCode` (3 số cuối) + kiểm thử.
- `packages/content`: lược đồ Zod cho 14 biến thể, tách `public/` và `private/`; `toPublic()` lọc đáp án bằng chính lược đồ công khai; `checkTask()` (lỗi cấu trúc + việc chặn xuất bản theo 13.3).
- `content/gsec6-u1/`: 47 tệp JSON sinh từ phác thảo (`tools/import-sketch-content.ts`), cờ `provisional` theo Spec 16.2; lời sửa của phác thảo gắn trạng thái AI nháp; tiêu chí 60165 và kho chi tiết 60154 đổi từ biểu thức chính quy sang nhóm cụm từ (chip).
- `packages/ui`: token, nút điện thoại 44/32/64 + nghe 32 tròn, nút máy tính 36/28.
- `apps/student` (khung chat: header có nút keypad và nút ☰ 44px, ô Ask your Coach), `apps/console` (khung + trạng thái API).
- `apps/api`: Hono + Drizzle + D1 + R2, `/api/health`, lược đồ 17 bảng theo 14.2, migration `0000`, `wrangler.toml` ba môi trường.
- Luật phụ thuộc (dependency-cruiser, đã thử vi phạm cố ý), `docs/Bản đồ mã nguồn.md` tự sinh, CI (`.github/workflows/ci.yml`), triển khai staging tự động và production thủ công.
- `pnpm run check` đạt: kiểu, 20 kiểm thử, nội dung, luật phụ thuộc, bản đồ mã, build.

**Lệch so với kế hoạch:** dùng **TypeScript 6** (bản 7 chưa có API mà dependency-cruiser cần). Chưa có ESLint (luật phụ thuộc và kiểm tra kiểu đã chạy ở CI). Luật 4 (quyền chỉ trong `policy/`) chưa tự động hóa vì chưa có mã kiểm quyền.

**Quyết định 2026-12-16 (chốt):** giai đoạn xây dựng **chỉ chạy cục bộ, chưa đẩy GitHub/Cloudflare**; GĐ1–GĐ3 làm và kiểm thử trên máy (ghi âm, STT, AI, Zalo dùng bản giả lập). Chưa commit; rủi ro: không sao lưu, không có bản staging cho người khác duyệt. Nên commit cục bộ và copy thư mục định kỳ. Tạo GitHub/Cloudflare khi cần cho người khác duyệt trên điện thoại thật hoặc gần pilot.

**Còn lại để đóng GĐ0 (hoãn tới lúc đó):** tạo kho GitHub riêng tư; tài khoản Cloudflare: tạo D1/R2 staging, điền `database_id`, secret CI, dự án Pages `gsec6-student`, `gsec6-console`; chạy staging lần đầu.

**Phát hiện từ `content:check`** (đưa vào bảng việc của người soạn):
- Thiếu gợi ý 3 bậc: 13 mã đã biết (Spec 13.1b) **và thêm** 60144 (Conversation B, vị trí 1 của A) và 60163 (câu 1, 3, 5).
- Chưa có trang sách (`sourceRef.page`) ở cả 47 mã: cần đối chiếu PDF.
- 6 mã còn lời sửa AI nháp chờ duyệt: 60115, 60135, 60154, 60165, 60175, 60184.

## 9. Chỉnh trang Admin — Kho Task và Task Form (ghi 2026-12-17; B1–B7 đã code và test mức 3 đạt, B8 chưa; tạo Task mới ở 9.11–9.12)

B1–B6 đã làm; quyết định mới đã ghi ở các mục con, riêng Spec v2 chỉ có dòng điều chỉnh T7 và còn lại ghi ở B8.

### 9.1. Yêu cầu của chủ dự án

| Mục menu Admin hiện tại | Yêu cầu |
|---|---|
| Cấu trúc sách | **Bỏ** |
| Soạn bài | Đổi tên thành **Kho Task** (47 mã, mở từng mã để soạn) |
| *(mới)* **Task Form** (lúc đầu gọi "Dạng Task") | Cấu trúc các dạng Task đang dùng (14 form). Sửa ở Task Form thì các Task thuộc form đó trong Kho Task đổi theo |
| Kho nội dung phụ | Tạm để nguyên |
| Quản trị | Tạm để nguyên |

**Tiêu chí nghiệm thu:** Task Form sau khi triển khai có **đủ công cụ, trường nhập liệu** để thể hiện **100% nội dung** của mọi Task trong danh mục: mở bất kỳ mã nào trong 47 mã bằng Task Form của nó thì thấy và sửa được toàn bộ nội dung, không trường nào chỉ nằm trong JSON, không sửa JSON tay.

### 9.2. Danh mục 14 Task Form (bám Spec §6–8, §13.1b)

Phần chung mọi form: mã, tên bài, Lesson, số thứ tự Task, lời dẫn Coach (tiêu đề, nội dung EN chỉ thẻ `<b>`), dòng tiếng Việt, liên kết `saveFor`/`from`, nhãn kỹ năng `tag`, truy nguồn `sourceRef` (trang, số bài, số câu), cờ `provisional` + ghi chú, cờ `optional`, khối Audio (bài có audio). Khuôn, kiểu chấm, bậc thang sửa, card kết thúc **lấy từ form, không nhập theo mã** (§13.2).

| # | Task Form | Mã | Khuôn · chấm |
|---|---|---|---|
| 1 | Chọn · ma trận | 60111, 60113, 60114, 60122, 60123, 60132, 60142, 60151, 60152, 60161, 60162, 60172, 60173, 60181, 60182, 60183 | Cả bài · Khóa |
| 2 | Chọn · ngân hàng | 60112, 60121, 60141, 60143, 60153, 60171 | Cả bài · Khóa |
| 3 | Chọn không khóa (Think & Act) | 60186 | Cả bài · Không chấm |
| 4 | Sắp xếp · theo nhãn | 60144, 60164 | Cả bài · Khóa |
| 5 | Sắp xếp · mảnh từ | 60163 | Từng đơn vị · Khóa |
| 6 | Trả lời ngắn · điền chỗ trống | 60131 | Cả bài · Khóa |
| 7 | Trả lời ngắn · viết câu | 60133, 60134, 60174 | Từng đơn vị · Khóa |
| 8 | Nói theo mẫu | 60124, 60125, 60126 | Từng đơn vị · Thang điểm |
| 9 | Viết theo khung | 60115, 60135, 60184 | Từng đơn vị · Rubric AI |
| 10 | Nói với AI (Study with AI) | 60116, 60136, 60155, 60166, 60176, 60185 | Từng đơn vị · Rubric AI |
| 11 | Biểu mẫu thẻ | 60154, 60175 | Cả bài · Rubric AI |
| 12 | Đoạn văn có checklist | 60165 | Từng đơn vị · Rubric AI |
| 13 | Hỏi–đáp theo thẻ | 60145 | Từng đơn vị · Khóa mềm |
| 14 | Học sinh hỏi AI | 60146 | Từng đơn vị · Khóa mềm |

Trường nội dung từng form: xem Spec §8 (thẻ dạng bài) và §13.1b (bảng Trường theo dạng bài); lược đồ ở `packages/content/src/private/schema.ts`.

### 9.3. Các bước triển khai (đề xuất)

- **B1. Kiểm kê** — **xong 2026-12-17** (kết quả ở 9.4).
- **B2. Chốt** các điểm mở ở 9.5 — **xong 2026-12-17** (quyết định 1–8).
- **B3. Khai báo Task Form thành dữ liệu:** mỗi form là danh sách khối/trường, gồm kiểu ô (chữ, chữ có `<b>`, chip, nhóm cụm từ, số, cờ, chọn một, bảng dòng, gợi ý 3 bậc, lời sửa có trạng thái, audio chia đoạn, bảng ánh xạ), cấp (bài/dòng), công khai/ẩn, bắt buộc, kiểm tra trước xuất bản. *(Sửa 2026-12-17: B3 thực tế làm nền chữ và tham số; khai báo khối/trường chuyển sang B5.1, chỉ dùng để hiển thị và kiểm tra, trình soạn vẫn viết bằng mã theo quyết định 2.)*
- **B4. Bổ sung điều khiển còn thiếu** theo 9.4.
- **B5. Trang Task Form:** 14 form, cấu trúc khối/trường, khuôn, kiểu chấm, các mã đang dùng; phần "sửa ở form áp cho mọi mã" theo chốt 9.5.
- **B6. Kho Task** (đổi từ Soạn bài) mở từng mã bằng Task Form tương ứng; bỏ Cấu trúc sách, chuyển chức năng theo chốt 9.5.
- **B7. Chứng minh đủ 100% bằng kiểm thử tự động (kế hoạch chi tiết ở 9.10):** (a) mọi đường dẫn có dữ liệu ở 47 mã đều có ô trong Task Form; (b) mở mã rồi lưu không sửa thì JSON giống hệt; (c) e2e mở đủ 14 form.
- **B8.** Ghi quyết định vào Spec v2 với nhãn **[Chốt ngày]**. **Đã ghi 2026-12-19:** Spec mục 13.1c (mới), 8.1, 8.4, 13.1, 13.1b, 14.2 và nhật ký 18.3.

### 9.4. Kết quả kiểm kê B1 (2026-12-17)

Cách làm: trích mọi đường dẫn trường từ lược đồ `FullTask`, quét dữ liệu 47 mã, đọc trình soạn (`apps/console/src/features/editor/forms/*.tsx`, `EditorPage.tsx`, `fields.tsx`), đối chiếu Spec §7, §8, §13.1–13.3.

**a) Phần chung — còn thiếu:**
- `sourceRef.task` (số bài trên sách, vd "Task 3"): 40 mã có giá trị, **không có ô**.
- `link.saveFor` / `link.from` (12 mã): chỉ hiển thị sơ đồ cặp, **không sửa được**.
- Lesson, số thứ tự Task, tên Lesson: chỉ sửa ở Cấu trúc sách → **mất chỗ sửa khi bỏ**.
- Khối Audio chỉ bật cho Chọn ma trận và Chọn ngân hàng.

**b) Từng form — trường có dữ liệu nhưng không có ô:**

| # | Task Form | Thiếu ô |
|---|---|---|
| 1 | Chọn · ma trận | `sim.firstTry` (16 mã) |
| 2 | Chọn · ngân hàng | `sim.firstTry` (6) |
| 3 | Chọn không khóa | — đủ |
| 4 | Sắp xếp · theo nhãn | `groups[].sim.firstTry` (2) |
| 5 | Sắp xếp · mảnh từ | `items[].sim.say` |
| 6 | Điền chỗ trống | `sim.firstTry` |
| 7 | Viết câu | `items[].sim.say` (3) |
| 8 | Nói theo mẫu | `units[].sim` (điểm, từ yếu) (3); **không có khối Audio** |
| 9 | Viết theo khung | `frames[].sim.say`, `sim.feedback` (3); `saveFor` |
| 10 | Nói với AI | `sim.talk`, `sim.follow`, `sim.scores`, `sim.feedback` (good, fix, h2, h3) (6); `from` |
| 11 | Biểu mẫu thẻ | `fields[].sim.value`, `sim.feedback` (2); `saveFor`; **thiếu ô Thử câu cho kho chi tiết 60154** |
| 12 | Đoạn văn | `sim.say`; `saveFor` |
| 13 | Hỏi–đáp theo thẻ | `questions[].sim.say` |
| 14 | Học sinh hỏi AI | `fields[].sim.ask` |

Tổng: 13/14 form thiếu ô cho dữ liệu giả lập `sim` (có ở 46/47 mã); 6 form thiếu ô liên kết.

**c) Spec yêu cầu nhưng lược đồ chưa có chỗ chứa:**

| Task Form | Spec | Nội dung thiếu |
|---|---|---|
| Nói theo mẫu | §8.4, §11.4 | `vi` từng đơn vị (gợi ý lần 2); audio mẫu từng đơn vị (hiện máy đọc văn bản) |
| Sắp xếp · mảnh từ | §8.2 | `accept[]` (các cách sắp xếp khác vẫn đúng) |
| Điền chỗ trống | §8.3, §7.2 | Gợi ý 3 bậc riêng từng câu (hiện chỉ có gợi ý chung) |
| Viết theo khung | §13.1b | Quy tắc kiểm tra và từ khóa từng khung |
| Nói với AI | §8.5 | Thời lượng riêng Question 2 (5–15s); hiện chỉ một `time` |
| Chọn · ma trận | §8.1, §13.1b | Trường "hình thức" (hộp/bảng), hiện suy từ dạng bài |

**d) Công cụ Spec ghi nhưng trình soạn chưa có:** ô Thử câu cho kho chi tiết 60154 (§13.1a); chỗ sửa thứ tự mã và tên Lesson khi bỏ Cấu trúc sách (§13.1b WP1).

**e) Nội dung bài còn trống (form có ô, dữ liệu chưa điền):** `sourceRef.page` trống ở 47/47 mã; thiếu gợi ý 3 bậc ở 60111, 60122, 60132, 60142, 60152, 60161, 60162, 60172, 60173, 60174, 60181, 60182, 60183 (cùng 60144, 60163 như ghi chú GĐ0).

**f) Kiểm tra phụ:** không mã nào lệch số câu, câu đầy đủ trỏ sai câu, hay nhãn Sắp xếp lệch thứ tự → form hiện tại không làm hỏng dữ liệu khi đánh lại số. Chưa kiểm "mở rồi lưu so JSON" (thuộc B7).

### 9.5. Quyết định của chủ dự án (2026-12-17)

1. **Bỏ Cấu trúc sách.** Kho Task tổ chức theo danh sách Task, có mục đánh dấu Unit, Lesson. Admin **di chuyển để đổi chỗ** thứ tự mã và **sửa tên Lesson** ngay trong Kho Task (bổ sung 2026-12-17, thay ý "làm sau"). Cờ không bắt buộc vẫn ở trình soạn từng bài.
2. **Task Form giữ thiết lập mặc định của dạng** (đúng như đề xuất): Task không đặt riêng thì theo mặc định của form, đặt riêng thì giữ giá trị riêng. Cấu trúc trường gắn với mã chấm và giao diện nên đổi cấu trúc vẫn phải sửa mã.
3. **Dữ liệu giả lập `sim`:** thêm ô, trong một khối "Dữ liệu giả lập" thu gọn ở cuối mỗi form.
4. **Nguyên tắc: Task Form tùy chỉnh tối đa** để Admin điều chỉnh trên app mọi thông tin học sinh nhận và tương tác, hạn chế code ít nhất. Phương án (tôi tự quyết theo nguyên tắc, chủ dự án đã duyệt):
   - **Ba lớp, lớp dưới ghi đè lớp trên:**

     | Lớp | Nơi chỉnh | Admin chỉnh được |
     |---|---|---|
     | 1. Chung toàn app | Cấu hình | Giới hạn lượt AI, nguồn dịch vụ, mẫu tin Zalo, câu Coach chung (khen, động viên, nhắc mã kế tiếp) |
     | 2. Theo dạng | Task Form | Mọi câu chữ cố định của dạng (lời Coach khi đúng/sai, nhãn trạng thái, nhãn nút, dòng kết thúc, tiêu đề card, câu nhắc mở sách); tham số hành vi trong giới hạn Spec (ngưỡng đạt (quyết định 6), cách nhập được phép và mặc định, lượt hiện nút Tiếng Việt, thời gian chuyển card, hình thức hiển thị bảng/hộp, gợi ý chung mặc định) |
     | 3. Từng bài | Kho Task | Toàn bộ nội dung riêng của bài + ghi đè bất kỳ mục nào của lớp 2 |

     Mỗi ô có nút "Về mặc định", ô đang ghi đè có dấu; xem trước bằng module học sinh.
   - **Hiện trạng:** khoảng 118 câu chữ tiếng Anh học sinh thấy đang viết cứng trong mã (`packages/task-ui`, `apps/student`), ví dụ "Nice try! Let's fix the marked ones.", "Not yet.", "Perfect — first try!", "Keep my sentence", "Open your book and read this part again." → gom thành chữ của Task Form, mặc định đúng câu hiện tại để app không đổi khi chưa chỉnh.
   - **Thêm cả 6 mục ở 9.4c:** (a) Nói theo mẫu: tải giọng mẫu thật + dòng tiếng Việt từng đơn vị (lớp bài); (b) Sắp xếp mảnh từ: nhiều câu đúng bằng chip (bài); (c) Điền chỗ trống: gợi ý 3 bậc riêng từng câu (bài); (d) Viết theo khung: quy tắc kiểm tra + từ khóa bằng chip, có Thử câu (bài); (e) Nói với AI: thời lượng riêng câu 2 (Task Form, bài ghi đè được); (f) Chọn: hình thức hiển thị bảng/hộp thành tùy chọn (Task Form, bài ghi đè được).
   - **Vẫn là mã, không đưa lên Admin:** quy tắc đã chốt (không Show answer; bài mở chỉ nhãn, không điểm; tối đa 3 lần sửa; nút 44/32/64); logic chấm (khóa, khóa mềm, Rubric AI) — Admin chỉ chỉnh tham số và câu chữ; đáp án không gửi về máy học sinh; thêm kiểu tương tác mới (Spec §8: thêm thẻ + module).
5. **Cờ `noKey`:** xóa khỏi Spec cho khớp app (Chọn không khóa đã là form riêng); app không đổi.
6. **Ngưỡng đạt** (sửa 2026-12-17, thay ý "một số chung trong Cấu hình"): **không đặt trong Cấu hình nữa**, đặt trong **Task Form** để linh hoạt theo từng form. Mặc định của Task Form Nói theo mẫu: đọc từ 70, đọc câu 70, đọc chant 65 (theo tên đơn vị Word / Sentence / Line); từng bài ghi đè được theo lớp 3. Bỏ ô ngưỡng `pass` khỏi trang Cấu hình.
7. **Task Form có nháp và Xuất bản** (phương án 1): sửa xong xem trước, bấm Xuất bản Task Form mới áp cho mọi bài thuộc form; có số phiên bản như bài (Spec T7). Chỉ Admin sửa Task Form.
8. **Task ID:** mở đầu mỗi Task, Admin nhập Task ID (mã 5 số, vd 60111); hệ thống tự tách thành **Grade 6 · Unit 01 · Lesson 1 · Task 1** (dùng `parseCode` của `packages/codes`), Admin vẫn sửa được từng ô này.

**Tôi tự quyết khi code (theo nguyên tắc ở quyết định 4):** giọng mẫu Nói theo mẫu tải một tệp rồi chia đoạn theo đơn vị như khối Audio bài Chọn, chưa có tệp thì máy đọc như hiện nay; danh sách chính xác câu chữ cứng lập ở B3, mặc định giữ đúng câu hiện tại.

**Ảnh hưởng tới các bước:** B3 thêm việc gom câu chữ cứng thành chữ của Task Form; B4 thêm các trường ở quyết định 4 (a–f) và ô `sim`; B7 thêm phép thử: đổi câu chữ ở Task Form thì app học sinh hiện câu mới, ghi đè ở bài thì chỉ bài đó đổi; B6 thêm kéo đổi chỗ mã, sửa tên Lesson, ô Task ID tự tách; B8 ghi vào Spec v2: quyết định 1–8, xóa `noKey`, bỏ Cấu trúc sách (§13.1b), ngưỡng đạt chuyển sang Task Form (§8.4, §13.1 mục 5).

### 9.6. Kế hoạch triển khai chi tiết B3 — Khai báo Task Form thành dữ liệu (lập 2026-12-17; **đã code xong và test mức 3 đạt**, v0.8.1–0.8.2)

**Ranh giới:** B3 chỉ dựng **nền**: lược đồ Task Form, nơi lưu có phiên bản, chữ và tham số mặc định, cơ chế ghi đè theo bài, nối app học sinh và việc chấm vào nền này. **Không có màn sửa** Task Form (B5), không thêm trường nội dung mới 4a–f và ô `sim` (B4), không đổi Kho Task, Task ID (B6). Sau B3 app học sinh **trông và chạy y hệt** hiện nay.

#### 9.6.1. Rà soát hiện trạng (căn cứ lập kế hoạch)

- **Chữ học sinh thấy đang viết cứng** (đếm theo chuỗi tiếng Anh trong mã, có lẫn một ít chú thích; danh sách chính xác lập ở bước B3.1):
  - `packages/task-ui` (module dạng bài, chạy trên máy học sinh và ở xem trước console): khoảng 200 chuỗi; nhiều nhất `open/OpenTask.tsx` (~50), `repeat/RepeatTask.tsx` (~21), `choose/ChooseTask.tsx` (~18), `short/BlanksTask.tsx` (~17), `open/FormTask.tsx` (~15), `input/inputs.tsx` (~13), `order/OrderLabelTask.tsx` (~11), `unit/SequenceTask.tsx` (~10), `audio/*` (~24), `finish.tsx`, `retry.tsx`, `labels.ts` (nhãn See details: "1st try ✓", "Ready ✓", "Kept, with a note"…).
  - `packages/grading` (chạy ở máy chủ): khoảng 33 chuỗi gợi ý dự phòng và lời khen, vd `SLOW`, `BOOK`, "Good answer" trong `open.ts`, `form.ts`, `repeat.ts`.
  - `apps/student/src/features/chat/ChatScreen.tsx`: ~22 câu Coach chung (lớp 1, Cấu hình).
  - Màn đăng nhập, đổi mật khẩu, Lớp học, keypad, báo cáo (~58 chuỗi): là **giao diện hệ thống**, không thuộc Task Form — ngoài phạm vi B3.
- **Ngưỡng đạt:** chấm Nói theo mẫu dùng `body.pass` của từng bài (`packages/grading/src/repeat.ts`); dữ liệu 60124 Word 70, 60125 Sentence 70, 60126 Line 65. Ô `pass` (sentence/chant) và **mẫu lời Coach** (`coach.correct`, `coach.tryAgain`) trong Cấu hình **không được app dùng tới** (cấu hình chết).
- **Phiên bản:** bài lưu ở bảng `task_version` (nháp/xuất bản); lượt làm (`attempt`) ghim `task_version`. Chấm ở máy chủ đọc bản đã ghim.
- **Đường dữ liệu tới học sinh:** `POST /api/attempts` trả `StartResponse { attemptId, version, task (bản công khai), source?, live? }`; module nhận `TaskCtx`. Xem trước console dùng cùng module qua API chế độ nháp.

#### 9.6.2. Mục tiêu

1. Mọi **chữ cố định và tham số hành vi** của 14 dạng nằm trong **Task Form** (dữ liệu), không còn viết cứng trong module dạng bài và hàm chấm.
2. **Ba lớp có hiệu lực:** Cấu hình (chung) → Task Form (theo dạng) → bài (ghi đè), máy chủ tính ra **giá trị hiệu lực** và gửi cho app.
3. Task Form có **nháp/xuất bản, số phiên bản**; lượt làm **ghim phiên bản Task Form** như ghim phiên bản bài.
4. **Ngưỡng đạt** lấy từ Task Form (Word 70, Sentence 70, Line 65), bài ghi đè được; bỏ cấu hình chết.
5. **Không đổi gì với học sinh**: mặc định bằng đúng chữ và số hiện tại.

#### 9.6.3. Nội dung (các bước con)

| Bước | Việc | Vùng mã |
|---|---|---|
| B3.1 | **Lập danh mục chữ chính xác**: script quét chuỗi học sinh thấy trong `task-ui`, `grading`, `ChatScreen`; phân loại *chữ dạng* (Task Form) / *chữ Coach chung* (Cấu hình) / *hệ thống* (ngoài phạm vi); gán khóa ổn định (vd `choose.retry.nudge`, `common.status.notYet`); đánh dấu chữ có **biến** (vd "Read word {n} from your book", "{first} of {total} on the first try") | `tools/` (script kiểm kê), tài liệu danh mục |
| B3.2 | **Lược đồ Task Form** (Zod) trong `packages/content`: `TaskFormDef { id (14 dạng), version, texts: Record<khóa, chữ>, params: { pass?, modes?, defaultMode?, viFromTry?, advanceMs?, layout?, … } }`; lược đồ **ghi đè theo bài** `overrides?: { texts?, params? }` trong `FullTask` (tùy chọn, không bắt buộc với 47 tệp cũ). Chữ dùng `RichText` (chỉ `<b>`); kiểm tra biến bắt buộc của từng khóa | `packages/content/src/{public,private}` |
| B3.3 | **Mặc định trong mã** = đúng chữ/số hiện tại (`packages/content/src/forms/defaults.ts`), là nguồn khi chưa có bản xuất bản nào và là giá trị "Về mặc định" | `packages/content` |
| B3.4 | **Lưu trữ**: bảng `task_form_version (form_id, version, content, status, created_by, created_at, published_at)`; cột `attempt.form_version` (null = mặc định trong mã); migration 0006; seed bản 1 = mặc định | `apps/api/src/db/schema`, `migrations/` |
| B3.5 | **Hợp lớp ở máy chủ**: `resolveForm(formVersion, task.overrides, config)` → `{ texts, params }` hiệu lực; cache theo phiên bản (như `taskMetas`); API Admin tối thiểu: đọc, lưu nháp, xuất bản Task Form (để B5 dùng, có kiểm tra quyền trong `policy/`) | `apps/api/src/domain/forms/`, `routes/admin/forms.ts` |
| B3.6 | **Nối app học sinh**: `StartResponse` thêm `ui: { texts, params }`; `TaskCtx` thêm `t(key, vars?)` và `params`; thay chuỗi cứng trong `task-ui` bằng `ctx.t(...)`; ChatScreen lấy câu Coach chung từ Cấu hình (`/api/me` hoặc lúc mở app). `student` vẫn không import `grading` | `packages/task-ui`, `apps/student`, `packages/content/public` |
| B3.7 | **Nối việc chấm**: hàm trong `grading` nhận `texts/params` (tham số tùy chọn, mặc định = hằng số hiện tại); `repeat` đọc ngưỡng từ `params.pass[unitName]` với ghi đè `overrides.params.pass` (thay `body.pass`); bỏ `pass` và `coach.*` chết khỏi Cấu hình (chuyển câu Coach chung sang khóa mới có dùng thật) | `packages/grading`, `apps/api/src/domain/attempts`, `settings/repository.ts`, `ConfigPage.tsx` |
| B3.8 | **Chuyển dữ liệu**: 3 tệp 60124–60126 bỏ `body.pass` (vì bằng mặc định của Task Form; giữ ghi đè nếu khác); `content:check` kiểm `overrides` hợp lệ; xem trước console dùng Task Form **nháp** | `content/gsec6-u1`, `tools/`, `apps/console/.../Preview.tsx` |
| B3.9 | **Kiểm chặn chữ cứng tái xuất hiện**: luật lint/script trong `pnpm check` báo chuỗi tiếng Anh hiển thị mới trong `task-ui`/`grading` không đi qua `t()` | `eslint.config.js` hoặc `tools/` |

Thứ tự: B3.1 → B3.2–B3.3 → B3.4–B3.5 → B3.7 → B3.6 → B3.8 → B3.9. Mỗi bước nhỏ chạy `pnpm check` trước khi sang bước sau.

#### 9.6.4. Xác định hoàn thành

1. Danh mục chữ (B3.1) đủ: mọi chuỗi học sinh thấy trong `task-ui`, `grading`, `ChatScreen` có khóa; script quét báo **0 chuỗi hiển thị chưa có khóa** (trừ danh sách miễn trừ có lý do).
2. 14 Task Form có bản 1 đã xuất bản trong D1 cục bộ, nội dung = mặc định.
3. Mở mọi mã trong 47 mã: chữ trên màn hình và kết quả chấm **giống hệt** trước B3 (so ảnh chụp và so chuỗi).
4. Đổi một chữ hoặc ngưỡng ở Task Form (qua API Admin) rồi xuất bản → lượt làm **mới** thấy giá trị mới; lượt đang làm **không đổi**; ghi đè ở một bài chỉ đổi bài đó.
5. Cấu hình không còn ô chết (`pass`, `coach.*` cũ); câu Coach chung trong Cấu hình thực sự đổi được chữ trong chat.
6. `pnpm check` đạt (format, lint 0 lỗi, typecheck, vitest, content:check, deps:check, codemap, build); `pnpm e2e` đạt đủ.
7. Spec chưa ghi ở B3 (ghi ở B8); Kế hoạch mục 9 cập nhật trạng thái B3.

#### 9.6.5. Kiểm thử

**Tự động (vitest):**
- `packages/content`: lược đồ Task Form và `overrides`; chữ có biến thiếu biến thì báo lỗi; mặc định khớp danh mục khóa (không thiếu, không thừa).
- `apps/api`: `resolveForm` hợp 3 lớp đúng thứ tự; ghim `form_version` vào lượt làm; xuất bản Task Form mới không ảnh hưởng lượt đang mở; quyền (chỉ Admin; giáo viên/học sinh 403); cache đổi khi có bản mới; migration 0006 trên dữ liệu cũ (lượt cũ `form_version` null vẫn chấm đúng).
- `packages/grading`: mọi test hiện có đạt **không sửa kỳ vọng** (chứng minh mặc định giữ nguyên); thêm test truyền `texts/params` khác thì gợi ý và ngưỡng đổi theo; ngưỡng Line 65 / Sentence 70.
- **Thử "chữ giống hệt"**: với 47 mã, dựng module ở chế độ kiểm thử và thu chuỗi hiển thị trước/sau B3 → giống hệt.

**Tự động (Playwright e2e):** chạy lại đủ bộ hiện có (45 test) **không sửa chuỗi kỳ vọng**; thêm 1 spec: Admin đổi một chữ Task Form qua API, xuất bản → học sinh mở mã mới thấy chữ mới, lượt cũ giữ chữ cũ; ghi đè bài.

**Trình duyệt (tay, theo `docs/Danh sách kiểm thử tay.md`):** trên điện thoại thật hoặc chế độ thiết bị:
- Mở 1 mã mỗi dạng (14 mã: 60111, 60112, 60186, 60164, 60163, 60131, 60133, 60124, 60115, 60116, 60154, 60165, 60145, 60146); làm đúng, sai đến lần 3, xem card kết thúc và See details; so với trước B3.
- Kiểm chữ có biến (số câu, số lượt), nút Tiếng Việt lần 2, "Open your book…" lần 3.
- Console: xem trước 3 dạng; trang Cấu hình còn chạy, câu Coach chung đổi được.
- Đổi ngưỡng Task Form Nói theo mẫu thành 80 → 60125 cùng điểm giả lập từng đạt nay "Not yet".

#### 9.6.6. Đánh giá rủi ro (càng cao càng nguy hiểm) và giải pháp

| # | Rủi ro | Mức ban đầu | Giải pháp | Còn lại |
|---|---|---|---|---|
| R1 | **Đổi chữ làm lệch giao diện/hành vi đang chạy**: chuỗi đổi một ký tự (dấu, khoảng trắng, ✓) làm e2e hỏng hoặc học sinh thấy khác | 70% | Mặc định chép nguyên văn từ mã bằng script (không gõ tay); thử "chữ giống hệt" 47 mã; chạy e2e không sửa kỳ vọng; làm từng dạng, mỗi dạng chạy test ngay | 10% |
| R2 | **Sót chữ cứng** (không gom hết, nhất là chữ ghép bằng mã) | 60% | Script quét + luật chặn (B3.9) trong `pnpm check`; danh sách miễn trừ phải ghi lý do; rà tay 14 dạng trên trình duyệt | 15% |
| R3 | **Chữ có biến** bị Admin sửa mất `{n}`/`{total}` → hiện sai hoặc trống | 50% | Mỗi khóa khai báo biến bắt buộc; lược đồ từ chối lưu nếu thiếu biến; `t()` hiện nguyên chữ nếu thiếu giá trị, không lỗi; test | 10% |
| R4 | **Migration làm hỏng dữ liệu/lượt cũ** (bảng mới, cột `attempt.form_version`, bỏ `body.pass`, bỏ ô Cấu hình) | 45% | Cột cho phép null = dùng mặc định trong mã; seed bản 1 = mặc định; bỏ `body.pass` chỉ khi bằng mặc định; chạy migration thử trên bản sao D1 cục bộ trước; runbook khôi phục D1 đã có | 10% |
| R5 | **Chấm lệch khi Task Form đổi giữa chừng** (học sinh đang làm 60125, Admin đổi ngưỡng) | 40% | Ghim `form_version` vào lượt làm lúc bắt đầu; chấm đọc bản đã ghim; test | 5% |
| R6 | **Đổi chữ ký hàm chấm** làm vỡ API, console (ô Thử câu dùng `grading`) và test | 40% | Tham số mới **tùy chọn**, mặc định = hằng số hiện tại; không sửa kỳ vọng test cũ; typecheck toàn repo | 10% |
| R7 | **Phạm vi phình** (lẫn màn sửa B5, trường mới B4) làm B3 dài, khó kiểm | 35% | Ranh giới ở đầu 9.6; API Admin chỉ tối thiểu; mỗi việc ngoài phạm vi ghi vào B4–B6 | 10% |
| R8 | **Ngưỡng đạt đổi nghĩa** (gộp `body.pass` vào Task Form theo tên đơn vị) | 30% | Mặc định theo `unitName` = đúng dữ liệu hiện tại (Word 70, Sentence 70, Line 65); test chấm `repeat` giữ nguyên; bài có `unitName` lạ rơi về 70 và `content:check` cảnh báo | 5% |
| R9 | **Phá luật phụ thuộc / lộ đáp án**: `student` import `grading`, hoặc chữ Task Form chứa nội dung có đáp án | 30% | Kiểu `ui` đặt ở `@gsec/content/public`; `deps:check` chặn; chữ Task Form chỉ là chữ giao diện, nội dung bài vẫn qua `toPublic()`; test bản công khai không có đáp án | 5% |
| R10 | **Xem trước console lệch** với app (dùng bản xuất bản thay vì nháp Task Form) | 30% | API xem trước nhận cờ nháp, dùng Task Form nháp; test | 10% |
| R11 | **Hiệu năng**: mỗi lượt bắt đầu đọc thêm Task Form từ D1 | 25% | Cache theo phiên bản (WeakMap theo D1 như `taskMetas`); một truy vấn | 5% |
| R12 | **XSS/định dạng** khi Admin nhập chữ | 25% | Dùng `RichText` (chỉ `<b>`), hiển thị qua `rich.tsx` đã lọc; giới hạn độ dài | 5% |
| R13 | **Tệp phình quá 450 dòng** (`OpenTask.tsx` đang 493) khó bảo trì | 20% | Thay chuỗi bằng `t()` thường làm ngắn; tách tệp khi chạm ngưỡng | 10% |
| R14 | **Câu Coach chung** (lớp 1) đổi chỗ lấy dữ liệu làm chat lỗi khi mạng chậm | 20% | Mặc định trong mã dùng ngay, dữ liệu Cấu hình đè lên khi tải xong | 5% |

**Mức rủi ro tổng của B3:** trước giải pháp **cao** (R1, R2, R3, R4 ≥ 45%); sau giải pháp **thấp** (không mục nào quá 15%). Rủi ro còn lại lớn nhất: sót chữ (R2, 15%) — xử lý tiếp khi rà tay và ở B5 khi Admin xem đủ danh mục trên màn Task Form.

### 9.7. Kế hoạch triển khai chi tiết B4 — Bổ sung điều khiển còn thiếu (lập 2026-12-17; **đã code xong**, v0.8.3–0.8.4, test mức 2 đạt; e2e đạt trong lần chạy mức 3 của B5–B6)

**Ranh giới:** B4 thêm trường dữ liệu và ô nhập vào trình soạn hiện có (`apps/console/src/features/editor/`, `forms/*.tsx`). **Không** làm trang Task Form (B5), đổi chỗ mã, tên Lesson, Task ID (B6), ghi Spec (B8). Mọi trường mới đều `optional`: để trống thì 47 mã chạy y như cũ.

**Quyết định 2026-12-17 (chủ dự án duyệt theo đề xuất):**
1. `modes` / `defaultMode` thành tham số của Task Form (`FormParams`); ở bài cho phép bỏ trống = theo form; chạy script bỏ giá trị trùng mặc định form khỏi 47 JSON.
2. Audio mẫu từng đơn vị của Nói theo mẫu là tài nguyên **công khai** (nghe mẫu là chủ đích của bài); chữ script vẫn ẩn.
3. Làm **hai đợt**: đợt 1 = B4.1 và B4.2 (chỉ thêm ô), duyệt xong mới làm đợt 2 = B4.3 và B4.4.

#### 9.7.1. B4.1 Phần chung (không đổi hành vi)
- Thêm ô `sourceRef.task` (vd "Task 3"; 40 mã đã có giá trị).
- Làm `link.saveFor` / `link.from` sửa được, bằng ô chọn mã (12 mã, 6 cặp). Thêm kiểm tra hai chiều vào `packages/content/src/private/consistency.ts`: A trỏ B thì B phải trỏ ngược A.
- Mở khối Audio cho Nói theo mẫu (xem 9.7.3a).

#### 9.7.2. B4.2 Khối "Dữ liệu giả lập" (`sim`)
Khối thu gọn ở cuối mỗi form (quyết định 3 ở 9.5). Lược đồ đã có `sim`, chỉ thêm ô. Số phần tử `sim` phải khớp số câu; `sim` không lọt vào bản công khai (`toPublic()` đã lọc).

| Form | Ô thêm |
|---|---|
| Chọn ma trận, Chọn ngân hàng, Điền chỗ trống | `sim.firstTry` |
| Sắp xếp theo nhãn | `groups[].sim.firstTry` |
| Sắp xếp mảnh từ, Viết câu | `items[].sim.say` |
| Nói theo mẫu | `units[].sim` (điểm, từ yếu) |
| Viết theo khung | `frames[].sim.say`, `sim.feedback` |
| Nói với AI | `sim.talk`, `follow`, `scores`, `feedback` (good, fix, h2, h3) |
| Biểu mẫu thẻ | `fields[].sim.value`, `feedback` |
| Đoạn văn | `sim.say` |
| Hỏi–đáp theo thẻ | `questions[].sim.say` |
| Học sinh hỏi AI | `fields[].sim.ask` |

#### 9.7.3. B4.3 Sáu trường mới (4a–f)
Mỗi trường gồm: lược đồ (tách công khai/riêng), nơi dùng (chấm hoặc giao diện), ô nhập, kiểm tra xuất bản.

| | Trường | Nơi dùng | Ghi chú |
|---|---|---|---|
| a | Nói theo mẫu: `units[].vi` và audio mẫu từng đơn vị | Giao diện (gợi ý lần 2, nút nghe) | Dùng lại `AudioFull` và khối chia đoạn của bài Chọn; chưa có tệp thì máy đọc như hiện nay |
| b | Mảnh từ: `items[].accept[]` (cách sắp xếp khác vẫn đúng) | Chấm `grading/order` | Nhập bằng chip; kiểm tra mỗi cách dùng đúng các mảnh của câu |
| c | Điền chỗ trống: gợi ý 3 bậc riêng từng câu | Giao diện, bậc thang | Kiểm tra trước: nếu `items[].h` đã có ở lược đồ công khai thì chỉ thêm ô |
| d | Viết theo khung: `frames[].rules` (từ khóa bằng chip) và ô Thử câu | Chấm `grading/open` | Dùng lại bộ kiểm cụm từ của Đoạn văn (60165); thiếu `rules` thì giữ cách chấm cũ |
| e | Nói với AI: thời lượng riêng câu 2 (5–15s) | Task Form (`FormParams`), bài ghi đè | Thêm tham số và mặc định ở B4; ô sửa trên Task Form để B5 |
| f | Chọn ma trận: hình thức bảng/hộp | Task Form, bài ghi đè | Mặc định = cách suy hiện nay, giao diện không đổi |

#### 9.7.4. B4.4 Hai việc còn lại
- **Ô Thử câu cho kho chi tiết 60154** (`schools`, Spec §13.1a): gõ một câu để xem khớp nhóm cụm từ nào.
- **Tham số "cách nhập được phép"** (`modes`, `defaultMode`) lên `FormParams` (quyết định 1): cho `modes`/`defaultMode` ở bài thành tùy chọn; thêm script bỏ giá trị trùng mặc định form; mặc định form = giá trị đang dùng nhiều nhất của dạng, giữ đúng hành vi hiện tại.

#### 9.7.5. Thứ tự làm và kiểm thử
1. **Đợt 1:** B4.1 rồi B4.2. Test mức 2; người dùng duyệt tay.
2. **Đợt 2:** B4.3 a→f, mỗi mục một lần (lược đồ, chấm hoặc giao diện, ô nhập, test đơn vị; mức 2 mỗi mục), rồi B4.4. Cuối đợt test mức 3.

Phép thử chung mọi bước:
- `pnpm run check` đạt; 47 mã vẫn qua `content:check`.
- Mở rồi lưu không sửa thì JSON giống hệt (chuẩn bị cho B7b).
- Bản công khai không chứa `accept`, `rules`, `sim`.
- Mỗi trường mới có ít nhất một test chấm hoặc giao diện, kể cả trường hợp để trống.

Phiên bản: tăng y theo quy ước (từ 0.8.3), ghi vào `docs/Lịch sử phiên bản.md`.

**Xác định hoàn thành B4:** mọi đường dẫn ở 9.4b, 9.4c, 9.4d có ô nhập; 13/14 form có khối "Dữ liệu giả lập"; liên kết `saveFor`/`from` sửa được và được kiểm hai chiều; app học sinh không đổi khi để trống các trường mới.

### 9.8. Kế hoạch triển khai chi tiết B5 — Trang Task Form (lập 2026-12-17; **đã code và test mức 3 đạt**, v0.8.5)

**Ranh giới:** màn sửa **chữ và tham số** của 14 Task Form, có nháp, xuất bản, xem trước. **Không** sửa cấu trúc trường (quyết định 2: cấu trúc gắn với mã chấm và giao diện); không đụng Kho Task, Task ID (B6); không ghi Spec (B8). Không làm "Bỏ nháp" và tab lịch sử phiên bản (ngoài Spec 13.1b, để sau nếu cần).

**Quyết định 2026-12-17 (chủ dự án duyệt theo đề xuất, sau đối chiếu B3–B4):**
1. Khai báo khối/trường (B5.1) chỉ dùng để **hiển thị** (tab Cấu trúc) và **kiểm tra** (B7a); trình soạn vẫn viết bằng mã.
2. Giữ **số bài ghi đè** trên từng khóa chữ/tham số (để Admin biết vì sao bài đó không đổi theo form); bỏ "Bỏ nháp" và tab lịch sử.
3. Ghi chú 219 khóa chữ do tôi viết; chủ dự án duyệt trên trang Task Form khi kiểm tay.
4. Phiên bản: B5 là **0.8.5–0.8.6** (mốc 0.8 gồm B3–B8).

#### 9.8.1. Rà soát hiện trạng
- API đã có (B3.5): `GET /admin/forms`, `GET /admin/forms/:id` (mặc định, danh mục chữ có biến, tên tham số, bản mới nhất, bản đang xuất bản), `PUT /forms/:id/draft` (kiểm `checkFormContent`), `POST /forms/:id/publish`; chỉ Admin. Lượt làm ghim `form_version`.
- 219 khóa chữ dạng bài (mỗi form 46–87 khóa, theo `FORM_GROUPS`), 8 tham số (`stepMs`, `nudgeMs`, `viFromTry`, `pass`, `modes`, `defaultMode`, `q2Sec`, `display`). Khóa chưa có mô tả "hiện ở đâu, khi nào".
- Cấu trúc khối/trường mới nằm trong mã TSX (`apps/console/src/features/editor/forms/*.tsx`), chưa có khai báo dữ liệu.
- Trình soạn từng bài hiện gợi ý "Theo Task Form" bằng **mặc định trong mã** (`DEFAULT_PARAMS`, `passFor(undefined, …)` ở `forms/common.tsx`, `forms/index.tsx`, `forms/repeat.tsx`) → lệch khi Admin đổi form.
- Xem trước dùng Task Form **nháp mới nhất** (B3 R10).

#### 9.8.2. Mục tiêu
1. Admin xem và sửa được **toàn bộ chữ và tham số** của 14 form trên console, không sửa mã.
2. Sửa xong lưu nháp, xem trước bằng module học sinh, rồi xuất bản áp cho mọi bài thuộc form (bài có ghi đè giữ giá trị riêng).
3. Admin thấy cấu trúc từng form (khuôn, kiểu chấm, bậc thang, khối/trường) và các mã đang dùng form.

#### 9.8.3. Nội dung (các bước con)

| Bước | Việc | Vùng mã |
|---|---|---|
| B5.1 | **Khai báo cấu trúc form**: khuôn, kiểu chấm, bậc thang, card kết thúc; danh sách khối/trường (đường dẫn, nhãn Việt, kiểu ô, cấp bài/dòng, công khai/ẩn, bắt buộc) cho phần chung và 14 form. Test: mọi đường dẫn của lược đồ `FullTask` có khai báo, không thừa | `packages/content/src/public/formDefs.ts` |
| B5.2 | **Ghi chú chữ**: nhãn Việt cho từng nhóm chữ và một câu "hiện ở đâu, khi nào" cho 219 khóa. Test: đủ khóa, không thừa. `pnpm texts:doc` đưa ghi chú vào `docs/Danh mục chữ Task Form.md` | `packages/content/src/public/textNotes.ts`, `tools/` |
| B5.3 | **API mở rộng**: danh sách 14 form kèm số mã, bản đang dùng, có nháp, số bài ghi đè; chi tiết form thêm danh sách mã dùng form và khóa/tham số từng bài ghi đè (đọc bản mới nhất của bài), cấu trúc (B5.1), ghi chú (B5.2). Quyền chỉ Admin qua `policy/` | `apps/api/src/routes/admin/forms.ts`, `domain/forms/` |
| B5.4 | **Menu "Task Form"** (nhóm Nội dung) và trang `#/forms`: bảng 14 form (tên, mã dạng, khuôn · chấm, số mã, bản đang dùng, có nháp, số bài ghi đè) | `apps/console/src/app/Shell.tsx`, `features/forms/FormsPage.tsx` |
| B5.5 | **Trang `#/forms/:id`**, bốn tab: **Chữ** (nhóm gập, tìm kiếm, cột mặc định, chip biến bắt buộc, kiểm tra ngay bằng `checkFormContent` dùng chung, dấu "đã sửa", nút "Về mặc định", cảnh báo "N bài ghi đè khóa này"); **Tham số** (ô theo kiểu và khoảng cho phép: số, chọn, chip cách nhập, bảng ngưỡng đạt theo tên đơn vị, cặp `q2Sec`; "Về mặc định"); **Cấu trúc** (chỉ đọc, từ B5.1); **Mã đang dùng** (mở sang Kho Task, đánh dấu bài có ghi đè) | `features/forms/FormPage.tsx` |
| B5.6 | **Lưu nháp, Xuất bản**: thanh trên có dấu "Chưa lưu", số bản nháp/bản đang dùng; Xuất bản có hộp xác nhận ghi số mã bị áp và "lượt đang làm không đổi" | `features/forms/` |
| B5.7 | **Xem trước**: chọn một mã mẫu của form, chạy bằng module học sinh với Task Form nháp (dùng lại `Preview.tsx`) | `features/editor/Preview.tsx`, `features/forms/` |
| B5.8 | **Trình soạn đọc Task Form hiệu lực**: `GET /admin/tasks/:code` trả thêm chữ và tham số hiệu lực của form (bản mới nhất); gợi ý "Theo Task Form" và mặc định ngưỡng đạt lấy từ đó thay `DEFAULT_PARAMS`; Preview hiện dòng "Đang dùng Task Form nháp vN" khi form có nháp | `routes/admin/tasks.ts`, `features/editor/` |

Thứ tự: B5.1 → B5.2 → B5.3 → B5.4–B5.7 → B5.8. Mỗi bước chạy test mức 2 khi được lệnh.

#### 9.8.4. Xác định hoàn thành
1. Trang Task Form mở được đủ 14 form; mọi khóa chữ có ghi chú; mọi tham số của form có ô.
2. Sửa một chữ hoặc ngưỡng ở Task Form, lưu nháp, xem trước thấy giá trị mới; xuất bản → lượt làm **mới** ở app học sinh thấy giá trị mới, lượt đang làm giữ cũ, bài có ghi đè giữ giá trị riêng.
3. Chữ thiếu biến, thẻ lạ, tham số ngoài khoảng bị chặn ngay trên màn và ở API.
4. Trình soạn từng bài hiện mặc định theo Task Form hiệu lực, không theo mã.
5. `pnpm check` đạt; `pnpm e2e` đạt đủ, thêm e2e sửa chữ Task Form qua giao diện.

#### 9.8.5. Kiểm thử
- **vitest:** khai báo cấu trúc phủ đủ đường dẫn của `FullTask` và của dữ liệu 47 mã; ghi chú đủ 219 khóa; API form: quyền (giáo viên/học sinh 403), số bài ghi đè đúng, danh sách mã đúng; trình soạn nhận tham số hiệu lực.
- **e2e:** Admin mở Task Form Chọn ma trận, sửa một chữ, xem trước, xuất bản → học sinh mở mã thấy chữ mới; axe đạt trên trang Task Form.
- **Tay** (`docs/Danh sách kiểm thử tay.md`): mở 14 form; duyệt ghi chú chữ; đổi ngưỡng Nói theo mẫu, đổi cách nhập mặc định Viết theo khung, đổi `q2Sec`, `display` rồi xem trước và thử ở app học sinh.

#### 9.8.6. Đánh giá rủi ro và giải pháp

| # | Rủi ro | Mức ban đầu | Giải pháp | Còn lại |
|---|---|---|---|---|
| R1 | **Xuất bản Task Form áp rộng** (một lần đổi chục mã) | 50% | Hộp xác nhận nêu số mã; lượt đang làm ghim bản cũ; xem trước bắt buộc trước khi xuất bản | 10% |
| R2 | **Ghi chú khóa chữ sai** → Admin sửa nhầm chữ | 40% | Test đủ khóa; xem trước bằng module thật; chủ dự án duyệt ghi chú | 15% |
| R3 | **Khai báo cấu trúc lệch lược đồ** | 40% | Test phủ đường dẫn lược đồ và dữ liệu 47 mã trong `pnpm check` | 5% |
| R4 | **Bài ghi đè che chữ form**, Admin tưởng đã sửa | 35% | Số bài ghi đè trên từng khóa; tab Mã đang dùng đánh dấu bài ghi đè | 10% |
| R5 | **Trình soạn hiện mặc định cũ** sau khi đổi form | 35% | B5.8; test | 5% |
| R6 | **Trang quá dài** (87 khóa) khó dùng | 30% | Nhóm gập, tìm kiếm, lọc "chỉ khóa đã sửa" | 10% |
| R7 | **Xem trước lệch app** (nháp form chưa xuất bản) | 25% | Dòng "Đang dùng Task Form nháp vN"; xem trước ở trang form ghi rõ đang dùng nháp | 10% |
| R8 | **Phạm vi phình** (sửa cấu trúc trường, lịch sử, bỏ nháp) | 30% | Ranh giới đầu 9.8 | 10% |

**Mức rủi ro tổng B5:** trước giải pháp **trung bình** (R1 50%); sau giải pháp **thấp** (không mục nào quá 15%).

### 9.9. Kế hoạch triển khai chi tiết B6 — Kho Task (lập 2026-12-17; **đã code và test mức 3 đạt**, v0.8.6)

**Ranh giới:** đổi "Soạn bài" thành **Kho Task**, bỏ **Cấu trúc sách** và chuyển chức năng của nó vào Kho Task, ô **Task ID**, **ghi đè Task Form theo bài**. **Không** thêm Task mới (ngoài 47 mã), không nhập hàng loạt, không ghi Spec (B8).

**Quyết định 2026-12-17 (chủ dự án duyệt theo đề xuất, sau đối chiếu B3–B4 và Spec T7):**
1. **Task ID: mọi thứ đều sửa được [Chốt 2026-12-17, thay quyết định "khóa mã đã xuất bản" ở lần duyệt trước]:** không khóa theo trạng thái; mã đã xuất bản hoặc đã có lượt làm vẫn đổi được. Khi nhập Task ID, hệ thống **tự kiểm tra ngay** mã hợp lệ (Task 1–9, Grade 6 · Unit 01 *(đã thay ở 9.12.3b: Khối 6–9, Unit 1–99)*) và đã có trong Kho Task chưa; trùng thì báo và không cho đổi. Hộp xác nhận nêu rõ ảnh hưởng (mã đang xuất bản, số lượt làm chuyển sang mã mới, liên kết ở bài khác). Việc đổi chuyển mọi chỗ trỏ tới mã cũ (bài, mọi phiên bản, liên kết ở bài khác, lượt làm, audio, nội dung lưu cho mã nhận, nhật ký AI, nguồn audio trong Cấu hình). Điều này **điều chỉnh Spec T7** ("không đổi mã"): B8 ghi lại.
2. **Kho Task tự xếp theo Task ID:** thứ tự mã trong Lesson, keypad và "mã kế tiếp" của học sinh đều theo Task ID; **bỏ đổi chỗ bằng ↑ ↓ và kéo thả**. Muốn đổi chỗ hoặc chuyển Lesson thì đổi Task ID; `position` chỉ còn là số thứ hạng tự đánh lại theo Task ID.
3. **Không tạo Task mới** ở B6.
4. **Mục Unit** chỉ hiện "Grade 6 · Unit 01" để đánh dấu, không có ô sửa tên Unit (chưa có chỗ lưu). *(đã thay ở 9.12: có bảng `unit`, tên Unit và ghi chú cho AI sửa được)*
5. Phiên bản tiếp sau B5 (0.8.7 trở đi).

#### 9.9.1. Rà soát hiện trạng
- Menu Admin: Tổng quan · Cấu trúc sách · Soạn bài · Kho nội dung phụ · Quản trị.
- `BookPage.tsx` (Cấu trúc sách): tên Lesson, thứ tự mã ↑↓, cờ không bắt buộc; lưu một lần qua `PUT /admin/book` (kiểm thứ tự là hoán vị đúng mã của Lesson). Bảng `lesson_title`; cột `task.position`, `task.optional`.
- `TasksPage.tsx` (Soạn bài): bảng phẳng 47 mã, lọc Lesson/trạng thái/tìm; trình soạn ở `#/tasks/:code`, ô vị trí ghi "(đổi ở Cấu trúc sách)". Cờ không bắt buộc đã có ở trình soạn.
- Mã 5 số là khóa chính của `task`; gắn với `task_version`, lượt làm, bản ghi âm, audio R2, liên kết `saveFor`/`from` trong JSON mã khác, báo cáo.
- Ghi đè Task Form ở bài mới có `pass`, `display`, `q2Sec`, `modes`/`defaultMode`; chưa ghi đè được chữ (`overrides.texts`) và `stepMs`, `nudgeMs`, `viFromTry`.
- e2e nhắc tên menu cũ: `e2e/console/a11y-security.spec.ts`, `admin.spec.ts`, `editor-book-teacher.spec.ts`.

#### 9.9.2. Mục tiêu
1. Menu Nội dung còn: **Kho Task**, **Task Form**, Kho nội dung phụ.
2. Kho Task tổ chức theo Unit → Lesson; sửa tên Lesson và đổi chỗ mã ngay tại đây; học sinh thấy thứ tự mới.
3. Mỗi bài ghi đè được **bất kỳ** chữ và tham số nào của Task Form (lớp 3, quyết định 4).
4. Task ID hiện và tự tách ở đầu trình soạn; sửa được với mã chưa dùng, không làm mồ côi dữ liệu.

#### 9.9.3. Nội dung (các bước con)

| Bước | Việc | Vùng mã |
|---|---|---|
| B6.1 | **Menu**: bỏ "Cấu trúc sách"; "Soạn bài" → "Kho Task"; giữ đường dẫn `#/tasks` và `#/tasks/:code`; `#/book` chuyển về `#/tasks` | `apps/console/src/app/Shell.tsx` |
| B6.2 | **Danh sách theo Unit → Lesson**: tiêu đề "Grade 6 · Unit 01"; mỗi Lesson có tên **sửa tại chỗ** và số mã; mã **tự xếp theo Task ID** (không đổi chỗ tay, sửa 2026-12-17), dòng mã hiện phần Task; thanh Lưu khi sửa tên Lesson; giữ lọc, trạng thái, việc chặn, Gỡ xuất bản. Lưu tên Lesson và cờ qua `PUT /admin/book` (không còn tham số thứ tự) | `features/admin/TasksPage.tsx` |
| B6.3 | **Ghi đè Task Form theo bài**: khối "Ghi đè Task Form" ở trình soạn gộp mọi ghi đè (chữ và tham số; thay `ParamOverrides` của B4): tìm khóa, giá trị form hiệu lực (B5.8), ô ghi đè, dấu "đang ghi đè", "Về theo Task Form"; kiểm biến bằng `checkFormContent`. Giữ phép thử "mở rồi lưu JSON giống hệt" | `features/editor/forms/index.tsx`, file mới trong `forms/` |
| B6.4 | **Dọn**: xóa `BookPage.tsx`; ô vị trí ở trình soạn trỏ sang Kho Task; đổi chữ "Soạn bài" ở mọi chỗ; cập nhật 3 file e2e, `docs/Danh sách kiểm thử tay.md`, README | `apps/console`, `e2e/console/`, `docs/` |
| B6.5 | **Task ID**: ô Task ID ở đầu trình soạn, tự tách thành Grade · Unit · Lesson · Task bằng `parseCode`, sửa được từng ô (ghép lại bằng `formatCode`). **Không khóa** (sửa 2026-12-17): tự kiểm tra ngay khi nhập mã đã có trong Kho Task chưa, hộp xác nhận nêu ảnh hưởng. Đổi mã là **một lô** ở máy chủ: `task`, `task_version` (cả trường mã trong JSON), liên kết `saveFor`/`from` ở mã khác, lượt làm, audio, nội dung lưu, nhật ký AI, nguồn audio trong Cấu hình, vị trí tự đánh lại theo Task ID; kiểm mã mới hợp lệ, Task 1–9, chưa tồn tại; ghi nhật ký `audit` | `routes/admin/tasks.ts`, `domain/tasks/`, `features/editor/EditorPage.tsx` |

Thứ tự: B6.1 → B6.2 → B6.3 → B6.4 → B6.5 (rủi ro cao nhất, làm sau cùng).

#### 9.9.4. Xác định hoàn thành
1. Menu không còn Cấu trúc sách; có Kho Task và Task Form; `#/book` cũ không lỗi.
2. Đổi thứ tự và tên Lesson ở Kho Task → keypad và "mã kế tiếp" của học sinh theo thứ tự mới; mã giữ nguyên. *(đã thay 2026-12-17: không đổi thứ tự tay, mã tự xếp theo Task ID)*
3. Ghi đè một chữ ở bài → chỉ bài đó đổi; "Về theo Task Form" bỏ ghi đè; mở rồi lưu không sửa thì JSON giống hệt.
4. Task ID: mã đã xuất bản/có lượt làm không sửa được; đổi mã chưa dùng thì mọi dữ liệu đi theo, không còn tham chiếu mã cũ. *(đã thay 2026-12-17: đổi được mọi mã, xem 9.9 quyết định 1 và Spec T7; v2 dùng id nội bộ, ADR 0005)*
5. `pnpm check` đạt; `pnpm e2e` đạt đủ (đã cập nhật tên menu).

#### 9.9.5. Kiểm thử
- **vitest:** lưu thứ tự (hoán vị sai bị từ chối); ghi đè chữ thiếu biến bị chặn; đổi Task ID: bị chặn khi đã xuất bản, khi có lượt làm, khi mã mới đã tồn tại, Task 0, sai lớp/Unit; đổi thành công thì `task_version`, audio, liên kết ở mã khác đều theo mã mới; quyền chỉ Admin.
- **e2e:** Kho Task theo Lesson, đổi chỗ hai mã và sửa tên Lesson → học sinh thấy thứ tự mới; ghi đè một chữ ở bài → học sinh thấy chữ riêng ở bài đó, bài khác giữ chữ form; axe trên Kho Task.
- **Tay:** kéo thả và ↑↓ bằng chuột và bàn phím; mở trình soạn mã đã xuất bản thấy Task ID khóa; đổi Task ID một mã chưa dùng (trên bản sao D1 cục bộ).

#### 9.9.6. Đánh giá rủi ro và giải pháp

| # | Rủi ro | Mức ban đầu | Giải pháp | Còn lại |
|---|---|---|---|---|
| R1 | **Đổi Task ID làm mồ côi dữ liệu** (lượt làm, audio, liên kết, báo cáo) | 70% | Không khóa nhưng đổi trong một lô chuyển mọi chỗ trỏ tới mã cũ; kiểm mã mới ngay khi nhập; hộp xác nhận nêu ảnh hưởng; test từng bảng | 15% |
| R2 | **Nhầm `taskNo` với `position`** | 45% | Hai số tách bạch, hiện cả hai; đổi chỗ không đổi mã; test | 5% |
| R3 | **Đổi chỗ sai** khi đang lọc, hoặc kéo thả khó dùng bàn phím | 30% | Tắt đổi chỗ khi lọc; giữ ↑↓; axe | 10% |
| R4 | **Mất chức năng khi bỏ Cấu trúc sách** (tên Lesson, cờ không bắt buộc) | 25% | Tên Lesson vào Kho Task; cờ đã ở trình soạn; test | 5% |
| R5 | **Gộp ghi đè làm đổi JSON** khi mở rồi lưu | 30% | Gỡ hẳn khóa rỗng (`setKey`); test "mở rồi lưu giống hệt" cho 47 mã | 5% |
| R6 | **e2e và đường dẫn cũ hỏng** do đổi tên | 25% | Giữ `#/tasks`; `#/book` chuyển hướng; cập nhật e2e trong B6.4 | 5% |
| R7 | **Phạm vi phình** (tạo Task mới, sửa tên Unit) | 30% | Ranh giới đầu 9.9 | 10% |

**Mức rủi ro tổng B6:** trước giải pháp **cao** (R1 70%); sau giải pháp **thấp** (không mục nào quá 10%).

### 9.10. Kế hoạch triển khai chi tiết B7 — Chứng minh đủ 100% bằng kiểm thử (lập 2026-12-17; **đã code và test mức 3 đạt, v0.8.8; B7.6 không phát sinh ô thiếu; ngoại lệ thêm: correction.status (hiện bằng nhãn)**)

**Ranh giới:** B7 chỉ **kiểm thử và chứng minh**. Chỉ sửa mã khi test phát hiện ô còn thiếu (B7.6). Không thêm tính năng ngoài Spec, không ghi Spec (B8). "Task Form đủ công cụ" được hiểu là **trình soạn theo form** (Kho Task) có ô cho mọi trường của form, không phải trang Task Form (trang đó chỉ sửa chữ và tham số theo quyết định 2).

**Quyết định 2026-12-17 (chủ dự án duyệt theo đề xuất):**
1. Test e2e phủ trường **gộp vào `pnpm e2e`** (mức 3); dự phòng tách lệnh riêng nếu quá chậm.
2. **Có báo cáo ma trận phủ** (form × đường dẫn × có ô / sửa được) sinh tự động vào `docs/` (B7.7).
3. **Ô còn thiếu do test phát hiện thì thêm ô** (như B4); chỉ cho ngoại lệ theo danh sách ở 9.10.3.

#### 9.10.1. Rà soát hiện trạng
- B5 đã có test phủ **lược đồ với khai báo cấu trúc** (`formDefs.ts`): chứng minh khai báo đủ, chưa chứng minh trình soạn có ô thật.
- Dự án chưa có jsdom hay testing-library: kiểm tra ô thật trên trang phải bằng Playwright.
- Quét dữ liệu 47 mã: **357 cặp** (form × đường dẫn) đã khai báo, **64 cặp không mã nào có dữ liệu** (các trường tùy chọn: `accept`, `rules`, `units[].vi`, `audio` của Nói theo mẫu, `modes`/`defaultMode`, `aiInstructions`, `items[].h` của Điền chỗ trống, `link`, `provisional.notes`, `overrides`). Chỉ dựa vào 47 mã không chứng minh được 100% cho 64 cặp này, cần dữ liệu mẫu đầy đủ cho mỗi form.

#### 9.10.2. Các bước con

| Bước | Việc | Vùng mã |
|---|---|---|
| B7.1 | **14 tệp mẫu đầy đủ** (mỗi form một tệp, điền mọi trường tùy chọn). Vitest kiểm: qua `FullTask`, `checkTask` không có lỗi cấu trúc, phủ 100% đường dẫn lá của lược đồ | `e2e/fixtures/full/*.json`, test ở `packages/content` |
| B7.2 | **Vitest dữ liệu:** (a) `FullTask.parse(tệp)` bằng đúng tệp cho 47 mã (lược đồ không âm thầm bỏ hay thêm trường); (b) qua API lưu nháp đúng nội dung rồi đọc lại, JSON giống hệt, cho 47 mã và 14 tệp mẫu; (c) quét mã: mọi khóa chữ của `TEXTS` và mọi tham số của `FormParams` đều có nơi dùng (không ô chết), ngoại lệ khóa ghép động ghi lý do | `apps/api/test`, `tools/` |
| B7.3 | **e2e "đọc" 47 mã:** mở từng mã ở trình soạn, thu giá trị mọi ô (nhập, vùng chữ, chip, chọn, tích), đối chiếu mọi trường lá của JSON, thiếu thì báo đường dẫn. Cùng lượt mở: đổi nhẹ rồi trả lại để Lưu nháp bật, bắt yêu cầu lưu ở trình duyệt (**không ghi D1**), so với JSON gốc: giống hệt | `e2e/console/coverage.spec.ts` |
| B7.4 | **e2e "sửa" 14 tệp mẫu:** nạp tệp mẫu vào trình soạn bằng cách thay phản hồi API, gõ **dấu riêng** vào mọi ô một lượt, Lưu (bắt yêu cầu, không ghi D1), đối chiếu từng dấu với đường dẫn đã đổi: mọi trường đã khai báo ở `formDefs.ts` sửa được, mỗi ô đổi đúng đường dẫn của nó. Dự phòng: chia đợt theo khối hoặc sửa từng ô | `e2e/console/coverage.spec.ts` |
| B7.5 | **e2e Task Form:** mở đủ 14 trang (số ô chữ khớp danh mục, tab Tham số đủ, tab Cấu trúc khớp khai báo, tab Mã đang dùng cộng lại 47, Xem trước chạy). Phép thử đã hẹn ở 9.5: đổi chữ ở Task Form → học sinh thấy chữ mới (thêm Chọn ma trận, Sắp xếp theo nhãn, Nói theo mẫu, Viết theo khung, Biểu mẫu thẻ); đổi ngưỡng Nói theo mẫu thành 80 → 60125 điểm giả lập cũ nay "Not yet"; ghi đè ở một bài thì chỉ bài đó đổi | `e2e/console`, `e2e/student` |
| B7.6 | **Xử lý khoảng trống test phát hiện:** thêm ô theo cách B4; ngoại lệ chỉ theo 9.10.3 | trình soạn |
| B7.7 | **Báo cáo:** ma trận phủ sinh tự động từ kết quả B7.4 ghi vào `docs/`; cập nhật tiến độ, lịch sử phiên bản | `docs/` |

Thứ tự: B7.1 → B7.2 → B7.3 → B7.4 → B7.5 → B7.6 (sửa đến khi xanh) → B7.7.

#### 9.10.3. Ngoại lệ dự kiến (chủ dự án duyệt trước khi áp)
- **Trường hệ thống:** `schemaVersion`, `variant`.
- **Trường tự điền, không nhập tay:** `lesson`, `taskNo` (từ Task ID), `body.*[].n` (tự đánh số theo thứ tự dòng), `groups[].fixedLabel` (tự điền khi gửi App).
- **`audio.file`:** tệp thật do tải lên, không gõ; kiểm bằng một test tải lên riêng.

Mỗi ngoại lệ mới phát sinh phải ghi lý do và được duyệt.

#### 9.10.4. Xác định hoàn thành
1. Cả 47 mã: không trường nào có dữ liệu mà không hiện trong trình soạn.
2. Cả 14 tệp mẫu: mọi trường đã khai báo (trừ ngoại lệ) sửa được, mỗi ô đổi đúng đường dẫn của nó.
3. Mở rồi lưu không sửa: JSON giống hệt 47/47 ở cả hai tầng (máy chủ và trình duyệt).
4. Không khóa chữ hoặc tham số nào là ô chết.
5. Đủ 14 trang Task Form mở được; các phép thử "đổi form thì học sinh thấy, ghi đè bài thì chỉ bài đó đổi" đạt.
6. `pnpm check` và e2e đạt; ma trận phủ đã ghi vào `docs/`.

#### 9.10.5. Kiểm thử và phiên bản
- B7.2 là vitest (chạy trong `pnpm check`); B7.3–B7.5 là e2e, dự kiến thêm khoảng 5–6 phút.
- Phiên bản: 0.8.8 cho đợt kiểm thử; 0.8.9 nếu B7.6 phải sửa ô thiếu. Ghi `docs/Lịch sử phiên bản.md`.

#### 9.10.6. Đánh giá rủi ro và giải pháp

| # | Rủi ro | Mức ban đầu | Giải pháp | Còn lại |
|---|---|---|---|---|
| R1 | **Test qua nhưng chưa chứng minh thật** (đối chiếu chữ quá lỏng) | 50% | Bước "sửa" B7.4 chứng minh chiều ngược lại; số và cờ kiểm riêng theo kiểu ô | 10% |
| R2 | **Đổi mọi ô một lượt làm trình soạn rối** (dòng tự đánh số lại, ô phụ thuộc nhau) | 40% | Chia đợt theo khối; dự phòng sửa từng ô | 10% |
| R3 | **Tệp mẫu lệch lược đồ về sau** | 35% | Test B7.1 kiểm tự động, sửa lược đồ mà quên tệp mẫu thì `pnpm check` đỏ | 5% |
| R4 | **Phát hiện nhiều ô thiếu làm B7 phình** | 35% | Quy tắc ngoại lệ 9.10.3; chia B7.6 thành đợt nhỏ | 15% |
| R5 | **e2e chậm hoặc chập chờn** (47 lần mở trang) | 30% | Chạy tuần tự, mở mã bằng đường dẫn thẳng, không ghi D1; dự phòng tách lệnh riêng | 10% |
| R6 | **Ghi nhầm vào D1 dùng chung** | 25% | Mọi lệnh lưu ở B7.3 và B7.4 bị bắt, không gửi đi; phép thử đổi chữ Task Form luôn trả lại mặc định ở cuối | 5% |
| R7 | **Danh sách ngoại lệ thành nơi che lỗi** | 25% | Mỗi ngoại lệ có lý do và được duyệt | 5% |

**Mức rủi ro tổng B7:** trước giải pháp **trung bình**, sau giải pháp **thấp** (không mục nào quá 15%).

### 9.11. Kế hoạch triển khai chi tiết "+ Task" — Tạo Task mới từ Task Form (lập 2026-12-17; **đã code 2026-12-17, v0.9.0**; Spec D10, 3.1, 13.1, 13.3 đã ghi)

**Vì sao có mục này:** B3–B7 chỉ làm việc sửa 47 mã có sẵn (9.9 ghi "không tạo Task mới"), trong khi chủ dự án cần tự tạo bao nhiêu Task tùy ý, mỗi Task dựa trên một Task Form. Đây là phần còn thiếu của vòng đời Task: **tạo → soạn → lưu → xuất bản → học sinh dùng → ẩn hoặc xóa**.

**Quyết định 2026-12-17 (chủ dự án duyệt theo đề xuất):**
1. **Task của App không gắn sách in.** Trường đối chiếu sách (`sourceRef`: trang, số câu) trở thành **tùy chọn**: Task tạo mới không có, nên không bị chặn vì thiếu trang hay số câu lệch; 47 mã ban đầu giữ nguyên hai điều kiện (13.3).
2. Giới hạn **9 Task mỗi Lesson, 9 Lesson mỗi Unit** là đủ; chưa đổi định dạng mã (3.1).
3. **Chia hai đợt.** Đợt 1 (C1–C6): tạo, ẩn và xóa Task trong lớp 6 Unit 1. Đợt 2: lớp 7–9, Unit và Lesson mới, lớp học gắn Unit, báo cáo theo Unit; **chưa lập kế hoạch**, bàn riêng và chờ Academic Team (công thức mastery còn mở, O3).
4. **Xóa Task:** chưa có lượt làm thì xóa hẳn; đã có lượt làm thì lưu trữ (13.3).

#### 9.11.1. Rà soát hiện trạng (đọc mã ngày 2026-12-17)
- Bảng `task` đã có `grade`, `unit`, `lesson`, `task_no`, `position`; `lesson_title` khóa theo (grade, unit, lesson). **Chưa có** cột lưu trữ.
- `packages/codes` là nơi duy nhất biết định dạng mã và đã nhận lớp 6–9.
- Cứng ở lớp 6 Unit 1: `GRADE = 6`, `UNIT = 1` ở `domain/book/repository.ts`; `unitReportCode(6, 1)` và `lessonReportCode(6, 1, …)` ở `routes/classes.ts`. Đợt 1 giữ nguyên phạm vi này nên không phải sửa.
- Cứng 8 Lesson: `ReportPage.tsx` của giáo viên liệt kê Lesson 0–8 (dòng 163); tiêu đề mặc định `DEFAULT_LESSON_TITLES` chỉ có 1–8. Lesson 9 mới cần hai chỗ này theo dữ liệu thật.
- `FullTask.sourceRef` đang **bắt buộc**, và `checkTask` (`consistency.ts`) chặn xuất bản khi thiếu `sourceRef.page` hoặc số câu khác `sourceRef.itemCount`; hai điều này không hợp với Task mới.
- `FullTask` đã có đủ trường nhưng **chưa có hàm dựng khung rỗng** cho từng dạng. Bộ 14 tệp mẫu của B7 là nguồn để rút khung.
- Tính nhất quán 47 mã: test B7 yêu cầu đọc rồi ghi ra giống hệt, nên `sourceRef` chỉ chuyển sang **tùy chọn** (không thêm trường mới, không đặt mặc định); 47 mã vẫn có đủ `sourceRef`.
- Task mới là dữ liệu ở D1, không thêm vào `content/gsec6-u1/*.json` (tệp đó chỉ là nguồn nạp 47 mã).

#### 9.11.2. Các bước con (đợt 1)

| Bước | Việc | Vùng mã |
|---|---|---|
| C1 | **Bỏ ràng buộc sách cho Task mới:** `sourceRef` thành tùy chọn trong `FullTask`; `checkTask` chỉ đối chiếu trang và số câu khi có `sourceRef`; số câu tính từ nội dung; trình soạn chỉ hiện khối "Đối chiếu sách in" khi bài có `sourceRef`; mọi chỗ đọc `sourceRef` (báo cáo, Kho Task, xem trước) chịu được khi thiếu | `packages/content/src/private/{schema,consistency}.ts`, `apps/console/src/features/editor`, nơi đọc `sourceRef` |
| C2 | **Khung rỗng 14 dạng:** `blankTask(variant, code, title)` dựng bài mới hợp lệ về cấu trúc (lưu nháp được), chỗ chưa nhập để trống; `checkTask` báo rõ còn thiếu gì. Dùng mặc định của Task Form | `packages/content/src/private/blank.ts` (mới) |
| C3 | **API tạo Task:** `POST /api/admin/tasks` nhận `code`, `variant`, `title`. Kiểm: đúng định dạng và là mã bài (Task 1–9), lớp 6 Unit 1 Lesson 1–9, chưa có (409 nếu trùng), dạng hợp lệ. Tạo hàng `task` (vị trí tự xếp theo Task ID, `optional` mặc định không), bản nháp v1 từ khung rỗng, ghi nhật ký. Lesson chưa có thì tiêu đề lấy mặc định `Lesson N` (đổi được ở Kho Task) | `apps/api/src/routes/admin/tasks.ts`, `domain/tasks` |
| C4 | **Nút "+ Task" ở Kho Task:** hộp thoại ba bước ngay trên một trang: chọn **Task Form** (14 thẻ, tên và mô tả ngắn, nhóm theo họ dạng); nhập **Task ID** (dùng `TaskIdField`: kiểm tra trùng và định dạng ngay khi nhập, gợi ý số Task kế tiếp của Lesson, báo khi Lesson đã đủ 9); nhập **tên bài**. Bấm Tạo thì mở thẳng trình soạn bài mới. Nút theo chuẩn Admin 36/28, nút chính tím #8B0450 | `apps/console/src/features/admin/TasksPage.tsx`, `NewTaskDialog.tsx` (mới) |
| C5 | **Ẩn và xóa:** thêm cột `task.archived_at` (migration). `DELETE /api/admin/tasks/:code`: chưa có lượt làm thì xóa hẳn (task, phiên bản, audio, ràng buộc liên quan) và mã dùng lại được; đã có lượt làm thì lưu trữ (gỡ xuất bản, ẩn khỏi danh sách học sinh và khỏi Kho Task mặc định). Chặn khi bài khác còn liên kết (`saveFor`/`from`). Nút "Xóa" hoặc "Lưu trữ" (hộp xác nhận ghi rõ hệ quả), bộ lọc "Hiện bài lưu trữ" và nút Khôi phục. Học sinh nhập mã đã lưu trữ thì nhận thông báo bài không còn | `apps/api/src/db`, `domain/tasks`, `TasksPage.tsx`, `apps/student` |
| C6 | **Lesson 9 và bàn phím học sinh:** `ReportPage` và danh sách Lesson lấy theo dữ liệu thật thay vì 0–8; tiêu đề mặc định cho Lesson 9; kiểm tra chip Lesson và "mã kế tiếp" của học sinh dùng đúng danh sách bài đã xuất bản | `ReportPage.tsx`, `domain/book/repository.ts`, `apps/student/src/features/keypad` |
| C7 | **Kiểm thử mức 3.** Vitest: khung rỗng 14 dạng hợp lệ; API tạo (đủ 14 dạng, trùng 409, ngoài giới hạn 400); bài không có `sourceRef` qua `checkTask` không bị chặn vì trang hay số câu, bài có `sourceRef` (47 mã) vẫn bị chặn khi lệch; xóa hẳn và lưu trữ; chặn xóa bài đang được liên kết; 47 mã vẫn đọc ghi giống hệt. e2e: tạo Task qua nút "+ Task" ở nhiều dạng, soạn đủ, lưu, xuất bản, học sinh nhập mã và làm được; Lesson 9; xóa và lưu trữ. Dữ liệu thử dọn ở cuối mỗi test | `apps/api/test`, `e2e/console`, `e2e/student` |
| C8 | **Ghi tài liệu:** `Lịch sử phiên bản`, `Bản đồ mã nguồn`, cập nhật `BẮT ĐẦU TỪ ĐÂY.md` khi đóng phiên | `docs/` |

Thứ tự: C1 → C2 → C3 → C5 (cùng nền dữ liệu) → C4 → C6 → C7 → C8. Phiên bản đề xuất **0.9.0** (tạo Task mới là khả năng mới, nâng mốc x); chủ dự án có thể giữ 0.8.9.

#### 9.11.3. Ranh giới đợt 1
- Chỉ lớp 6 Unit 1, Lesson 1–9, Task 1–9. Không tạo Unit, không tạo lớp 7–9, không đổi lớp học và báo cáo theo Unit.
- Không nhập hàng loạt, không nhân bản Task từ Task khác (có thể thêm sau nếu bạn cần).
- Không đổi định dạng mã, không đổi Task Form, không đổi Spec ngoài các dòng đã ghi.

#### 9.11.3a. Ghi chú khi code (2026-12-17)
- Khung rỗng ghi dấu **"…"** ở mọi ô chữ bắt buộc chưa nhập; `checkTask` đếm dấu này và chặn xuất bản ("Còn N chỗ chưa nhập").
- "Nói với AI" thiếu `link.from` chuyển từ **lỗi cấu trúc** sang **việc chặn xuất bản**, để bài mới lưu nháp được trước khi chọn mã nguồn.
- Đợt 1 và đợt 2 code cùng lúc nên API tạo Task kiểm "Unit đã có" (bảng `unit` của đợt 2) thay cho giới hạn cứng lớp 6 Unit 1.
- Xóa hẳn cũng xóa tệp audio R2 của mã (khóa lấy từ `audio_asset` và `audio.file` các phiên bản).
- Thứ tự thực tế: C1 → C2 → D1 → C3 → C5 → D2 → D3 → D6 → D8 → D7 → C4 + D4 → D5 → C6 → C7 + D9 → C8.

#### 9.11.4. Đánh giá rủi ro và giải pháp

| # | Rủi ro | Mức ban đầu | Giải pháp | Còn lại |
|---|---|---|---|---|
| R1 | **Khung rỗng không qua lược đồ** (nhiều dạng có danh sách tối thiểu một phần tử) | 45% | Khung có sẵn một dòng trống mỗi danh sách bắt buộc; test dựng khung cho cả 14 dạng | 10% |
| R2 | **`sourceRef` tùy chọn làm vỡ nơi đang giả định nó luôn có** (báo cáo, Kho Task, kiểm tra) | 40% | Quét mọi chỗ đọc `sourceRef` (Grep), typecheck bắt chỗ sót; test B7 (47 mã đọc ghi giống hệt) giữ làm lưới an toàn | 5% |
| R3 | **Xóa nhầm làm mất kết quả học sinh** | 30% | Có lượt làm thì chỉ lưu trữ, không xóa; hộp xác nhận nêu hệ quả; nhật ký thao tác | 5% |
| R4 | **Học sinh thấy bài chưa xong** | 25% | Task mới chỉ ở trạng thái nháp, học sinh chỉ thấy bản đã xuất bản; chặn xuất bản khi `checkTask` báo thiếu | 5% |
| R5 | **Lesson 9 làm vỡ chỗ cứng 8 Lesson** (báo cáo, tiêu đề, chip) | 35% | Quét các chỗ liệt kê Lesson cứng (mục 9.11.1), test e2e Lesson 9 | 10% |
| R6 | **Nhiều test giả định đúng 47 mã** (đếm hàng, số mã) | 30% | Test tạo Task dọn dữ liệu ở cuối và chạy sau; đếm theo mã gốc thay vì tổng | 10% |
| R7 | **Phạm vi phình sang lớp 7–9 và Unit** | 30% | Ranh giới 9.11.3; đợt 2 lập kế hoạch riêng | 10% |
| R8 | **Xóa hẳn để lại dữ liệu mồ côi** (audio R2, phiên bản) | 25% | Xóa theo thứ tự và trong một giao dịch; test kiểm không còn hàng liên quan | 5% |

**Mức rủi ro tổng:** trước giải pháp **trung bình**, sau giải pháp **thấp** (không mục nào quá 10%).

### 9.12. Kế hoạch triển khai chi tiết đợt 2 — Nhiều khối GSEC và nhiều Unit (lập 2026-12-17; **đã code 2026-12-17, v0.10.0**; Spec 3.2a, D4, 10.4a, 14.2 đã ghi; làm sau đợt 1 ở 9.11)

**Ranh giới:** đợt 2 chỉ làm **dữ liệu, giao diện quản trị và App học sinh theo nhiều khối và nhiều Unit**. Không đổi công thức mastery (chờ Academic Team, O3), không đổi định dạng mã (3.1), không có khái niệm sách trong App, không làm phân quyền theo trường. Yêu cầu: đợt 1 (9.11) đã xong, vì đợt 2 dùng lại nút "+ Task", API tạo và xóa Task.

**Quyết định 2026-12-17 (chủ dự án duyệt theo đề xuất):**
1. **Khối của học sinh** = khối của lớp học đã chấp nhận gần nhất; chưa vào lớp thì theo mã mở gần nhất, mặc định 6. Mã nào cũng mở được (D6); khối chỉ quyết định chip Lesson, mã kế tiếp, nhận 3 số cuối.
2. **Bỏ nút "Về sách"** chọn GSEC6/7/8 (D4): khối lấy theo lớp học.
3. **Unit có tên và ghi chú cho AI** do Admin nhập. Unit hoặc Lesson rỗng thì xóa được; đã có Task thì chỉ sửa tên.
4. **Lớp học có khối** 6–9; lớp cũ mặc định 6.

#### 9.12.1. Rà soát hiện trạng (đọc mã ngày 2026-12-17)
- **Lời nhắc AI viết cứng "lớp 6, Unit 1 My new school":** `domain/ai/coach.ts` (dòng 15 và 17), `domain/ai/corrections.ts` (97), `domain/ai/rubric.ts` (22). Task ở khối hoặc Unit khác sẽ bị AI hiểu sai bối cảnh.
- **Chưa có thực thể Unit.** Chỉ có `lesson_title` khóa theo (khối, Unit, Lesson); tên Unit chỉ nằm trong lời nhắc AI.
- **Bảng `class` chưa có khối** (`db/schema/accounts.ts`). `routes/classes.ts` cứng `unitReportCode(6, 1)` ở các dòng 66, 140, 231, 277 và `lessonReportCode(6, 1, …)` ở 183, 276; tiêu đề "Unit 1" ở dòng 201.
- **Chỗ cứng khối 6 Unit 1 khác:** `domain/book/repository.ts` (`GRADE`, `UNIT`, đọc và ghi tiêu đề Lesson), `domain/tasks/rename.ts` (trả `other_unit` khi đổi mã sang Unit khác), `domain/reports/build.ts` (dòng 203, "Unit 1"), `apps/console/.../OverviewPage.tsx` (dòng 38), `apps/student/.../ReportCard.tsx` (dòng 21).
- **Chỗ cứng 8 Lesson:** `apps/console/.../teacher/ReportPage.tsx` (dòng 163, Lesson 0–8); `DEFAULT_LESSON_TITLES` chỉ có Lesson 1–8 theo Unit 1.
- **App học sinh giả định một Unit:** `ChatScreen.tsx` lấy "mã kế tiếp" là mã liền sau trong cả danh sách (dòng 262–280), nên sẽ nhảy sang Unit khác; phân giải 3 số cuối cứng `{ grade: 6, unit: 1 }` (dòng 402); `Keypad.tsx` dự phòng `"60111"` (dòng 61).
- **Đã đúng sẵn:** `packages/codes` tách khối, Unit, Lesson, Task từ mã và hỗ trợ khối 6–9; `buildReport` nhận mã báo cáo bất kỳ; điều kiện hoàn thành Lesson tính theo Lesson của mã vừa xong.
- **Migration:** 0006 là Task Form; đợt 1 dùng 0007 (cột lưu trữ Task); đợt 2 dùng 0008.

#### 9.12.2. Mục tiêu
1. Tạo được Unit và Lesson mới ở mọi khối 6–9, rồi tạo Task trong đó (dùng nút "+ Task" của đợt 1).
2. Mọi chỗ cứng khối 6 Unit 1 ở API, console và App học sinh đọc từ dữ liệu.
3. Lớp học có khối; báo cáo lớp chọn được Unit.
4. AI hiểu đúng khối, Unit và nội dung đang học; Unit 1 khối 6 **không đổi** gì.

#### 9.12.3. Các bước con

| Bước | Việc | Vùng mã |
|---|---|---|
| D1 | **Mô hình dữ liệu:** bảng `unit (grade, unit, title, ai_notes, archived_at)` khóa (grade, unit); cột `class.grade` (mặc định 6, không rỗng). Migration 0008; dữ liệu gốc: Unit 1 khối 6 tên "My new school", `ai_notes` = đúng đoạn nội dung từ vựng và ngữ pháp đang nằm trong lời nhắc AI hiện tại; mỗi (khối, Unit) có Task nhưng chưa có hàng thì tự tạo hàng với tên "Unit N" | `apps/api/src/db/schema`, `migrations/` |
| D2 | **API Unit và Lesson:** đọc cây Khối → Unit → Lesson; tạo, sửa tên, sửa ghi chú AI, xóa Unit và Lesson; chỉ xóa khi không còn Task (kể cả Task đã lưu trữ); mã báo cáo không bao giờ là Task. Quyền chỉ Admin trong `policy/` | `apps/api/src/domain/book`, `routes/admin` |
| D3 | **Gỡ chỗ cứng khối 6 Unit 1 ở API:** `getBook(khối, Unit)`; `saveBook` theo (khối, Unit); `renameTask` cho đổi mã sang Unit khác trong cùng khối hoặc sang khối khác, chuyển hết dữ liệu liên quan như khi đổi trong Unit; tiêu đề báo cáo lấy từ bảng `unit`; tiêu đề Lesson mặc định "Lesson N" cho Unit mới | `domain/book/repository.ts`, `domain/tasks/rename.ts`, `domain/reports/build.ts` |
| D4 | **Kho Task đa Unit:** bộ chọn Khối rồi Unit trên đầu trang; nhóm Lesson như hiện nay trong Unit đang chọn; nút "+ Unit" (số 1–99, tên, ghi chú cho AI) và "+ Lesson" (1–9, tiêu đề); sửa tên Unit và Lesson tại chỗ; nút xóa chỉ bật khi rỗng, kèm lý do khi tắt; hộp "+ Task" của đợt 1 nhận sẵn khối và Unit đang chọn, cho đổi; "Đổi Task ID" cho chọn Unit khác | `apps/console/src/features/admin/TasksPage.tsx`, `UnitDialog.tsx` (mới) |
| D5 | **Lớp học có khối:** giáo viên chọn khối 6–9 khi tạo lớp, sửa được khi lớp chưa có kết quả; API giữ khối ở `class`; Admin xem được khối ở danh sách lớp | `routes/classes.ts`, `routes/admin`, `apps/console/src/features/{teacher,admin}` |
| D6 | **Báo cáo lớp theo Unit:** bộ chọn Unit (mặc định Unit mới nhất của khối có Task đã xuất bản); bỏ năm chỗ `unitReportCode(6, 1)` và hai chỗ `lessonReportCode(6, 1, …)`; `ReportPage` liệt kê Lesson theo dữ liệu thật; tiêu đề "Unit N · tên" từ bảng `unit`; Unit chưa có mastery thì ẩn phần mastery | `routes/classes.ts`, `ReportPage.tsx`, `domain/reports` |
| D7 | **App học sinh theo khối và Unit:** `/api/me` hoặc `/api/tasks` trả khối hiện tại của học sinh (quy tắc ở quyết định 1); chip Lesson theo Unit của mã đang chọn; "mã kế tiếp" chỉ trong cùng khối và Unit, hết Unit thì thông báo hoàn thành Unit; nhận 3 số cuối theo khối và Unit hiện tại (nhiều khớp thì hiện lựa chọn ghi rõ Unit); bỏ dự phòng `"60111"`; bỏ nút "Về sách" nếu còn; `ReportCard` hiện "Unit N report" theo mã | `apps/student/src/features/{chat,keypad,report}`, `apps/api/src/routes/{tasks,progress}.ts`, `packages/codes` |
| D8 | **AI theo khối và Unit:** hàm dựng lời nhắc nhận khối, tên Unit và ghi chú cho AI, dùng chung cho Coach, bộ sinh lời sửa và bộ chấm rubric; trình độ và lứa tuổi theo khối (khối 6 giữ "age 11-12, A1-A2"); Unit chưa có ghi chú thì ghi rõ "chỉ dựa trên tên Unit"; Unit 1 khối 6 cho ra lời nhắc **giống hệt từng ký tự** bản cũ | `domain/ai/{coach,corrections,rubric}.ts`, `domain/ai/context.ts` (mới) |
| D9 | **Kiểm thử, dữ liệu thử, tài liệu:** hạt giống phát triển có Unit 2 khối 6 và Unit 1 khối 7 với vài Task tạo bằng "+ Task"; vitest và e2e đa Unit; cập nhật `Lịch sử phiên bản`, `Bản đồ mã nguồn`, `BẮT ĐẦU TỪ ĐÂY.md` khi đóng phiên | `tools/`, `apps/api/test`, `e2e/`, `docs/` |

Thứ tự: D1 → D2 → D3 → D8 (có test so chuỗi ngay) → D4 → D5 → D6 → D7 → D9. Mỗi bước chạy `pnpm check` trước khi sang bước sau.

#### 9.12.3a. Ghi chú khi code (2026-12-17)
- Bảng `unit` **không có** cột `archived_at`: Unit chỉ xóa khi rỗng, chưa cần lưu trữ.
- Giáo viên đổi khối của lớp **lúc nào cũng được** (có hộp xác nhận), vì kết quả gắn theo mã chứ không theo lớp; không khóa khi lớp đã có kết quả.
- Lời nhắc AI của Unit khác Unit 1 khối 6 không nhắc "textbook" hay "in their book" (App không gắn sách); lứa tuổi và trình độ theo khối: 6 (11-12, A1-A2), 7 (12-13, A1-A2), 8 (13-14, A2), 9 (14-15, A2-B1).
- `GET /api/tasks` trả thêm `grade` và `unit` (Unit hiện tại của học sinh); App dùng Unit của mã mở gần nhất, chưa mở mã nào thì dùng Unit này.
- Câu Coach "You finished Unit 1!" đổi thành "You finished Unit {unit}!".
- Dữ liệu thử nhiều Unit là lệnh riêng `pnpm demo:seed` (Unit 2 khối 6, Unit 1 khối 7, 4 Task đã xuất bản), **không** nạp trong e2e.
- e2e dùng vùng riêng **Khối 9 · Unit 99** (mã `999LT`) *(đã thay: Spec 13.1c ghi Khối 9 · Unit 98 và 99; v2 theo Spec)*; global-setup dọn vùng này trước mỗi lần chạy, không đụng Task Admin tự tạo ở Unit khác trong D1 dev dùng chung.
- Trang "Chi tiết học sinh" của giáo viên dùng Unit mặc định (khối hiện tại của học sinh, Unit mới nhất); chưa có bộ chọn Unit ở trang này.

#### 9.12.3b. Điều chỉnh 2026-12-18: Unit và Lesson chỉ là thông tin của Task (đã code, v0.10.1)
Chủ dự án chỉnh: tạo Task không được liên quan tới tạo Unit; Khối và Unit chỉ là thông tin đi kèm Task. Thay đổi so với D2, D4 và mục 3 ở trên:
- **Bỏ** "+ Unit", "+ Lesson", "Xóa Unit", "Xóa Lesson" và các đường API tương ứng (tạo/xóa Unit, thêm/xóa Lesson). Unit và Lesson **tự có** khi có Task và **tự mất** khi hết Task (danh sách lấy từ bảng Task).
- **Form "+ Task"** có ô Khối (6–9), Unit (1–99), Lesson (1–9), Task (1–9) và ô Task ID đồng bộ hai chiều; điền sẵn theo chỗ đang xem ở Kho Task, sửa tự do. Tạo Task ở Unit chưa từng có thì dòng `unit` tự sinh (tên và ghi chú để trống). Không còn lỗi `unknown_unit` (cả khi đổi Task ID).
- Bộ chọn Khối và Unit ở Kho Task **chỉ để lọc xem**; vẫn sửa được "Tên Unit" và "Ghi chú cho AI" của Unit đang xem (tùy chọn, tên để trống được). Chưa đặt tên thì hiện "Unit N".
- Phần giáo viên, học sinh và AI không đổi (AI dùng tên rỗng thì chỉ ghi "Unit N").

#### 9.12.3c. Trang tạo Task riêng (2026-12-19, đã code, v0.10.2)
Chủ dự án đề nghị: "+ Task" không còn là hộp nhỏ mà mở trang riêng, hai phần cạnh nhau. Thay hộp ở 9.11 C4.
- **Màn thao tác (trái):** (1) Khối, Unit, Lesson, Task, Task ID, tên bài; (2) chọn Task Form (14 thẻ theo họ dạng); (3) tag và lời dẫn của Coach; (4) biểu mẫu nội dung của đúng dạng đã chọn (dùng lại `VariantForm` của trình soạn). Đổi dạng khi đã nhập dở thì hỏi xác nhận vì nội dung dạng cũ bị bỏ.
- **Xem trước (phải):** dùng lại `Preview` (module học sinh, chấm bằng API xem trước, không ghi D1), thêm chế độ tự cập nhật (chờ 400 ms sau lần sửa cuối rồi chạy lại từ đầu); chạy thử được ngay. Dưới là danh sách kiểm tra trước khi xuất bản.
- **Lưu:** "Lưu nháp" (tạo Task kèm nội dung đã soạn: `POST /api/admin/tasks` nhận thêm `content`, máy chủ kiểm tra lược đồ, mã, dạng và lỗi cấu trúc) hoặc "Lưu và xuất bản" (bật khi không còn việc chặn). Xong thì mở trình soạn của bài. Thoát giữa chừng không tạo gì.
- **Để lại cho trình soạn:** audio và script, lời sửa AI, liên kết giữa hai mã (cần mã đã có trong Kho Task). Trang chỉ ghi chú điều này.
- Đường dẫn `#/tasks/new/{khối}/{Unit}` (điền sẵn Khối và Unit đang xem ở Kho Task).

#### 9.12.4. Xác định hoàn thành
1. Tạo được Unit 2 khối 6 và Unit 1 khối 7 (kèm Lesson, Task); học sinh của lớp khối 7 thấy chip Lesson và mã kế tiếp đúng Unit đó.
2. Không còn chuỗi "Unit 1" hay lời gọi `(6, 1)` ngoài dữ liệu gốc và test (Grep sạch).
3. Lời nhắc AI của Unit 1 khối 6 giống hệt bản trước đợt 2; lời nhắc Unit khác chứa đúng khối, tên Unit và ghi chú.
4. Giáo viên tạo lớp khối 7, báo cáo lớp có bộ chọn Unit, hiển thị đúng tên.
5. Đổi Task ID sang Unit khác giữ nguyên lượt làm, kết quả, mã liên kết.
6. Xóa Unit hoặc Lesson chỉ thực hiện được khi rỗng.
7. Dữ liệu cũ (47 mã, lớp, học sinh, lượt làm) không đổi sau migration 0008. `pnpm check` và `pnpm e2e` đạt.

#### 9.12.5. Kiểm thử
**Vitest:**
- `apps/api`: migration 0008 trên dữ liệu cũ (lớp cũ khối 6, Unit 1 có hàng); API Unit và Lesson (tạo, sửa, xóa rỗng, chặn xóa khi còn Task, quyền); `getBook` theo (khối, Unit); `renameTask` sang Unit khác giữ dữ liệu; báo cáo lớp theo Unit; khối của học sinh theo quy tắc (có lớp, nhiều lớp, chưa có lớp).
- `domain/ai`: so chuỗi lời nhắc Unit 1 khối 6 với bản cũ (lưu bản cũ làm mẫu trong test); lời nhắc Unit khác.
- `packages/codes`: không đổi; thêm test mã khối 7–9 nếu còn thiếu.
**e2e:** Admin tạo Unit và Lesson mới, tạo Task, xuất bản; học sinh khối 7 mở mã, làm xong, thấy "mã kế tiếp" đúng Unit và báo cáo "Unit 1 report"; giáo viên tạo lớp khối 7, đổi bộ chọn Unit; xóa Unit rỗng. Dữ liệu thử dọn ở cuối mỗi test.
**Kiểm tay:** học sinh có hai lớp ở hai khối (khối theo lớp chấp nhận gần nhất); Coach trả lời đúng nội dung Unit mới; chữ trên console không còn "Unit 1" ở chỗ không phải Unit 1.

#### 9.12.6. Đánh giá rủi ro và giải pháp

| # | Rủi ro | Mức ban đầu | Giải pháp | Còn lại |
|---|---|---|---|---|
| R1 | **Lời nhắc AI đổi làm Unit 1 chấm khác đi** | 50% | Giữ bản cũ làm mẫu trong test, so từng ký tự; làm D8 sớm | 5% |
| R2 | **Sót một chỗ cứng khối 6 Unit 1** nên Unit mới hiện sai hoặc lỗi | 45% | Danh sách chỗ cứng ở 9.12.1; Grep `(6, 1)`, `GRADE`, `UNIT`, `Unit 1` làm tiêu chí hoàn thành; e2e với Unit mới | 10% |
| R3 | **"Khối hiện tại" của học sinh mơ hồ** (nhiều lớp, chưa có lớp) | 40% | Quy tắc cố định ghi trong Spec 3.2a; test đủ ba trường hợp; mã nào cũng mở được nên không chặn học sinh | 10% |
| R4 | **Đổi mã giữa Unit hoặc khối làm mất kết quả cũ** | 35% | Tái dùng cơ chế chuyển dữ liệu đã có và test (B6); thêm test chéo Unit | 5% |
| R5 | **Migration làm hỏng lớp học và lượt làm cũ** | 30% | Cột mới có mặc định, bảng mới không động tới bảng cũ; test migration trên dữ liệu cũ | 5% |
| R6 | **Test giả định đúng một Unit hoặc 47 mã** | 30% | Test tạo dữ liệu mới dọn cuối bài và đếm theo mã gốc; chạy e2e đầy đủ mỗi bước | 10% |
| R7 | **Phạm vi phình** (quản lý nhiều trường, mastery, đổi định dạng mã) | 30% | Ranh giới đầu 9.12; hạng mục ngoài ranh giới ghi vào tồn đọng | 10% |
| R8 | **Kho Task chậm hoặc rối khi có nhiều Unit** | 20% | Chỉ tải một Unit mỗi lần; bộ chọn nhớ lựa chọn gần nhất | 5% |

**Mức rủi ro tổng:** trước giải pháp **trung bình đến cao**, sau giải pháp **thấp** (không mục nào quá 10%).

**Phiên bản:** đợt 1 là 0.9.0; đợt 2 là 0.10.0 (hai mốc x mới, ghi `docs/Lịch sử phiên bản.md`).
