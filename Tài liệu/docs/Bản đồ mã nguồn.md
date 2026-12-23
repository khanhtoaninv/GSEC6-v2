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
| `apps/api/src/db/schema/ops.ts` | Bảng vận hành: thông báo Zalo, nhật ký AI, nhật ký thao tác, báo lỗi của học sinh. |
| `apps/api/src/domain/accounts.ts` | Nghiệp vụ tài khoản: tìm theo tên hoặc email, tạo, đặt lại mật khẩu, khóa (Spec 2.2, 13.1). |
| `apps/api/src/domain/adminTasks.ts` | Kho Task của Admin: danh sách theo Task ID, xuất bản, xuất bản cả cặp, gỡ xuất bản, "Đã rà lại" (Spec 13.1a, 13.1c, 13.3). |
| `apps/api/src/domain/audioAssets.ts` | Audio bài nghe trên R2 (Spec 11.2, F5 của GĐ4). Dòng `audio_asset` gắn phiên bản bài; nhiều phiên bản dùng chung một tệp, |
| `apps/api/src/domain/audit.ts` | Ghi nhật ký thao tác (audit_log). |
| `apps/api/src/domain/classes.ts` | Nghiệp vụ lớp học phía giáo viên (Spec 10.4a): lớp, mã lớp, học sinh trong lớp, lời mời. |
| `apps/api/src/domain/db.ts` | Kiểu kết nối D1 dùng chung cho tầng domain. |
| `apps/api/src/domain/drafts.ts` | Soạn bài: mở, tạo, lưu nháp (Spec 13.1b, 13.1c; F4, F5 của GĐ4). Bản đã xuất bản không bao giờ bị sửa: lưu là ghi vào |
| `apps/api/src/domain/extras.ts` | Kho nội dung phụ (Spec 13.1 mục 4): gom từ phiên bản mới nhất của mọi bài chưa ẩn, chỉ để xem. |
| `apps/api/src/domain/forms.ts` | Trang Task Form của Admin (Spec 13.1c, lớp 2): chữ và tham số theo dạng, nháp, xuất bản. Bản đã xuất bản không bao giờ bị sửa, |
| `apps/api/src/domain/jobs.ts` | Việc nền chạy theo giờ (Kế hoạch v2 12.4.3; ADR 0006): xóa ghi âm, gửi tin phụ huynh. `apps/jobs` gọi vào đây. |
| `apps/api/src/domain/joinClass.ts` | Nghiệp vụ vào lớp phía học sinh (Spec 10.4a): lời mời, mã lớp, chấp nhận, từ chối. Chỉ học sinh tự chấp nhận mới vào lớp. |
| `apps/api/src/domain/learning.ts` | Nghiệp vụ học: danh sách mã, mở mã, lượt làm (ghim phiên bản), mã kế tiếp (Spec 3.1, 4.3, 10.1, 14.3). |
| `apps/api/src/domain/lessons.ts` | "Hoàn thành Lesson" (Spec 10.2): tới card kết thúc ít nhất một lần ở mọi mã bắt buộc của Lesson. |
| `apps/api/src/domain/links.ts` | Nội dung lưu trong `task_version.content` (ADR 0005): là tệp nội dung bỏ `code`, |
| `apps/api/src/domain/monitor.ts` | Màn Giám sát (Spec 13.1 mục 7; T5): chỉ đọc. Không trả đầu ra thô của AI, số điện thoại hay nội dung tin đã gửi. |
| `apps/api/src/domain/notifications.ts` | Tin Zalo cho phụ huynh (Spec 10.5; Q7 của GĐ4): xếp hàng khi học sinh xong Lesson, việc chạy theo giờ gửi và thử lại. |
| `apps/api/src/domain/play.ts` | Các bước làm bài, tách khỏi nơi lưu: lượt làm của học sinh ghi vào D1, xem trước của Admin trả trạng thái về console |
| `apps/api/src/domain/preview.ts` | Xem trước của Admin (luật 5; Spec 13.1b): chấm bằng đúng bộ chấm của học sinh nhưng không ghi lượt làm nào. Trạng thái nằm |
| `apps/api/src/domain/problems.ts` | "Báo lỗi" của học sinh (Q6 của GĐ4): 500 ký tự, 5 lần mỗi ngày; Admin đọc và đánh dấu đã xử lý ở Giám sát. |
| `apps/api/src/domain/recordings.ts` | Bản ghi âm của học sinh (Spec 11.1, 15; T5; Q4 của GĐ4): chỉ lưu khi phụ huynh đồng ý, bản cuối của mỗi câu, tối đa 1 năm. |
| `apps/api/src/domain/reports.ts` | Báo cáo Lesson và Unit (Spec 10.3): tính lúc xem từ các lượt đã làm, không lưu (ADR 0005). |
| `apps/api/src/domain/results.ts` | Kết quả của một lớp cho giáo viên (Spec 10.4; Q2, Q3 của GĐ4): chỉ học sinh đang ở lớp, chỉ bài thuộc khối của lớp. |
| `apps/api/src/domain/rewards.ts` | Khen thưởng mức nhẹ (Spec 12): mốc số mã đã làm xong và chuỗi ngày học. Không điểm, không so sánh với bạn. |
| `apps/api/src/domain/saved.ts` | Dữ liệu liên kết giữa hai mã (Spec 3.3): bài học sinh lưu ở mã nguồn làm card nguồn cho Study with AI. |
| `apps/api/src/domain/seed.ts` | Dựng dòng D1 từ tệp nội dung cho lệnh nạp (pnpm seed). |
| `apps/api/src/domain/services.ts` | Gọi dịch vụ ngoài theo cấu hình (Kế hoạch v2 12.3 bước 3.3): nguồn và hạn mức trong `settings`, trừ hạn mức |
| `apps/api/src/domain/sessions.ts` | Nghiệp vụ phiên: tạo, tra theo băm token, làm mới, xóa (Kế hoạch v2 mục 8.1). |
| `apps/api/src/domain/settings.ts` | Cấu hình trong bảng `settings` (lớp 1 của Spec 13.1c): nguồn dịch vụ, hạn mức, câu Coach chung, chữ trong tin Zalo. |
| `apps/api/src/domain/taskArchive.ts` | Ẩn, khôi phục, xóa hẳn Task và tên Unit, Lesson (Spec 3.2a, 13.1c, 13.3). |
| `apps/api/src/domain/taskLoad.ts` | Đọc bài cho Admin: mọi Task kèm phiên bản mới nhất, kiểm theo Spec 13.3 và quy tắc cặp liên kết (13.1a). |
| `apps/api/src/domain/tasks.ts` | Nghiệp vụ Task: đổi Task ID, đọc bài thành tệp nội dung. |
| `apps/api/src/env.ts` | Kiểu binding của Worker và biến theo yêu cầu. |
| `apps/api/src/policy/classes.ts` | Quyền theo lớp (T6): nơi duy nhất quyết định giáo viên này được xem lớp nào, học sinh nào. |
| `apps/api/src/policy/index.ts` | Quyền chỉ khai báo ở đây (Kế hoạch v2 mục 2.2, luật 4); mọi route gắn đúng một policy. |
| `apps/api/src/routes/admin.ts` | Route Admin: tài khoản và hồ sơ (Spec 13.1). Mọi thao tác ghi audit_log. |
| `apps/api/src/routes/attempt.ts` | Khung chung của mọi route chấm bài: tải lượt đang mở, chọn bộ chấm, đổi lỗi thành mã HTTP, kết thúc lượt. |
| `apps/api/src/routes/auth.ts` | Route đăng nhập, đăng xuất, thông tin mình, đổi mật khẩu, bật TOTP (Spec 2.2; Kế hoạch v2 mục 8.1). |
| `apps/api/src/routes/authoring.ts` | Route soạn bài của Admin (Spec 13.1b, 13.1c, 13.3): Kho Task, nháp, xuất bản, audio, lời sửa, xem trước. Thao tác ghi đều có audit_log. |
| `apps/api/src/routes/classes.ts` | Route lớp học của giáo viên và Admin (Spec 10.4, 10.4a). Quyền theo lớp nằm ở policy/classes. |
| `apps/api/src/routes/define.ts` | Khai báo route kèm policy bắt buộc và (tùy chọn) lược đồ thân yêu cầu. |
| `apps/api/src/routes/forms.ts` | Route trang Task Form và Kho nội dung phụ của Admin (Spec 13.1 mục 4, 13.1c). |
| `apps/api/src/routes/health.ts` | Kiểm tra sống; không trả thông tin nội bộ ngoài tên môi trường. |
| `apps/api/src/routes/joinClass.ts` | Route vào lớp của học sinh (Spec 10.4a mục 3, 5, 7): xem lớp và lời mời, nhập mã, chấp nhận, từ chối, rời lớp. |
| `apps/api/src/routes/learning.ts` | Route học sinh: danh sách mã, mở mã, lượt làm (chấm ở máy chủ, ADR 0002). Cách chấm từng dạng: danh mục |
| `apps/api/src/routes/monitor.ts` | Route màn Giám sát của Admin (Spec 13.1 mục 7) và "Báo lỗi" của học sinh (Q6 của GĐ4). |
| `apps/api/src/routes/reports.ts` | Route báo cáo Lesson và Unit (Spec 10.3): bản học sinh theo mã báo cáo, bản đầy đủ cho giáo viên của lớp. |
| `apps/api/src/routes/settings.ts` | Route màn Cấu hình của Admin (Spec 13.1 mục 5). Khóa dịch vụ không nằm ở đây: chỉ đặt bằng `wrangler secret put`. |
| `apps/api/src/routes/speech.ts` | Route nhận âm thanh của lượt làm (Kế hoạch v2 12.3 bước 3.4, 3.7): kiểm tệp, kiểm đúng đơn vị đang làm, rồi gọi dịch vụ. |
| `apps/api/src/security/audioFile.ts` | Nhận tệp audio bài nghe (mô hình đe dọa T7): nhận loại theo byte đầu tệp, không tin tên hay `Content-Type` người gửi khai. |
| `apps/api/src/security/body.ts` | Đọc thân yêu cầu có trần cỡ, dùng chung cho JSON, bản ghi âm và tệp audio. |
| `apps/api/src/security/encoding.ts` | Mã hóa base64 / base64url và so sánh hằng thời gian, dùng WebCrypto (chạy trên Workers). |
| `apps/api/src/security/errors.ts` | Mã lỗi trả cho app; không bao giờ kèm dữ liệu người dùng hay chi tiết nội bộ. |
| `apps/api/src/security/fieldCrypto.ts` | Mã hóa trường nhạy cảm (ADR 0004): `enc:v1:<iv>:<bản mã>`, AES-256-GCM, IV 96 bit ngẫu nhiên. |
| `apps/api/src/security/headers.ts` | Tiêu đề bảo mật cho mọi trả lời của API (Kế hoạch v2 mục 8.1). API chỉ trả JSON nên CSP chặn hết. |
| `apps/api/src/security/limiter.ts` | Bộ đếm giới hạn ở Durable Objects (Spec 14.1: không dùng KV vì KV không nhất quán tức thời). |
| `apps/api/src/security/origin.ts` | Kiểm Origin cho yêu cầu ghi (chống CSRF). |
| `apps/api/src/security/password.ts` | Băm mật khẩu PBKDF2-SHA256 (ADR 0003). Định dạng lưu mang số vòng để băm lại sau: |
| `apps/api/src/security/session.ts` | Token phiên 256 bit (Kế hoạch v2 mục 8.1); chỉ lưu băm SHA-256 trong D1. |
| `apps/api/src/security/sessionMiddleware.ts` | Gắn người dùng của phiên vào yêu cầu (đọc cookie, tra D1). Quyết định quyền nằm ở policy/. |
| `apps/api/src/security/totp.ts` | TOTP (RFC 6238: HMAC-SHA1, bước 30 giây, 6 chữ số) cho Admin (Kế hoạch v2 mục 8.3; ADR 0003). |
| `apps/api/src/security/validate.ts` | Kiểm thân yêu cầu JSON bằng Zod. |
| `apps/api/src/security/wav.ts` | Nhận bản ghi âm (Kế hoạch v2 12.3.3, mô hình đe dọa T7): đếm byte khi đọc, kiểm đầu tệp, đúng một định dạng. |
| `apps/api/src/worker.ts` | Điểm vào Worker: app API, Durable Object Limiter, và cửa gọi nội bộ `Jobs` cho `apps/jobs` (ADR 0006). |
| `apps/api/test/helpers/api.ts` | Dựng API thật trên D1 thử (đã nạp nội dung) để test route: Durable Object Limiter chạy trong bộ nhớ. |
| `apps/api/test/helpers/d1.ts` | D1 thật chạy trong workerd (qua wrangler, đọc chính wrangler.toml, môi trường dev), |
| `apps/api/test/helpers/wav.ts` | WAV 16 kHz mono 16-bit đúng khuôn App tạo, tiếng im lặng, dài `ms` mili giây. |
| `apps/api/test/helpers/work.ts` | Tạo nhanh lượt đã xong trong D1 thử, không phải làm từng câu qua API. |
| `apps/console/src/accounts/Accounts.tsx` | Tài khoản (Spec 2.2 U2, 13.1): danh sách, tìm, lọc; tạo, sửa hồ sơ, đặt lại mật khẩu, khóa/mở. Mọi thao tác ghi audit_log ở API. |
| `apps/console/src/accounts/CreateAccount.tsx` | Hộp tạo tài khoản: vai trò, tên đăng nhập, họ tên; học sinh thêm SĐT và đồng ý của phụ huynh. Mật khẩu tạm do trang cha sinh. |
| `apps/console/src/accounts/EditProfile.tsx` | Hộp sửa hồ sơ một tài khoản: họ tên, SĐT phụ huynh, hai ô đồng ý. SĐT cũ không hiện ra, chỉ có 3 số cuối. |
| `apps/console/src/accounts/ProfileFields.tsx` | Ô hồ sơ học sinh dùng chung cho tạo tài khoản và sửa hồ sơ (Spec 13.1 mục 1, 10.5, 15). |
| `apps/console/src/accounts/TempPassword.tsx` | Hộp mật khẩu tạm: chỉ hiện một lần, chỉ đóng bằng nút trong hộp nên câu báo khác hay phím Esc không làm mất. |
| `apps/console/src/app/App.tsx` | Console: kiểm phiên → đăng nhập (+ xác thực hai bước) → đổi mật khẩu (nếu bắt buộc) → bật xác thực hai bước (Admin ngoài dev) → công cụ. |
| `apps/console/src/app/Crash.tsx` | Màn hiện khi Console gặp lỗi không vẽ tiếp được: báo rõ và cho tải lại, thay vì màn hình trắng. |
| `apps/console/src/app/Menu.tsx` | Menu mở từ một nút: việc ít dùng của một dòng ("⋯"), tài khoản đang đăng nhập, danh sách trang trên màn hẹp. |
| `apps/console/src/app/Message.tsx` | Câu báo kết quả thao tác, nổi ở góc dưới nên luôn trong tầm nhìn (Kế hoạch v2 12.7, D1.3). Báo thành công tự ẩn, báo lỗi ở lại tới khi đóng. |
| `apps/console/src/app/Modal.tsx` | Hộp giữa màn hình, dùng chung cho mọi biểu mẫu ngắn và câu hỏi của console (Kế hoạch v2 12.7). Dựng trên `<dialog>` của trình duyệt: |
| `apps/console/src/app/apiClient.ts` | Nơi duy nhất của console gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint). |
| `apps/console/src/app/ask.tsx` | Hộp hỏi trước khi làm việc khó hoàn tác, thay hộp của trình duyệt (Kế hoạch v2 12.7, D3.6). Tiêu đề là việc, một câu nêu hậu quả, |
| `apps/console/src/app/nav.ts` | Địa chỉ của từng trang, từng bài và từng phần trong console: `#/tasks/<id nội bộ>?unit=1` (Kế hoạch v2 12.7, D3.1). |
| `apps/console/src/app/sort.tsx` | Sắp xếp bảng bằng cách bấm tiêu đề cột. Thứ tự viết gọn thành chữ để giữ trong địa chỉ: "title" là tăng, "-title" là giảm. |
| `apps/console/src/app/states.tsx` | Ba trạng thái của một danh sách khi chưa có dòng nào để hiện: đang tải, tải lỗi, không khớp bộ lọc. |
| `apps/console/src/app/testing.tsx` | Khung cho ca kiểm: hộp hỏi dùng chung và địa chỉ giữ trong bộ nhớ, để dựng riêng từng trang mà không cần cả App. |
| `apps/console/src/app/ui.ts` | Chữ giao diện console (tiếng Việt, gom theo tính năng — Kế hoạch v2 mục 7.3). |
| `apps/console/src/app/useFocusKeep.ts` | Giữ chỗ cho bàn phím và trình đọc màn hình (Kế hoạch v2 12.7, D4.2): nút vừa bấm bị gỡ khỏi trang (mở một bài, xử lý xong một dòng) |
| `apps/console/src/app/useLoad.ts` | Tải dữ liệu một trang: bỏ câu trả lời cũ khi đã đổi bộ chọn, giữ dữ liệu đang hiện trong lúc tải lại. |
| `apps/console/src/app/useSaveKey.ts` | Ctrl/Cmd + S lưu nháp ở trình soạn. Trình duyệt không mở hộp "Lưu trang" kể cả khi chưa có gì để lưu. |
| `apps/console/src/app/useUnsaved.ts` | Hỏi trước khi bỏ phần chưa lưu: đóng thẻ trình duyệt (hộp của trình duyệt), đổi trang trong console, Back, Forward, hoặc nút quay lại. |
| `apps/console/src/classes/AttemptDetail.tsx` | Một lượt làm (Spec 10.4): từng câu với các lần trả lời, nhãn, gợi ý, cách nhập và bản ghi âm nếu có. |
| `apps/console/src/classes/ClassList.tsx` | Lớp của tôi: tạo lớp theo khối, xem mã lớp (Spec 10.4a mục 1, 6a). |
| `apps/console/src/classes/ClassPage.tsx` | Một lớp: mã lớp, khối và ba phần Học sinh, Tiến độ, Câu sai nhiều (Spec 10.4, 10.4a). |
| `apps/console/src/classes/ClassesPage.tsx` | Trang Giáo viên (Spec 10.4): Lớp của tôi → một lớp (học sinh, tiến độ, câu sai nhiều) → một học sinh. |
| `apps/console/src/classes/Members.tsx` | Học sinh trong lớp và lời mời đang chờ. Giáo viên không tự thêm học sinh: chỉ mời, học sinh tự chấp nhận (Spec 10.4a mục 4). |
| `apps/console/src/classes/Mistakes.tsx` | Câu sai nhiều theo mã (Spec 10.4; Q3 của GĐ4): tỉ lệ học sinh không đúng ngay lần đầu, theo lượt hoàn thành đầu tiên. |
| `apps/console/src/classes/Progress.tsx` | Tiến độ lớp (Spec 10.4): bảng học sinh × mã, kết quả của lượt xong gần nhất; xuất CSV. |
| `apps/console/src/classes/RecordingPlayer.tsx` | Nghe một bản ghi âm (Spec 15): chỉ tải khi bấm, vì mỗi lần tải là một dòng nhật ký nghe. |
| `apps/console/src/classes/StudentPage.tsx` | Chi tiết một học sinh (Spec 10.4): các lượt làm trong Unit, mở một lượt để xem từng câu; báo cáo Lesson/Unit. Chỉ xem, không sửa. |
| `apps/console/src/classes/StudentReport.tsx` | Báo cáo Lesson hoặc Unit của một học sinh (Spec 10.3, 10.4), bản đầy đủ: mọi mã, mọi mã cần ôn. Bài mở chỉ có nhãn. |
| `apps/console/src/classes/UnitSelect.tsx` | Bộ chọn Unit của trang lớp (Spec 10.4a mục 6a): mặc định Unit mới nhất có bài đã xuất bản. |
| `apps/console/src/classes/csv.ts` | Xuất bảng tiến độ ra CSV (Spec 10.4). Dữ liệu là đúng bảng giáo viên đang xem, đã qua kiểm quyền của API. |
| `apps/console/src/classes/labels.ts` | Chữ của kết quả ở trang Giáo viên. Bài mở chỉ có nhãn, không có con số (B7). |
| `apps/console/src/extras/ExtrasPage.tsx` | Kho nội dung phụ (Spec 13.1 mục 4), chỉ xem: gom câu trả lời của Coach, kho chi tiết, cách viết được chấp nhận, mẹo âm của mọi bài. |
| `apps/console/src/forms/FormEditor.tsx` | Sửa một Task Form (Spec 13.1c): chữ, tham số, cấu trúc (chỉ xem), mã đang dùng; xem trước bằng một bài thật với chữ đang soạn. |
| `apps/console/src/forms/FormsPage.tsx` | Trang Task Form (Spec 13.1c): danh sách 14 dạng, hoặc trang sửa chữ và tham số của một dạng. |
| `apps/console/src/forms/labels.ts` | Chữ trạng thái của một Task Form. |
| `apps/console/src/forms/tabs.tsx` | Bốn phần của trang Task Form: chữ, tham số, cấu trúc trường (chỉ xem), mã đang dùng. |
| `apps/console/src/main.tsx` | Điểm vào Console (Giáo viên + Admin). |
| `apps/console/src/monitor/MonitorPage.tsx` | Màn Giám sát (Spec 13.1 mục 7): số liệu chung, báo lỗi của học sinh, tin Zalo, lỗi dịch vụ, ghi âm sắp hết hạn, nhật ký thao tác. |
| `apps/console/src/monitor/labels.ts` | Tên tiếng Việt ở màn Giám sát. |
| `apps/console/src/monitor/lists.tsx` | Năm danh sách của màn Giám sát. Không có nội dung tin, số điện thoại, bài làm hay đầu ra thô của AI. |
| `apps/console/src/monitor/usePages.ts` | Danh sách tải theo trang của màn Giám sát: đổi bộ lọc thì tải lại từ đầu, "Xem thêm" nối trang sau. |
| `apps/console/src/session/Auth.tsx` | Đăng nhập, đổi mật khẩu bắt buộc, bật TOTP của console (Spec 2.2; Kế hoạch v2 8.3, 12.1 Q4). |
| `apps/console/src/settings/SettingsPage.tsx` | Màn Cấu hình (Spec 13.1 mục 5, 13.1c lớp 1): nguồn dịch vụ, hạn mức, câu Coach chung, chữ trong tin Zalo. Mỗi mục lưu riêng, |
| `apps/console/src/settings/chatGroups.ts` | Câu Coach chung chia theo màn học sinh gặp (Kế hoạch v2 12.7, D2.7). Thêm câu mới ở `CHAT_TEXTS` thì xếp vào một nhóm; có ca kiểm đủ câu. |
| `apps/console/src/settings/names.ts` | Tên dịch vụ và nguồn dịch vụ, dùng ở Cấu hình và Giám sát. |
| `apps/console/src/settings/sections.tsx` | Bốn mục của màn Cấu hình; trạng thái nằm ở `SettingsPage`. |
| `apps/console/src/tasks/BulkBar.tsx` | Làm một việc cho nhiều bài đã chọn (Kế hoạch v2 12.7, D3.5): xuất bản hoặc gỡ xuất bản, lần lượt từng bài qua API đang có. |
| `apps/console/src/tasks/Names.tsx` | Tên Unit, ghi chú cho AI và tên Lesson (Spec 3.2a): thông tin tùy chọn, để trống thì App hiện "Unit N", "Lesson N". |
| `apps/console/src/tasks/TaskList.tsx` | Kho Task (Spec 13.1c, 13.3): mọi bài theo Task ID, chia theo Unit và Lesson; tìm, lọc, sắp xếp, xuất bản, mở trình soạn. |
| `apps/console/src/tasks/Tasks.tsx` | Trang Kho Task: danh sách, trình soạn một bài (`#/tasks/<id nội bộ>`), hoặc trang tạo bài mới (`#/tasks/new`). |
| `apps/console/src/tasks/editor/Authored.tsx` | Lời sửa AI nháp → người duyệt, và ô "Thử câu" cho từ khóa (Spec 13.1a). |
| `apps/console/src/tasks/editor/EditorBar.tsx` | Thanh dính ở đầu trình soạn: quay lại, tên bài, các nút, dòng trạng thái và mục lục (Kế hoạch v2 12.7, D3.2, D3.3). |
| `apps/console/src/tasks/editor/EditorForm.tsx` | Biểu mẫu nội dung của một bài: phần chung, các ô theo Task Form, lời sửa, liên kết, chữ riêng, dữ liệu giả định. |
| `apps/console/src/tasks/editor/Links.tsx` | Dữ liệu liên kết giữa hai mã (Spec 13.1a): khai liên kết, xem trạng thái đầu kia, xuất bản cả cặp, "Đã rà lại". |
| `apps/console/src/tasks/editor/Manage.tsx` | Quản lý bài: đổi Task ID, gỡ xuất bản, ẩn, khôi phục, xóa hẳn (Spec 13.1c, 13.3). Việc nào cũng hỏi và nêu ảnh hưởng trước. |
| `apps/console/src/tasks/editor/NewTask.tsx` | "+ Task" (Spec 13.1 mục 2, 13.1c): trang tạo bài riêng. Chọn Khối, Unit, Lesson, Task và Task Form rồi nhập nội dung; |
| `apps/console/src/tasks/editor/Overrides.tsx` | Chữ và tham số riêng của bài (lớp 3, Spec 13.1c): mặc định theo Task Form, bấm "Sửa riêng" mới có ô sửa. |
| `apps/console/src/tasks/editor/Preview.tsx` | Panel xem trước: đúng module và khổ điện thoại của học sinh, chạy thử được từ đầu tới card kết thúc. |
| `apps/console/src/tasks/editor/TaskEditor.tsx` | Trình soạn của một bài đã có (Spec 13.1b, 13.1c): lưu nháp không đổi bản học sinh đang làm; xuất bản tự lưu trước. |
| `apps/console/src/tasks/editor/fields/AudioBox.tsx` | Audio và script của bài (Spec 13.1b, 11.2): nguồn, tải tệp, chia đoạn. Tệp tải lên gắn vào bản nháp; học sinh chỉ nghe |
| `apps/console/src/tasks/editor/fields/Chips.tsx` | Ô nhiều giá trị bằng thẻ chip (Spec 13.1b): Enter để thêm, chạm chip để sửa tại chỗ, × để bỏ. |
| `apps/console/src/tasks/editor/fields/Fields.tsx` | Dựng biểu mẫu từ khai báo ô của Task Form (packages/content, `forms/<dạng>/editor.ts`). Mỗi ô nhận giá trị và trả giá trị |
| `apps/console/src/tasks/editor/fields/basic.tsx` | Ô đơn: chữ, số, bật tắt, chọn một, cách nhập, gợi ý 3 bậc, lời sửa. |
| `apps/console/src/tasks/editor/fields/env.ts` | Thứ mọi ô nhập cần biết ngoài giá trị của mình: thân bài đang soạn, lỗi kiểm, và nơi tải audio. |
| `apps/console/src/tasks/editor/fields/params.tsx` | Ô nhập từng tham số hành vi (Spec 13.1c), dùng ở trang Task Form và phần ghi đè của từng bài. |
| `apps/console/src/tasks/editor/fields/tables.tsx` | Ô ghép: bảng từ → chữ, dữ liệu giả lập, dãy câu theo thứ tự đúng, đáp án theo chỗ trống. |
| `apps/console/src/tasks/editor/parts.ts` | Các phần của trình soạn và cách nhảy tới một phần hay một ô (Kế hoạch v2 12.7, D1.4, D3.3). Ô nào gắn được với lỗi kiểm thì mang |
| `apps/console/src/tasks/editor/usePreview.ts` | Phiên xem trước (Spec 13.1b, luật 5): chờ 400 ms sau lần sửa cuối rồi mở lại bài qua API; chấm từng bước cũng qua API, |
| `apps/console/src/tasks/library.ts` | Lọc, sắp xếp và nhãn trạng thái của Kho Task (Spec 13.1c). Bộ lọc đọc từ địa chỉ và ghi lại vào địa chỉ. |
| `apps/console/src/texts/TextRows.tsx` | Danh sách chữ sửa được, dùng ở trang Task Form và Cấu hình: ô nào khác mặc định thì có dấu và nút "Về mặc định". |
| `apps/console/vite.config.ts` | Console (Giáo viên + Admin): gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev. |
| `apps/jobs/src/worker.ts` | Worker hẹn giờ: mỗi giờ nhờ API xóa ghi âm quá hạn và gửi tin phụ huynh (Kế hoạch v2 12.4.3; ADR 0006). |
| `apps/student/src/app/App.tsx` | App học sinh: kiểm phiên → đăng nhập → đổi mật khẩu (nếu bắt buộc) → chat. |
| `apps/student/src/app/Crash.tsx` | Màn hiện khi App gặp lỗi không vẽ tiếp được: báo rõ và cho tải lại, thay vì màn hình trắng. |
| `apps/student/src/app/Sheet.tsx` | Màn tiếng Việt phủ lên khung chat (Lớp học, Báo lỗi): nút quay lại nhận tiêu điểm khi mở, bài đang làm vẫn giữ bên dưới. |
| `apps/student/src/app/apiClient.ts` | Nơi duy nhất của app gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint). |
| `apps/student/src/app/chatTexts.ts` | Câu Coach chung (`chat.*`, lớp 1 của Spec 13.1c): mặc định của App, thay bằng câu Admin đã sửa ở Cấu hình khi đăng nhập. |
| `apps/student/src/app/prefs.ts` | Lựa chọn nhỏ nhớ trên máy (ví dụ cách nhập Speak/Type). Không lưu bài làm hay thông tin cá nhân. |
| `apps/student/src/app/recorder.ts` | Chọn bộ ghi âm: micro thật ở HTTPS hoặc localhost. Trình duyệt không cho mở micro qua http://<IP mạng LAN>, nên |
| `apps/student/src/app/ui.ts` | Chữ giao diện cố định của app học sinh ngoài chữ Coach và chữ Task Form (đăng nhập, đổi mật khẩu, menu, lớp học, báo lỗi). |
| `apps/student/src/chat/Chat.tsx` | Màn chat học sinh (Spec 4): header, luồng tin và card bài, keypad, ô Ask your Coach. |
| `apps/student/src/chat/Composer.tsx` | Ô nhập "Ask your Coach…" (A2): nút gửi icon máy bay giấy xám; ô chỉ có số thì nút gửi tím. |
| `apps/student/src/chat/Header.tsx` | Header (Spec 4.1): avatar Coach, tên, dòng trạng thái (đang làm bài thì là Unit, Lesson, mã và tên bài), nút keypad và nút ☰ cùng cỡ 44px ở góc phải. |
| `apps/student/src/chat/KeypadPanel.tsx` | Keypad nối với danh sách mã (Spec 4.1): 5 số hoặc 3 số cuối; chip Lesson của Lesson đang gõ. |
| `apps/student/src/chat/MenuPanel.tsx` | Menu ☰ (Spec 10.4a mục 7): Lớp học, Báo lỗi, Đăng xuất. |
| `apps/student/src/chat/model.ts` | Mô hình luồng chat (Spec 4): tin Coach, tin học sinh, hàng chip, card bài, dòng thu gọn. |
| `apps/student/src/chat/resolve.ts` | Hiểu chữ học sinh gõ ở ô Ask your Coach hoặc keypad (Bộ tiêu chuẩn "Cách chọn bài"; Kế hoạch v2 12.1 Q5). |
| `apps/student/src/chat/resume.ts` | Bài làm dở khi mở lại App (Spec 4.5): câu hỏi của Coach và lời mở bài dùng chung với lúc mở mã mới. |
| `apps/student/src/classes/ClassesScreen.tsx` | Màn "Lớp học" của học sinh (Spec 10.4a mục 7): lời mời đang chờ, nhập mã lớp kèm thẻ xem trước, lớp của em. |
| `apps/student/src/classes/CodeInput.tsx` | Ô nhập mã lớp 6 ký tự (Spec 10.4a mục 7b): một ô nhập thật phủ lên 6 ô vẽ, nên dán cả mã và bàn phím máy đều chạy. |
| `apps/student/src/main.tsx` | Điểm vào App học sinh. |
| `apps/student/src/problem/ProblemScreen.tsx` | "Báo lỗi" trong menu ☰ (Q6 của GĐ4): một ô gõ tối đa 500 ký tự, kèm mã bài đang mở; Admin đọc ở màn Giám sát. |
| `apps/student/src/report/ReportCard.tsx` | Card báo cáo Lesson hoặc Unit trong chat (Spec 10.3, 12): tiến độ, điểm mạnh, mã nên làm lại, huy hiệu, chuỗi ngày học. |
| `apps/student/src/report/model.ts` | Chữ và chip của báo cáo Lesson, Unit (Spec 10.3): bản học sinh khích lệ, không so sánh. |
| `apps/student/src/session/ChangePassword.tsx` | Màn đổi mật khẩu bắt buộc ở lần đăng nhập đầu và sau khi Admin đặt lại (Spec 2.2 U2; ADR 0003). |
| `apps/student/src/session/Login.tsx` | Màn đăng nhập học sinh (Spec 2.2 U2, 5, 15; Kế hoạch v2 12.1 Q6): tên hoặc email + mật khẩu. |
| `apps/student/src/session/fields.tsx` | Ô nhập của màn đăng nhập và đổi mật khẩu: cao 44px, chữ 16px (iOS không tự phóng to). |
| `apps/student/vite.config.ts` | App học sinh: gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev. |

## Gói dùng chung (`packages/`)

| Tệp | Mô tả |
|---|---|
| `packages/adapters/src/errors.ts` | Dịch vụ không cho kết quả dùng được. API dừng tại đó: trạng thái bài không đổi, không tính là một lần làm, |
| `packages/adapters/src/index.ts` | Dịch vụ ngoài: nơi duy nhất được gọi mạng ra ngoài hệ thống (luật 6). App học sinh không import gói này. |
| `packages/adapters/src/mask.ts` | Che tên học sinh trong bài làm trước khi gửi ra ngoài (Kế hoạch v2 12.3.3, mô hình đe dọa T8). |
| `packages/adapters/src/run.ts` | Gọi một dịch vụ: giới hạn thời gian, thử lại một lần khi mất kết nối, kiểm lược đồ kết quả, báo lại để ghi nhật ký. |
| `packages/adapters/src/schemas.ts` | Lược đồ kết quả: mọi trả lời của dịch vụ (kể cả bản thật sau này) phải qua đây, sai thì coi là lỗi dịch vụ. |
| `packages/adapters/src/simulated/index.ts` | Bản Giả lập của các dịch vụ (Spec 11.1: nguồn mặc định): kết quả cố định theo nội dung để test và duyệt tay được. |
| `packages/adapters/src/sources.ts` | Chọn nguồn của từng dịch vụ (Spec 11.1): đọc từ `settings`, đổi ở màn Cấu hình của Admin hoặc bằng `pnpm services` ở máy dev. |
| `packages/adapters/src/types.ts` | Hợp đồng bốn dịch vụ ngoài: giám khảo AI, chuyển giọng nói thành chữ, chấm phát âm (Kế hoạch v2 12.3), tin Zalo (12.4). |
| `packages/codes/src/classCode.ts` | Mã lớp (Spec 10.4a): 6 ký tự, bỏ các ký tự dễ nhầm khi đọc hoặc chép tay (0 O, 1 I L). |
| `packages/codes/src/code.ts` | Mã bài 5 chữ số `G UU L T` (Spec 3.1): khối · Unit (2 số) · Lesson · Task. |
| `packages/codes/src/index.ts` | Phân tích và ghép mã bài, mã báo cáo, mã lớp. |
| `packages/codes/src/shortCode.ts` | Nhận 3 số cuối (số cuối của Unit + Lesson + Task, Spec 3.1). |
| `packages/content/src/common/private.ts` | Mảnh lược đồ dùng chung, phần RIÊNG (chỉ ở máy chủ và Admin). |
| `packages/content/src/common/public.ts` | Mảnh lược đồ dùng chung, phần CÔNG KHAI (được gửi xuống máy học sinh). |
| `packages/content/src/forms/choose-bank/editor.ts` | Ô soạn của Chọn · ngân hàng (Spec 13.1b). |
| `packages/content/src/forms/choose-bank/private.ts` | Task Form choose-bank: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/choose-bank/public.ts` | Task Form choose-bank: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/choose-matrix/editor.ts` | Ô soạn của Chọn · ma trận (Spec 13.1b). |
| `packages/content/src/forms/choose-matrix/private.ts` | Task Form choose-matrix: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/choose-matrix/public.ts` | Task Form choose-matrix: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/choose-noKey/editor.ts` | Ô soạn của Chọn không khóa (Spec 13.1b). |
| `packages/content/src/forms/choose-noKey/private.ts` | Task Form choose-noKey: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/choose-noKey/public.ts` | Task Form choose-noKey: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-ask/editor.ts` | Ô soạn của Học sinh hỏi AI (Spec 13.1b). |
| `packages/content/src/forms/open-ask/private.ts` | Task Form open-ask: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-ask/public.ts` | Task Form open-ask: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-dialog/editor.ts` | Ô soạn của Hỏi–đáp theo thẻ (Spec 13.1b). |
| `packages/content/src/forms/open-dialog/private.ts` | Task Form open-dialog: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-dialog/public.ts` | Task Form open-dialog: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-form/editor.ts` | Ô soạn của Biểu mẫu thẻ (Spec 13.1b). |
| `packages/content/src/forms/open-form/private.ts` | Task Form open-form: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-form/public.ts` | Task Form open-form: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-para/editor.ts` | Ô soạn của Đoạn văn có checklist (Spec 13.1b). |
| `packages/content/src/forms/open-para/private.ts` | Task Form open-para: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-para/public.ts` | Task Form open-para: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-talk/editor.ts` | Ô soạn của Nói với AI (Spec 13.1b). Thời lượng câu 2 nằm ở tham số `q2Sec`. |
| `packages/content/src/forms/open-talk/private.ts` | Task Form open-talk: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-talk/public.ts` | Task Form open-talk: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/open-write/editor.ts` | Ô soạn của Viết theo khung (Spec 13.1b). |
| `packages/content/src/forms/open-write/private.ts` | Task Form open-write: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/open-write/public.ts` | Task Form open-write: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/order-label/editor.ts` | Ô soạn của Sắp xếp · theo nhãn (Spec 13.1b). |
| `packages/content/src/forms/order-label/private.ts` | Task Form order-label: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/order-label/public.ts` | Task Form order-label: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/order-pieces/editor.ts` | Ô soạn của Sắp xếp · mảnh từ (Spec 13.1b). |
| `packages/content/src/forms/order-pieces/private.ts` | Task Form order-pieces: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/order-pieces/public.ts` | Task Form order-pieces: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/repeat/editor.ts` | Ô soạn của Nói theo mẫu (Spec 13.1b). |
| `packages/content/src/forms/repeat/private.ts` | Task Form repeat: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/repeat/public.ts` | Task Form repeat: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/short-blanks/editor.ts` | Ô soạn của Trả lời ngắn · điền chỗ trống (Spec 13.1b). |
| `packages/content/src/forms/short-blanks/private.ts` | Task Form short-blanks: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/short-blanks/public.ts` | Task Form short-blanks: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/forms/short-sentence/editor.ts` | Ô soạn của Trả lời ngắn · viết câu (Spec 13.1b). |
| `packages/content/src/forms/short-sentence/private.ts` | Task Form short-sentence: lược đồ đầy đủ (có đáp án) và kiểm tra riêng. |
| `packages/content/src/forms/short-sentence/public.ts` | Task Form short-sentence: lược đồ công khai và khai báo (chữ, tham số). |
| `packages/content/src/private/authoring.ts` | Hợp đồng API soạn bài của Admin (Spec 13.1b, 13.1c): dùng chung cho API và console, có đáp án nên thuộc phần riêng. |
| `packages/content/src/private/check.ts` | Kiểm Task trước khi lưu và xuất bản (Spec 13.3). |
| `packages/content/src/private/editor/authored.ts` | Lời sửa và từ khóa của một bài, gom về một hình cho việc sinh lời sửa và ô "Thử câu" (Spec 13.1a). |
| `packages/content/src/private/editor/coverage.ts` | So lược đồ Task với các ô của trình soạn: trường nào chưa có ô thì hiện ra ở bảng phủ (`pnpm coverage:doc`). |
| `packages/content/src/private/editor/fields.ts` | Khai báo ô nhập của trình soạn (Spec 13.1b): mỗi Task Form một danh sách ô, console dựng giao diện từ đó. |
| `packages/content/src/private/editor/index.ts` | Danh mục phần soạn của 14 Task Form và khung bài mới. |
| `packages/content/src/private/editor/path.ts` | Đọc và sửa một trường theo đường dẫn (`words.min`), không đổi đối tượng cũ. Dùng cho trạng thái của trình soạn. |
| `packages/content/src/private/extras.ts` | Kho nội dung phụ (Spec 13.1 mục 4): câu trả lời của Coach, kho chi tiết theo trường, cách viết được chấp nhận, mẹo âm. |
| `packages/content/src/private/formApi.ts` | Hợp đồng API trang Task Form của Admin (Spec 13.1c). |
| `packages/content/src/private/formLayer.ts` | Lớp 2 của chữ và tham số (Spec 13.1c): kiểm phần Admin sửa ở Task Form và Cấu hình, chỉ lưu mục khác mặc định. |
| `packages/content/src/private/formModule.ts` | Kiểu phần riêng của một Task Form. |
| `packages/content/src/private/forms.ts` | Danh mục phần riêng của 14 Task Form. |
| `packages/content/src/private/index.ts` | Phần RIÊNG của @gsec/content (có đáp án): chỉ dùng ở API, công cụ và console Admin. |
| `packages/content/src/private/monitorApi.ts` | Hợp đồng API màn Giám sát (Spec 13.1 mục 7): nhật ký Zalo, lỗi dịch vụ, ghi âm sắp hết hạn, nhật ký thao tác, báo lỗi. |
| `packages/content/src/private/parentTexts.ts` | Chữ điền vào các ô của mẫu tin Zalo gửi phụ huynh (Spec 10.5, 13.1c lớp 1). Khung tin do Zalo duyệt; tên học sinh do App điền |
| `packages/content/src/private/report.ts` | Kết quả kiểm một Task (Spec 13.3): |
| `packages/content/src/private/settingsApi.ts` | Hợp đồng API màn Cấu hình (Spec 13.1 mục 5, 13.1c lớp 1). |
| `packages/content/src/private/task.ts` | Lược đồ Task đầy đủ (tệp nội dung, có đáp án). |
| `packages/content/src/private/toPublic.ts` | Lọc Task đầy đủ thành bản công khai. |
| `packages/content/src/private/walk.ts` | Duyệt cây JSON nội dung: ô "…", lời sửa AI nháp, trường lạ. |
| `packages/content/src/public/api/attempt.ts` | Hợp đồng API của lượt làm (khuôn Cả bài, Từng đơn vị, không chấm): lược đồ dùng chung cho API và App. |
| `packages/content/src/public/api/classes.ts` | Hợp đồng API lớp học (Spec 10.4, 10.4a): dùng chung cho API, App học sinh và console. |
| `packages/content/src/public/api/problems.ts` | Hợp đồng API "Báo lỗi" trong menu ☰ (Spec 10.4a; Q6 của GĐ4). |
| `packages/content/src/public/api/reports.ts` | Hợp đồng API báo cáo Lesson và Unit (Spec 10.3): học sinh và giáo viên dùng chung một hình. |
| `packages/content/src/public/api/session.ts` | Hợp đồng API tài khoản, phiên và danh sách bài. |
| `packages/content/src/public/formDef.ts` | 14 Task Form (Spec 8, 13.1b). Id cố định: gắn với mã chấm và module giao diện. |
| `packages/content/src/public/forms.ts` | Danh mục phần công khai của 14 Task Form. |
| `packages/content/src/public/index.ts` | Phần CÔNG KHAI của @gsec/content: dùng được ở App học sinh. Không chứa đáp án. |
| `packages/content/src/public/places.ts` | Vị trí của bài sắp xếp theo nhãn (Spec 8.2), trải phẳng qua mọi dãy: App và bộ chấm dùng chung một cách đếm. |
| `packages/content/src/public/skills.ts` | Nhóm kỹ năng ở báo cáo (Spec 10.3): theo dạng gốc của Task Form. |
| `packages/content/src/public/task.ts` | Lược đồ bản công khai của một Task. |
| `packages/content/src/public/texts/catalog.ts` | Danh mục chữ: tra, kiểm và điền biến. |
| `packages/content/src/public/texts/chatTexts.ts` | Câu Coach chung (lớp 1, Cấu hình): [chữ, nơi hiện]. Biến `{…}` lấy từ chữ. |
| `packages/content/src/public/texts/formTexts.ts` | Chữ mặc định của Task Form (lớp 2, Spec 13.1c): [chữ, nơi hiện]. Biến `{…}` lấy từ chữ. |
| `packages/content/src/public/texts/groups.ts` | Nhóm chữ của Task Form và tên hiện ở Admin. |
| `packages/content/src/public/texts/resolve.ts` | Ghép chữ và tham số theo 3 lớp. |
| `packages/content/src/public/texts/types.ts` | Một khóa chữ: [chữ mặc định, nơi hiện (mô tả cho Admin)]. |
| `packages/content/test/fixtures.ts` | Một Task đầy đủ, hợp lệ, xuất bản được cho mỗi Task Form (dùng trong test). |
| `packages/grading/src/blanks.ts` | Chấm Trả lời ngắn · điền chỗ trống (Spec 8.3): một câu đúng khi mọi chỗ trống của câu đều đúng. |
| `packages/grading/src/choose.ts` | Chấm dạng Chọn (ma trận, ngân hàng) ở máy chủ: lượt đầu, bậc thang sửa, kết thúc (Spec 7, 8.1). |
| `packages/grading/src/compare.ts` | So câu trả lời gõ hoặc nói với danh sách đáp án chấp nhận (Spec 8.3; Kế hoạch v2 12.2 bước 2.3). |
| `packages/grading/src/errors.ts` | Câu trả lời sai thể thức hoặc sai thứ tự (API trả 400), khác với câu trả lời chưa đúng. |
| `packages/grading/src/form.ts` | Chấm biểu mẫu thẻ (Spec 8.5: 60154, 60175; Kế hoạch v2 12.3 bước 3.5): nộp một lần, mỗi dòng một tiêu chí. |
| `packages/grading/src/graders.ts` | Danh mục bộ chấm theo Task Form (Kế hoạch v2 12.2 bước 2.2). Thêm dạng mới = thêm một dòng ở GRADERS; |
| `packages/grading/src/hints.ts` | Chọn gợi ý theo bậc (Spec 7.2): gợi ý riêng câu → gợi ý chung của bài → chữ mặc định của Task Form. |
| `packages/grading/src/index.ts` | Hàm chấm thuần theo Task Form, chạy ở máy chủ (ADR 0002). App học sinh không được import. |
| `packages/grading/src/labels.ts` | Nhãn lượt và câu trả lời (Spec 7.1; Bộ tiêu chuẩn "nhãn mức độ = số lượt làm"). |
| `packages/grading/src/ladder.ts` | Bậc thang sửa lỗi dùng chung của khuôn Cả bài (Spec 6.1, 7.2): lượt đầu, hàng đợi câu sai, đếm lượt. |
| `packages/grading/src/noKey.ts` | Chọn không khóa (Think & Act, 60186): chỉ ghi nhận lựa chọn, không chấm (Spec 8.1). |
| `packages/grading/src/openGraders.ts` | Bộ chấm của các bài mở do AI xét (Spec 8.5; Kế hoạch v2 12.3 bước 3.9–3.11): viết theo khung, đoạn văn, bài nói, biểu mẫu. |
| `packages/grading/src/order.ts` | Chấm Sắp xếp · theo nhãn (Spec 8.2): mỗi vị trí là một câu của bậc thang, tính phẳng qua mọi dãy. |
| `packages/grading/src/phrases.ts` | So cụm từ khóa (Kế hoạch v2 12.3.2 F7; Spec 13.1b "chip"): khớp NGUYÊN TỪ, mở dạng rút gọn (it's = it is), đọc số viết |
| `packages/grading/src/resume.ts` | Dựng lại phần học sinh đã nộp từ trạng thái lượt làm, để App mở lại đúng chỗ (Spec 4.5). Chỉ gồm những gì App đã được |
| `packages/grading/src/rubric.ts` | Chấm Rubric AI khuôn Từng đơn vị (Spec 7.1, 8.5; Kế hoạch v2 12.3.3 và bước 3.5): câu theo khung, đoạn văn, bài nói. |
| `packages/grading/src/scale.ts` | Chấm Thang điểm của Nói theo mẫu (Spec 7.1, 8.4; Kế hoạch v2 12.3 bước 3.5): so điểm phát âm với ngưỡng theo tên đơn vị, |
| `packages/grading/src/sequence.ts` | Chấm khuôn Từng đơn vị kiểu Khóa (Spec 6.2, 8.2 mảnh từ, 8.3 viết câu): từng câu một, máy chủ giữ thứ tự. |
| `packages/grading/src/softKey.ts` | Chấm Khóa mềm (Spec 7.1, 8.5; Kế hoạch v2 12.3 bước 3.5): 60145 trả lời theo thẻ, 60146 đặt câu hỏi. |
| `packages/grading/src/types.ts` | Giao diện của các bộ chấm: mỗi khuôn luồng một kiểu, route chọn theo `flow`. |
| `packages/task-ui/src/TaskView.tsx` | mount(task, ctx): hiện module của dạng bài. App chỉ gọi thành phần này, không biết chi tiết dạng. |
| `packages/task-ui/src/batch/Frames.tsx` | Khung chung của hai card First try và Try again trong khuôn Cả bài (Spec 6.1, 7.2). |
| `packages/task-ui/src/batch/cells.ts` | Ô của các dải trong khuôn Cả bài (Spec 6.1), dùng chung cho Chọn, Sắp xếp và Điền chỗ trống. Không có đáp án. |
| `packages/task-ui/src/batch/useBatch.ts` | Luồng chung của khuôn Cả bài (Spec 6.1, 7.2): nộp lượt đầu → sửa từng chỗ → card kết thúc. |
| `packages/task-ui/src/blanks/BlanksBatch.tsx` | Trả lời ngắn · điền chỗ trống (Spec 8.3; 60131): ô gõ ngắn 1–2 chỗ mỗi câu; sửa bằng gõ + Submit. |
| `packages/task-ui/src/choose/Cards.tsx` | Ba card của khuôn Cả bài cho dạng Chọn (Spec 6.1): làm bài, First try, Try again. |
| `packages/task-ui/src/choose/ChooseBatch.tsx` | Khuôn Cả bài cho Chọn ma trận và ngân hàng (Spec 6.1, 7.2): làm bài → First try → Try again → kết thúc. |
| `packages/task-ui/src/choose/NoKey.tsx` | Chọn không khóa (Think & Act, 60186; Spec 8.1): chọn một ý hoặc viết ý khác, Save → Saved!. |
| `packages/task-ui/src/choose/model.ts` | Logic thuần của dạng Chọn ở phía App (không có đáp án): lựa chọn, số cột, ô của các dải. |
| `packages/task-ui/src/common/BookNote.tsx` | Lời nhắc mở sách của bài gõ đáp án, từ lần sửa thứ 3 (Spec 7.2). |
| `packages/task-ui/src/common/ExitButton.tsx` | Lối ra mềm của bài Nói và Mở (Spec 7.1): Move on, Keep my…; nút 44px dưới vùng nhập. |
| `packages/task-ui/src/common/FinishCard.tsx` | Card kết thúc (Spec 4.3; Bộ tiêu chuẩn A5): "xxxxx complete ✓", Congratulations!/Saved!, See details, Script, Reset. |
| `packages/task-ui/src/common/ListenCard.tsx` | Card Listen của bài nghe tổng (Spec 5.4): lượt 1 nghe hết mới hiện bảng đáp án; lượt 2 kéo được, có mốc. |
| `packages/task-ui/src/common/Tag.tsx` | Nhãn lượt của một câu (Spec 7.1): 1st try ✓ xanh, 2nd–3rd cam, từ 4 đỏ nhạt, Kept/Practise xám. |
| `packages/task-ui/src/common/focusNext.ts` | Phím Enter trong card nhiều ô chữ (Spec 8.3). |
| `packages/task-ui/src/common/player.ts` | Bộ phát của một bài: có tệp audio và App tải được thì phát tệp thật, không thì giả lập theo mốc các đoạn. |
| `packages/task-ui/src/common/text.ts` | Đọc chữ Task Form: lấy theo khóa, điền biến {tên}. |
| `packages/task-ui/src/common/useRecording.ts` | Một lần thu bằng micro (Spec 11.1): chạm bắt đầu → đếm giây → chạm dừng → gửi đi. Mọi lỗi thành khóa chữ để báo dưới nút mic. |
| `packages/task-ui/src/dialog/AskSequence.tsx` | Học sinh hỏi Coach (60146; Spec 8.5): câu hỏi đạt thì Coach trả lời bằng chữ, học sinh ghi vào sách rồi bấm Next question. |
| `packages/task-ui/src/dialog/DialogSequence.tsx` | Hỏi–đáp theo thẻ (60145; Spec 8.5): Coach hỏi trong card (chữ và nút nghe), học sinh trả lời theo thẻ trong sách. |
| `packages/task-ui/src/dialog/SoftSequence.tsx` | Phần chung của hai bài Khóa mềm (Spec 8.5): 60145 trả lời Coach, 60146 hỏi Coach. Câu đã xong thành bong bóng hội thoại |
| `packages/task-ui/src/index.ts` | Gói module dạng bài cho App học sinh (và xem trước của Admin sau này). Không gọi mạng, không có đáp án. |
| `packages/task-ui/src/open/FormBatch.tsx` | Biểu mẫu thẻ (60154, 60175; Spec 8.5): mỗi dòng một ô kèm mic nhỏ, dòng lựa chọn là hàng nút, nộp một lần. |
| `packages/task-ui/src/open/ParaSequence.tsx` | Đoạn văn có checklist (60165; Spec 8.5): dải tiêu chí thay thanh câu, số từ chỉ nhắc, không tính là chưa đạt. |
| `packages/task-ui/src/open/RubricSequence.tsx` | Phần chung của các bài mở làm từng phần do AI xét (Spec 7.1, 8.5): viết theo khung, đoạn văn, bài nói. |
| `packages/task-ui/src/open/TalkEntry.tsx` | Vùng nhập của Study with AI (Spec 8.5): ghi âm → You said → That's right. Micro hoặc dịch vụ giọng nói không dùng được |
| `packages/task-ui/src/open/TalkSequence.tsx` | Study with AI (60116, 60136, 60155, 60166, 60176, 60185; Spec 3.3, 8.5): card nguồn → Start speaking → Question 1 → Question 2. |
| `packages/task-ui/src/open/WriteSequence.tsx` | Viết theo khung (60115, 60135, 60184; Spec 8.5): mỗi khung một câu đã viết trong sách, đọc hoặc gõ lại; câu được lưu cho mã sau. |
| `packages/task-ui/src/open/useLineMic.ts` | Mic nhỏ của biểu mẫu (Spec 8.5): nói để điền chữ vào một dòng, sửa được trước khi nộp. Cả thẻ dùng chung một bộ ghi âm |
| `packages/task-ui/src/order/OrderBatch.tsx` | Sắp xếp · theo nhãn (Spec 8.2; 60144, 60164): hàng ô vị trí + hàng nhãn đứng yên, nhiều dãy chung một Submit. |
| `packages/task-ui/src/order/model.ts` | Logic thuần của Sắp xếp · theo nhãn ở phía App (không có đáp án). Vị trí tính phẳng qua mọi dãy (placesOf). |
| `packages/task-ui/src/registry.ts` | Danh mục module dạng bài (Kế hoạch v2 bước 1.6): Task Form → module. Dạng chưa có trả null (App báo chat.later). |
| `packages/task-ui/src/repeat/ModelCard.tsx` | Card "Listen to the model" (Spec 8.4): thanh phát tự do, mỗi đơn vị một mốc; luôn nằm ngay trên card đang làm. |
| `packages/task-ui/src/repeat/ReadEntry.tsx` | Vùng đọc của bài Nói theo mẫu (Spec 8.4): mic 64px, điểm trần bên trái, nghe lại bên phải. Không có bước You said. |
| `packages/task-ui/src/repeat/RepeatSequence.tsx` | Nói theo mẫu (60124–60126; Spec 8.4): nghe mẫu, đọc từng từ, câu hoặc dòng trong sách, chấm phát âm. |
| `packages/task-ui/src/sequence/SentenceSequence.tsx` | Sắp xếp · mảnh từ (60163) và Trả lời ngắn · viết câu (60133, 60134, 60174): đọc hoặc gõ cả câu đã viết |
| `packages/task-ui/src/sequence/SequenceCard.tsx` | Card của khuôn Từng đơn vị (Spec 5.5, 6.2): một card cho cả bài, thanh ô trên đầu, sửa ngay trong card. |
| `packages/task-ui/src/sequence/SpeakEntry.tsx` | Cách nhập Speak (Spec 6.2, 11.1): chạm mic → đếm giây → chạm dừng → Converting… → ô You said sửa được. |
| `packages/task-ui/src/sequence/SpeakType.tsx` | Vùng nhập Speak/Type của khuôn Từng đơn vị (Spec 6.2): gõ rồi Submit, hoặc ghi âm → You said → That's right. |
| `packages/task-ui/src/sequence/model.ts` | Logic thuần của khuôn Từng đơn vị phía App (Spec 5.5, 6.2): ô trên thanh tiến độ, cách nhập. Không có đáp án. |
| `packages/task-ui/src/sequence/useEntryMode.ts` | Cách nhập Speak/Type của bài, nhớ lần chọn gần nhất theo dạng bài trên máy (Bộ tiêu chuẩn A3). |
| `packages/task-ui/src/sequence/useSequence.ts` | Luồng chung của khuôn Từng đơn vị (Spec 5.5, 6.2, 7.2): chấm từng đơn vị, sửa ngay trong card, bỏ qua, xem lại, kết thúc. |
| `packages/task-ui/src/types.ts` | Hợp đồng giữa App và module dạng bài (Kế hoạch v2 bước 1.6): mount(task, ctx) → onDone(kết thúc). |
| `packages/ui/src/Button.tsx` | Nút dùng chung theo bậc (Spec 5.2). |
| `packages/ui/src/Card.tsx` | Card và các mảnh dùng trong card (Bộ tiêu chuẩn A3): tiêu đề 40px, dòng trạng thái giữ chỗ, ô gợi ý. |
| `packages/ui/src/Cells.tsx` | Ô đáp án và dải kết quả (Bộ tiêu chuẩn A3, A7, D1): ô 44px, khóa dần lựa chọn sai. |
| `packages/ui/src/Chat.tsx` | Mảnh khung chat (Bộ tiêu chuẩn A2): bong bóng Coach và học sinh, chip 34px. |
| `packages/ui/src/Dialog.tsx` | Mảnh hiển thị lời nói và điểm trong card (Spec 5.5, 6.2, 8.4): cặp hội thoại, khối You said, điểm trần cạnh mic. |
| `packages/ui/src/ErrorBoundary.tsx` | Lưới chắn lỗi vẽ giao diện: thay màn hình trắng bằng màn báo lỗi của từng app. |
| `packages/ui/src/Input.tsx` | Vùng nhập dùng chung (Spec 5.2, 6.2): ô chữ 44px, bộ chuyển Speak/Type 32px, nút ghi âm 64px, ô You said. |
| `packages/ui/src/Keypad.tsx` | Keypad (Spec 4.1; Bộ tiêu chuẩn A2): 5 ô số + bàn phím là chính, hàng chip Lesson là phụ. |
| `packages/ui/src/Listen.tsx` | Thanh phát bài nghe tổng (Spec 5.4; Bộ tiêu chuẩn A3b) và mục Script ở card kết thúc. |
| `packages/ui/src/ListenButton.tsx` | Nút nghe ngắn 32px bên trái nội dung (Spec 5.2). Máy không có giọng đọc dùng được thì không hiện. |
| `packages/ui/src/Replay.tsx` | Nghe lại bản vừa thu, từ bộ nhớ máy (Spec 11.1). Không tự phát. |
| `packages/ui/src/Rich.tsx` | Hiện chữ chỉ cho phép <b>, không dùng innerHTML. |
| `packages/ui/src/Submit.tsx` | Nút Submit có nhắc "chưa điền đủ" (Spec 5.3): nút đổi nền cam, chữ ngắn trong 2,6 giây rồi trở lại. |
| `packages/ui/src/TextArea.tsx` | Ô nhiều dòng của đoạn văn và bài nói (Spec 8.5): tắt trợ giúp bàn phím như ô một dòng, đếm từ chỉ để nhắc. |
| `packages/ui/src/Writing.tsx` | Thành phần của bài mở (Spec 8.5; Bộ tiêu chuẩn D5): ô nhiều dòng có đếm từ, mic nhỏ 32px, dải tiêu chí, card nguồn. |
| `packages/ui/src/anchor.ts` | Bộ neo cuộn chung (Spec 4.2): mép dưới tin/card mới nhất luôn cách ô nhập 26px. |
| `packages/ui/src/audio.ts` | Giao diện bộ phát audio và bản GIẢ LẬP cho bài chưa có tệp (Spec 16.2): đồng hồ chạy theo độ dài bài, không phát tiếng. |
| `packages/ui/src/filePlayer.ts` | Bộ phát tệp audio thật (Spec 11.2), cùng giao diện với bộ giả lập. Tải cả tệp một lần rồi phát từ bộ nhớ máy, nên kéo tới |
| `packages/ui/src/icons.ts` | Icon dùng trong app: chỉ lấy từ Lucide qua tệp này (Spec 5.1, Bộ tiêu chuẩn A2b), nét 2px mặc định. |
| `packages/ui/src/index.ts` | Gói giao diện dùng chung: token, nút, icon, chữ có <b>, card, ô đáp án, chat, keypad, bộ neo, bài nghe. |
| `packages/ui/src/mic.ts` | Bộ ghi âm THẬT (Kế hoạch v2 12.3 bước 3.4): xin quyền lúc bấm, thu PCM qua AudioWorklet, trả WAV 16 kHz mono. |
| `packages/ui/src/pcm.ts` | Xử lý âm thanh thuần của bộ ghi âm: ghép khối, đổi tần số lấy mẫu, đóng gói WAV 16 kHz mono 16-bit. |
| `packages/ui/src/recorder.ts` | Giao diện bộ ghi âm và bản GIẢ LẬP. Bản thật: mic.ts. Bản giả lập không xin quyền micro, không thu tiếng; |
| `packages/ui/src/testClock.ts` | Đồng hồ giả cho test bộ phát audio giả lập (dùng chung cho các gói giao diện). |
| `packages/ui/src/tokens.ts` | Một nguồn token duy nhất (Kế hoạch v2 mục 7.1; Spec 5; Bộ tiêu chuẩn A7). |
| `packages/ui/src/voice.ts` | Giọng đọc có sẵn của máy (Q6 của GĐ3): đọc câu hỏi của Coach. Chỉ dùng giọng chạy trên máy (`localService`), vì một số |

## Công cụ (`tools/`)

| Tệp | Mô tả |
|---|---|
| `tools/account-create.ts` | Tạo tài khoản trong D1 CỤC BỘ (môi trường dev) — Kế hoạch v2 bước 1.4. Không chạm staging/production. |
| `tools/check-bundle-secrets.ts` | Chặn khi bản build App học sinh chứa đáp án (Kế hoạch v2 mục 6). Chạy sau `pnpm build`. |
| `tools/check-css-colors.mjs` | Màu chỉ khai báo trong packages/ui (Kế hoạch v2 mục 7.1): chặn mã màu hex trong CSS khác. |
| `tools/check-file-size.mjs` | Chặn tệp mã dài hơn 450 dòng (Kế hoạch v2 mục 6), trừ dữ liệu nạp và tệp sinh tự động. |
| `tools/codemap.ts` | Sinh `Tài liệu/docs/Bản đồ mã nguồn.md`: mỗi tệp mã một dòng, lấy câu chú thích đầu tệp. |
| `tools/content-check.ts` | Kiểm mọi tệp nội dung qua lược đồ và Spec 13.3 (Kế hoạch v2 mục 6: chặn khi có lỗi cấu trúc). |
| `tools/content-seed.ts` | Nạp tệp nội dung vào D1 CỤC BỘ (môi trường dev) — Kế hoạch v2 bước 0.7. |
| `tools/content-summary.ts` | Sinh bảng tóm tắt nội dung để chủ dự án duyệt (Kế hoạch v2 mục 9.2, 12.0 bước 0.5). |
| `tools/coverage-doc.ts` | Sinh `Tài liệu/docs/Ma trận phủ trường Task Form.md` (Spec 13.1c): mọi trường của lược đồ 14 Task Form so với ô trong |
| `tools/lib/bundleSecrets.ts` | Dò dấu hiệu lộ đáp án trong bản build. |
| `tools/lib/content.ts` | Đọc tệp nội dung trong content/. |
| `tools/lib/docfile.ts` | Ghi hoặc so tệp tài liệu sinh tự động. |
| `tools/lib/localD1.ts` | Chạy SQL vào D1 CỤC BỘ (môi trường dev) qua wrangler, gọi thẳng bằng Node (không qua shell). |
| `tools/lib/walk.mjs` | Duyệt tệp mã của kho (bỏ thư mục sinh ra và thư viện). |
| `tools/run-check.mjs` | `pnpm run check` (Mức 2, Kế hoạch v2 mục 6): chạy lần lượt mọi cổng chất lượng, dừng ở lỗi đầu tiên. |
| `tools/services.ts` | Xem và đổi nguồn dịch vụ, hạn mức mỗi học sinh mỗi ngày, trong D1 CỤC BỘ (môi trường dev), khi thử mà không muốn mở màn |
| `tools/texts-doc.ts` | Sinh `Tài liệu/docs/Danh mục chữ Task Form.md` từ packages/content (chữ mặc định lớp 1 và 2). |
