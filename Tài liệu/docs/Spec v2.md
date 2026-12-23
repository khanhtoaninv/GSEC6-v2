# GSEC — Đặc tả sản phẩm v2

**Global Success English Coach (GSEC-6)** · Hybrid Book + App + AI
**Phiên bản:** 2.0 (bản nháp để chủ dự án duyệt) · **Ngày:** 2026-12-16
**Thay thế:** `Spec.md` v1.1 (giữ làm tài liệu tham khảo lịch sử)
**Phạm vi:** Tiếng Anh 6, Unit 1 "My New School" (Lesson 1–8, 47 mã bài `60111`–`60186`); thiết kế để mở rộng sang lớp 7–9 và các Unit sau.
**Độc giả:** chủ dự án, Academic Team, người soạn bài, thiết kế UX/UI, lập trình, QA.

---

## 0. Cách đọc tài liệu này

**Căn cứ của v2** (theo thứ tự ưu tiên khi các nguồn mâu thuẫn):

1. Quyết định của chủ dự án trong phiên phác thảo 2026-12-15/16 (duyệt tay từng bài) — ghi trong `Phác thảo dạng gốc/Tiêu chuẩn tương tác và giao diện.md` (gọi tắt **Bộ tiêu chuẩn**).
2. Câu trả lời của chủ dự án trong bảng "Câu hỏi đặc tả GSEC6" (Claude Docs, 7 vòng).
3. Sách in `GSEC6-U1.pdf` (nguồn chính cho nội dung, mã bài, nhãn, thứ tự câu).
4. Spec v1.1 và các worksheet FINAL_V2 (chỉ còn là nguồn tham khảo cho trọng số, rubric, mastery ở những task còn khớp sách).

**Mức độ chắc chắn** dùng trong tài liệu:

| Nhãn | Nghĩa |
|---|---|
| **[Chốt]** | Chủ dự án đã đồng ý trực tiếp (trả lời hoặc duyệt tay bài mẫu). |
| **[Quyết định v2]** | Chủ dự án giao cho Claude tự quyết ("hãy tự quyết", "tự đề xuất"); cần được xác nhận khi duyệt v2. |
| **[Đề xuất]** | Thiết kế kỹ thuật hoặc vận hành do Claude đề xuất, chưa ai duyệt. |
| **[Giả định dữ liệu]** | Nội dung mẫu (đáp án, script, tranh) không có trong PDF; phải thay bằng dữ liệu thật trước khi phát hành. |
| **[Mở]** | Chưa quyết. |

**Quan hệ với phác thảo:** bản phác thảo HTML (`Phác thảo dạng gốc/`) là **bản mẫu hành vi và giao diện**, không phải mã nguồn sản phẩm. Khi Spec và phác thảo khác nhau, Spec v2 là chuẩn; chỗ nào v2 chưa nói chi tiết về giao diện (khoảng cách, màu, cỡ chữ, từng trạng thái) thì Bộ tiêu chuẩn và bản phác thảo là chuẩn.

---

## 1. Tóm tắt điều hành

GSEC là phần **bổ trợ** của sách Tiếng Anh 6 (Global Success): học sinh làm bài **trong sách**, rồi mở App, gõ **mã 5 số in trên sách**; App kiểm tra, gợi ý, chấm, cho học sinh nói chuyện với AI và báo kết quả cho giáo viên và phụ huynh. Sách và App là một thể thống nhất: học sinh cần App để làm bài, nộp bài, xem kết quả; App cần sách để học sinh tham chiếu mới làm được bài.

Quyết định lớn nhất của v2: **App được dựng theo module dạng bài**. Có 5 dạng gốc (Chọn, Sắp xếp, Trả lời ngắn, Nói theo mẫu, Sản phẩm mở), 2 khuôn luồng (Cả bài, Từng đơn vị) và 4 kiểu chấm (Khóa, Thang điểm, Rubric AI, Không chấm). Mỗi mã bài chỉ khai báo *nó thuộc dạng nào* và *nội dung riêng*; mỗi Lesson là tổ hợp các mã. Nội dung do **công cụ Admin** nhập, không viết cứng trong mã nguồn.

Bản dựng kế tiếp gồm: App học sinh (mobile web, giao diện chat với Coach ảo + keypad + card bài tập), tài khoản và lưu tiến độ, đủ 47 mã, ghi âm + chuyển giọng nói thành chữ + chấm phát âm + Gen AI (mỗi thứ có chế độ giả lập mặc định), mã báo cáo Lesson/Unit, trang Giáo viên, công cụ Admin, thông báo Zalo cho phụ huynh, khen thưởng nhẹ. Hạ tầng dự kiến: Cloudflare.

---

## 2. Quyết định đã chốt (bảng tra nhanh)

### 2.1. Sản phẩm và phạm vi

| # | Quyết định | Nhãn |
|---|---|---|
| D1 | Sách in `GSEC6-U1.pdf` là nguồn chính; ngữ liệu trích SGK đã có thỏa thuận bản quyền. | [Chốt] |
| D2 | Sách – mã – App quan hệ **1:1**: mỗi task trên sách có một mã 5 số; mỗi mã mở đúng một trang App. | [Chốt] |
| D3 | App **không thay sách**: không hiện lại đề; học sinh phải tham chiếu sách để làm. | [Chốt] |
| D4 | **Mọi đường vào đều qua keypad** nhập mã. Không có danh sách bài, không mở bài không cần mã, không có trang chủ kiểu quản lý. Mọi thông tin (bài đang dở, bước kế tiếp) đi qua hộp chat với Coach. "Về sách" chỉ để chọn GSEC6/7/8… (bản này chỉ có GSEC6). | [Chốt] **[Điều chỉnh 2026-12-17]** Bỏ nút "Về sách": khối GSEC của học sinh lấy theo lớp học (3.2a), không có màn chọn. |
| D5 | Mã bài `G UU L T` (lớp, Unit, Lesson, Task). Mã báo cáo: `G UU L 0` = báo cáo Lesson (60110), `G UU 0 0` = báo cáo Unit (60100). Trước mắt làm cho GSEC 6–9. | [Chốt] |
| D6 | Mã nào cũng mở được (miễn có tài khoản). Bài cần dữ liệu từ bài trước mà chưa có: dùng nội dung mẫu có nhãn "Demo notes" và Coach nhắc mã bài trước. | [Chốt] + [Quyết định v2] |
| D7 | Ôn tập/kiểm tra chỉ có khi **sách chỉ định** và khi đó có mã riêng in trên sách. | [Chốt] |
| D8 | App chủ yếu dùng trên điện thoại; chạy dạng **web app** (không cần kho ứng dụng). Khung tối đa ~480px. | [Chốt] |
| D9 | Không cần dùng được khi mất mạng. | [Quyết định v2] |
| D10 | **Admin tự tạo Task mới** từ một Task Form có sẵn (nút "+ Task" ở Kho Task), không chỉ sửa 47 mã có sẵn. 47 mã là dữ liệu mẫu ban đầu, không phải giới hạn. Task do Admin tạo là Task của App, **không gắn với sách in**: không có trang sách, không đối chiếu số câu với sách, không bị coi là dữ liệu giả định; vẫn qua mọi kiểm tra cấu trúc trước khi xuất bản (13.3). Học sinh vào bằng keypad như mọi mã. | **[Chốt 2026-12-17]** |

### 2.2. Người dùng và tài khoản

| # | Quyết định | Nhãn |
|---|---|---|
| U1 | Học sinh có **tài khoản riêng**, phải đăng nhập mới học. Học sinh học được độc lập với giáo viên; liên kết lớp bằng **mã lớp** giáo viên gửi; học sinh **chấp nhận** thì mới vào lớp (10.4a). | [Chốt] |
| U2 | **Admin tạo tài khoản.** Đăng nhập bằng username + mật khẩu hoặc email. Quên mật khẩu: **chỉ Admin đặt lại** mật khẩu tạm, học sinh đổi ở lần đăng nhập kế; giáo viên không sửa tài khoản; bản đầu không tự đặt lại qua email. | [Chốt] + [Chốt 2026-12-16] |
| U3 | Có **trang Giáo viên** (độc lập với trang học sinh): tạo lớp, gửi mã lớp hoặc lời mời (học sinh chấp nhận mới vào lớp, 10.4a), xem tiến độ và kết quả. Phụ huynh **không có trang riêng**; chỉ nhận thông báo Zalo. | [Chốt] |
| U4 | Thông báo Zalo gửi phụ huynh khi học sinh hoàn thành một Lesson (bản tin nhanh: kết quả + tiến độ tổng quan). Nằm trong bản dựng kế tiếp. | [Chốt] |

### 2.3. Hành vi chung (từ bộ tiêu chuẩn)

| # | Quyết định | Nhãn |
|---|---|---|
| B1 | **Card là nơi hiển thị sự thật** (đúng/sai, gợi ý, kết quả); **chat là nơi Coach nói chuyện** (một câu ngắn, bước kế tiếp). Chat không lặp lại điều card đã hiện. | [Chốt] |
| B2 | **Mở lại App thì làm tiếp được bài dở.** Phần đã nộp được giữ; chữ đang gõ mà chưa nộp thì mất. Coach hỏi Keep going / Start again (4.5). Đổi mã khi đang làm: Coach hỏi Keep going / Switch; Switch thì bỏ bài cũ. | [Chốt] **[Điều chỉnh 2026-12-22]** Bản trước: bài làm dở không lưu, bỏ giữa chừng thì làm lại từ đầu |
| B3 | **Không có nút Show answer ở bất kỳ bài nào.** Đáp án hoàn chỉnh chỉ có ở card kết thúc. Với bài chọn, lựa chọn đã sai bị khóa dần. Bài Nói/Mở có lối ra mềm (Move on, Keep my…). | [Chốt] — thay đề xuất "Show answer (Guided)" của câu 2.1 |
| B4 | **Không hiện lại câu hỏi** khi sửa lỗi; chỉ nhắc số câu và gợi ý. | [Chốt] (đề xuất 2.2, đã áp dụng trong phác thảo) |
| B5 | Học sinh **tự xác nhận**: App không tự điền, không tự nộp. Lời nói đổi thành chữ thì học sinh xác nhận "That's right" **rồi mới chấm** (✓ chỉ hiện sau xác nhận). | [Chốt] |
| B6 | Ngôn ngữ Coach: tiếng Anh ngắn, phù hợp cấp lớp 6; gợi ý lần 2 có nút **Tiếng Việt**; hướng dẫn mở bài có một dòng tiếng Việt nhỏ. | [Chốt] (đề xuất 2.7) |
| B7 | **Điểm số:** học sinh thấy kết quả theo kiểu chấm: bài có đáp án đóng hiện "x of y on the first try"; bài đọc theo mẫu hiện điểm từng đơn vị; **bài mở chỉ hiện nhãn** (Ready ✓ / Improved ✓ / Kept) **không hiện điểm số**. Giáo viên thấy trạng thái chi tiết và có thể quy ra số. | [Chốt] — điều chỉnh trả lời 2.4(a) theo quyết định duyệt tay bài mở |
| B8 | Khen thưởng: **có, nhưng không quan trọng**; làm nhẹ (xem mục 12). | [Chốt] |
| B9 | Mọi bài có nhiều cách nhập thì cho học sinh **đổi tại chỗ** (Speak ⇄ Type); lựa chọn được nhớ theo dạng bài. Nội dung là câu/đoạn thì có cả Speak và Type. | [Chốt] |
| B10 | Mỗi lần xong một task, Coach nhắc **mã kế tiếp** trong chat ("Ready for the next one? 60116"). Học sinh thắc mắc có thể hỏi Coach ngay trong chat. | [Chốt] |
| B11 | **Tên nhân vật AI là Coach** (không dùng Mentor): chữ hiển thị trong app học sinh và console, ô "Ask your Coach", "AI Coach", đường API `/api/coach`, khóa cấu hình `coach`. Dữ liệu cũ được chuyển bằng migration 0005. | [Chốt 2026-12-17] |

### 2.4. Công nghệ và vận hành

| # | Quyết định | Nhãn |
|---|---|---|
| T1 | Audio của sách do **thu giọng người thật, tải lên**. Lời Coach (hướng dẫn, trò chuyện) do **Gen AI** sinh theo tình huống. | [Chốt] |
| T2 | Ba nguồn cho âm thanh/AI trong bản dựng: **Tải lên · Gen AI · Giả lập (mặc định)**. Giả lập là mặc định cho đến khi hệ thống ổn, sau đó gỡ mặc định. Ghi âm và STT cũng có chế độ giả lập tương tự. | [Chốt] |
| T3 | Chấm phát âm **bằng công cụ chuyên dụng** (không suy từ transcript). Bản dựng kế tiếp có tích hợp, giả lập khi chưa có khóa dịch vụ. | [Chốt] (3.3a) + [Quyết định v2] |
| T4 | "AI" = **kết hợp**: bài có đáp án đóng chấm bằng quy tắc; AI chỉ dùng cho bài nói, bài viết, Study with AI và lời Coach. | [Chốt] (đề xuất 3.4c) |
| T5 | Lưu bản ghi âm **1 năm**. Chỉ giáo viên của lớp nghe được. | [Chốt] 1 năm + [Quyết định v2] quyền nghe |
| T6 | Hạ tầng dự kiến **Cloudflare** (cơ sở dữ liệu và hosting). Công nghệ khác do Claude đề xuất (mục 14). | [Chốt] |
| T7 | Nội dung sách đổi sau khi phát hành: **chỉ cập nhật nội dung trên App** (task có phiên bản), không đổi mã. | [Chốt] **[Điều chỉnh 2026-12-17]** Admin được đổi Task ID của mọi mã (kể cả đã xuất bản); hệ thống tự kiểm tra mã mới chưa có trong Kho Task, chuyển lượt làm và liên kết theo mã mới; Kho Task và học sinh thấy mã theo thứ tự Task ID. Chi tiết: Kế hoạch 9.9. |
| T8 | Bản dựng kế tiếp làm **tất cả**: Coach Gen AI, mã báo cáo Lesson/Unit, trang Giáo viên, công cụ Admin, chấm phát âm, Zalo, khen thưởng. | [Chốt] |

---

## 3. Cấu trúc sách, mã bài và nội dung

### 3.1. Mã bài

- **Mã bài** = 5 chữ số `G UU L T`: lớp (1 chữ số) · Unit (2) · Lesson (1) · Task (1). Ví dụ `60171` = lớp 6, Unit 01, Lesson 7, Task 1.
- **Mã báo cáo:** `60110` = báo cáo Lesson 1 của Unit 01; `60100` = báo cáo Unit 01 (mục 10). Task số `0` là chỗ dành riêng cho báo cáo; các mã có Task 1–9.
- **Giới hạn của định dạng** [Mở]: một chữ số cho lớp và cho Lesson, nên không mở rộng được cho lớp 10+ hoặc Lesson thứ 10. Chủ dự án quyết định trước mắt chỉ làm GSEC 6–9; khi cần mở rộng thì đổi định dạng mã (ví dụ thêm chữ số) — App phải tách phần *phân tích mã* thành một hàm duy nhất để đổi sau không ảnh hưởng nơi khác.
- **Số Task tối đa [Chốt 2026-12-17]:** định dạng hiện tại cho tối đa **9 Task mỗi Lesson** và **9 Lesson mỗi Unit**; chủ dự án xác nhận đủ dùng, chưa đổi định dạng mã. Task tự tạo mang mã `G UU L T` theo cùng quy tắc, Task 1–9 (Task 0 vẫn dành cho báo cáo). Khi cần vượt giới hạn thì đổi định dạng ở một chỗ (đã nêu ở mục Mở phía trên).
- **Nhập mã:** keypad hoặc ô "Ask your Coach…". Gõ 5 số hợp lệ thì mở bài. **Cũng nhận 3 số cuối** (Unit cuối + Lesson + Task) khi chỉ có một bài khớp trong Unit hiện tại; nhiều bài khớp thì hiện lựa chọn ghi rõ Unit; không khớp thì giữ nguyên danh sách chip Lesson, không báo lỗi (vì có thể đang gõ dở).

### 3.2. Unit 1 — 8 Lesson, 47 mã

| Lesson | Phần trên sách | Mã |
|---|---|---|
| 1 | Context & Vocabulary · Reading · Study with AI | 60111–60116 |
| 2 | Vocabulary · Pronunciation · Study with AI | 60121–60126 |
| 3 | Grammar · Writing · Study with AI | 60131–60136 |
| 4 | Everyday English · Speaking · Study with AI | 60141–60146 |
| 5 | Reading · Speaking · Study with AI | 60151–60155 |
| 6 | Listening · Writing · Study with AI | 60161–60166 |
| 7 | Language Review · Project · Study with AI | 60171–60176 |
| 8 | Read & Discover · Compare & Connect · Study with AI · Think & Act | 60181–60186 |

Bảng đầy đủ từng mã (dạng, khuôn, kiểu chấm, liên kết dữ liệu) ở **mục 9**.

### 3.2a. Cấu trúc nhiều khối và nhiều Unit **[Chốt 2026-12-17, điều chỉnh 2026-12-18]**

- App tổ chức nội dung theo **Khối GSEC (6–9) → Unit → Lesson → Task**. Task do Admin tạo (D10) thuộc một Lesson của một Unit của một khối; Unit 1 của khối 6 với 47 mã chỉ là phần có sẵn đầu tiên.
- **Unit** là thực thể riêng: khối, số Unit (1–99), **tên**, **ghi chú cho AI** (từ vựng và ngữ pháp của Unit, Admin nhập; để trống thì AI chỉ biết tên Unit). Lesson có tiêu đề riêng (đã có). **Khối, Unit và Lesson chỉ là thông tin đi kèm Task** [Chốt 2026-12-18, thay quyết định "tạo, xóa Unit và Lesson rỗng" của 2026-12-17]: tạo Task thì chọn thẳng Khối, Unit, Lesson ngay ở form "+ Task" (chính là các chữ số của Task ID), **không có thao tác tạo hay xóa Unit hoặc Lesson**. Unit hoặc Lesson chưa từng có thì tự có khi có Task đầu tiên và biến mất khỏi danh sách khi hết Task. Tên Unit, ghi chú cho AI và tiêu đề Lesson là thông tin **tùy chọn**, Admin sửa lúc nào cũng được; chưa nhập thì hiện "Unit N" / "Lesson N" và AI chỉ dựa trên khối và nội dung bài. Bộ chọn Khối và Unit ở Kho Task chỉ để lọc xem. Đổi Task ID sang khối hoặc Unit khác được tự do.
- **Lớp học thuộc một khối** (6–9). **Khối của học sinh** = khối của lớp học họ đã chấp nhận gần nhất; chưa vào lớp thì theo mã mở gần nhất, mặc định 6. Mã nào cũng mở được (D6); khối chỉ quyết định chip Lesson, mã kế tiếp, nhận 3 số cuối và báo cáo mặc định.
- **Mã kế tiếp** chỉ trong cùng Unit; hết Unit thì thông báo hoàn thành Unit. **Báo cáo Unit** (`G UU 0 0`) và **báo cáo Lesson** theo tên Unit và Lesson thật, không còn cố định "Unit 1".
- **AI** (Coach, lời sửa, chấm rubric) dựng lời nhắc từ khối, tên Unit và ghi chú cho AI; với Unit 1 khối 6 giữ nguyên nội dung hiện tại. Coach chỉ hỗ trợ nội dung Unit đang học.
- Mastery và trọng số vẫn chờ Academic Team (O3); Unit mới chưa có chỉ số này thì báo cáo bỏ phần đó. Định dạng mã không đổi (3.1): tối đa 9 Lesson mỗi Unit, 9 Task mỗi Lesson.

### 3.3. Liên kết dữ liệu giữa các mã

Một số mã lấy nội dung học sinh đã làm ở mã trước làm nguồn:

| Mã nguồn (lưu) | Mã nhận (dùng) | Hiển thị ở mã nhận |
|---|---|---|
| 60115 | 60116 | danh sách câu đánh số |
| 60135 | 60136 | danh sách câu đánh số |
| 60154 | 60155 | thẻ "nhãn: nội dung" |
| 60165 | 60166 | một đoạn văn |
| 60175 | 60176 | thẻ "nhãn: nội dung" (7 dòng) |
| 60184 | 60185 | danh sách câu đánh số |

Quy tắc: mã nhận dùng bản **đã lưu gần nhất** của học sinh đó; chưa có thì dùng **nội dung mẫu của task** với nhãn "Demo notes" (D6). Sửa lại mã nguồn sau này thì mã nhận dùng bản mới. Reset mã nguồn xóa bản đã lưu.

### 3.4. Nguyên tắc nội dung

- **Không hiện lại đề** (D3). Đề (đoạn đọc, tranh, bảng, câu hỏi, câu luyện đọc) nằm ở sách. App hiện *nhãn câu* (số, a/b/c, chữ cái tranh), gợi ý chữ, câu của học sinh và kết quả.
- Nhãn đáp án **không được tự lộ đáp án**: bài phát âm dùng nhãn a/b (học sinh xem ký hiệu âm trong sách), không in sẵn /ɑː/ /ʌ/ trong App.
- Câu luyện đọc của bài Nói theo mẫu (60124–60126) **không hiện trước** trên card làm bài ("Read word 1 from your book."); chỉ hiện ở phần kết quả.
- Đáp án hoàn chỉnh theo sách chỉ hiện ở **See details** của card kết thúc.
- 47 mã ban đầu còn giữ `source_ref` (trang sách, task) trong dữ liệu để truy nguồn, nhưng App **không hiện và không dùng** trường này **[Chốt 2026-12-18]**; ngữ liệu trích có thỏa thuận bản quyền (D1).

---

## 4. Trải nghiệm học sinh

### 4.1. Khung màn hình

- **Một màn hình duy nhất dạng chat.** Header (avatar Coach, tên, dòng trạng thái: đang làm bài thì hiện Unit, Lesson, mã và tên bài (tối đa hai dòng), ví dụ "Unit 1 · Lesson 1", "60111 · A special day" [Chốt 2026-12-23], nút mở keypad ở góc phải và **nút ☰ mở menu** cạnh đó [Chốt 2026-12-16]) · vùng chat cuộn · ô nhập "Ask your Coach…" với nút gửi. Coach bên trái, học sinh bên phải, cùng cỡ avatar.
- **Keypad:** 5 ô số và bàn phím là chính; hàng chip Lesson nhỏ (mã + dấu ✓ khi xong) là phụ; Open bật khi đủ 5 số hợp lệ (hiện tên bài). Chỉ mở trong chat khi học sinh bấm nút ở góc phải.
- **Bài tập hiện thành card** trong luồng chat (như phác thảo). Card là nơi làm bài; không có trang riêng.
- **Coach** nói tiếng Anh ngắn, một ý một lượt; sinh bằng Gen AI theo tình huống (mục 11.5) nhưng các câu cố định ở mốc chuẩn (mở bài, sau First try có câu sai, xong bài, đổi mã) dùng **mẫu có sẵn** để nhất quán và tiết kiệm lượt AI.
- **Hỏi Coach tự do:** học sinh gõ câu hỏi ngoài mã → Coach trả lời về cách làm bài/sách hoặc nhắc mã; không làm hộ bài. Phạm vi, giới hạn và nhật ký trao đổi ngoài bài: [Mở] (mục 16).

### 4.2. Quy tắc bố cục bắt buộc

- **Mép dưới tin/card mới nhất luôn dính hộp chat** (cách ô nhập khoảng cố định 26px); mọi phát sinh chiều cao đẩy lên trên, không đẩy xuống dưới. Triển khai bằng bộ neo chung (ResizeObserver; cuộn `instant`, không dùng cuộn mượt khi bù). Nếu học sinh đã cuộn lên đọc thì không kéo xuống. Card cao hơn màn hình thì không neo.
- **Dòng trạng thái** (Correct / Not yet) và **ô nhắc "chưa điền đủ"** không được làm card đổi chiều cao: chỗ cho dòng trạng thái được giữ sẵn; nhắc thiếu hiện **trên nút Submit** (xem 5.3).
- **Card sửa lỗi** biến mất khi xong; các card khác thu thành một dòng "✓ …" khi mở mã khác. Riêng card Từng đơn vị ở lại sau câu cuối (5.5).
- Không tự phát audio; không confetti cho mọi câu đúng.

### 4.3. Luồng một mã bài (tổng quát)

1. Học sinh nhập mã → Coach: "Mã · tên bài", một câu hướng dẫn tiếng Anh, một dòng tiếng Việt nhỏ.
2. Card làm bài (khuôn Cả bài hoặc Từng đơn vị, mục 6).
3. Chưa đạt → bậc thang sửa lỗi (mục 7.2).
4. Xong → card kết thúc: "xxxxx complete ✓", **Congratulations!** (bài không chấm: **Saved!**), dòng nhỏ theo kiểu chấm, **See details**, **Reset** (icon ở góc card).
5. Coach: "Ready for the next one? 6xxxx" + chip **Enter code** và mũi tên →.
6. Dữ liệu cần cho mã khác (3.3) được lưu ngay.

### 4.4. Đổi mã khi đang làm; làm lại

- Đang làm dở mà nhập mã khác: Coach hỏi, hai chip **Keep going / Switch**. Switch dừng audio, micro, hẹn giờ bài cũ; bài cũ bị bỏ, không làm tiếp được nữa (B2).
- Bài đã xong: đổi mã hoặc Reset **không hỏi**. Reset = làm lại từ đầu; kết quả mới ghi đè trạng thái hiện hành, **lịch sử các lần làm vẫn được giữ cho báo cáo** [Quyết định v2].

### 4.5. Bài đang dở và nhắc nhở

**[Chốt 2026-12-22]** App bị tải lại hoặc đóng giữa chừng thì lần mở sau làm tiếp được:

- Lúc mở App, nếu còn bài dở **đã nộp ít nhất một lần**, Coach hỏi bằng một câu tiếng Anh kèm dòng tiếng Việt, hai chip **Keep going / Start again**. App không tự mở bài. Chưa nộp gì thì không hỏi, vì không có gì để giữ.
- **Keep going:** vào lại đúng chỗ, gồm kết quả First try, các câu đã xong, gợi ý và câu trả lời gần nhất của câu đang sửa. Số lần thử và nhãn tính tiếp, không làm mới. Chữ đang gõ mà chưa nộp thì mất. Bài nghe đã nộp lượt đầu thì không bắt nghe lại.
- **Start again:** làm lại từ đầu, bỏ bài dở.
- Nhập mã khác thay vì chọn chip: mở mã đó luôn và bỏ bài dở. Nhập lại chính mã đang dở: Coach hỏi lại câu trên.
- Mỗi học sinh có nhiều nhất một bài dở, là bài mở gần nhất, làm tiếp được ở máy khác. Bài bị ẩn hoặc gỡ thì không hỏi. Bài được xuất bản bản mới thì bài dở vẫn theo bản cũ.
- Câu hỏi này thay cho lời nhắc về lớp học ở lần mở App đó. Đáp án vẫn chỉ có ở card kết thúc.

Coach có thể nhắc: bài chưa xong của Lesson (liệt kê mã), bài nguồn thiếu cho mã đang mở (D6), nhắc làm tiếp mã kế tiếp. Mọi nhắc đều trong chat.

---

## 5. Thư viện thành phần và quy chuẩn giao diện

Mỗi thành phần chỉ có **một** cách hiển thị. Chi tiết từng trạng thái, khoảng cách, màu nằm ở Bộ tiêu chuẩn (Phần A3 và bảng màu A7); mục này ghi những quy chuẩn ràng buộc khi dựng.

### 5.1. Phong cách

- Mobile-first, khung tối đa ~480px; trên máy tính và máy tính bảng (từ 600×600px) App nằm trong khung bo góc nổi trên nền hồng nhạt, cao tối đa 900px **[Chốt 2026-12-23]**; nền sáng; card bo góc ~18px; font dễ đọc; trạng thái luôn có chữ hoặc icon ngoài màu.
- **Màu tím** (thương hiệu #8B0450) dùng cho viền ô số, ô đang làm, tiêu đề và **nút chính của mỗi vùng** (Submit, Open, Sign in, That's right, Next, nút ghi âm 64px): nền tím, chữ trắng. Nút nghe nền hồng nhạt, viền hồng, icon tím; thanh phát phụ ở Script vẫn xám. Các nút khác (Keep it, Move on, Reset, nghe lại bản thu, mic nhỏ 32px) vẫn màu xám. Nền khung chat trắng ngả hồng `#FDF7FA`. Bong bóng học sinh và nút mở keypad nền hồng nhạt **[Chốt 2026-12-23, thay "nút hành động màu xám"]**. Xanh = đúng/hoàn thành; đỏ = lỗi; cam = cần chú ý.
- **Icon:** bộ Lucide (giấy phép ISC), nét 2px; không dùng emoji hay ký tự giả icon. Bảng icon ở Bộ tiêu chuẩn A2b.

### 5.2. Quy chuẩn nút (3 bậc) **[Chốt 2026-12-16]**

| Bậc | Cao | Dùng cho |
|---|---|---|
| **Chính** | 44px | Submit, Start, Save, Next; ô đáp án (a/b/c, T/F, A–C); ô số của bài sắp xếp; ô câu trên thanh tiến độ (kể cả ô 1 \| 2 của Study with AI); ô nhập chữ; nút play bài nghe |
| **Phụ** | 32px | Bộ chuyển Speak/Type; mic nhỏ ở từng ô dòng; nút nghe ngắn (tròn, chỉ icon loa, `aria-label="Listen"`); chip trong chat; nút Demo (chỉ phác thảo/Admin) |
| **Ghi âm** | 64px | Mic ghi âm chính (tròn; khi thu chuyển thành ô vuông có nhịp) |

- Nút nghe ngắn đặt **bên trái** nội dung cần nghe (câu hỏi, câu mẫu). Bài nghe dài dùng thanh phát (5.4).
- Ô nhập chữ cao 44px; hàng có mic nhỏ thì mic căn giữa theo chiều dọc.
- Nút Demo **không có trong bản học sinh**; chỉ hiện ở Admin view / bản demo **[Quyết định v2]**.

**Chuẩn nút máy tính cho trang Admin và Giáo viên [Chốt 2026-12-16]** (chuẩn riêng, cùng một bảng kiểu dùng chung `Phác thảo Admin/admin.css`):

| Bậc | Cao | Dùng cho |
|---|---|---|
| **Chính** | 36px | Mọi nút hành động, ô nhập, nút chuyển phân đoạn |
| **Phụ** | 28px (`sm`) | Nút trong dòng bảng và hàng dày (Sao chép mã, Bỏ khỏi lớp, ↑ ↓) |

- Phân vai: **nút chính** (`pri`) nền tím thương hiệu #8B0450, chữ trắng, mỗi vùng chỉ một nút; **nút thường** viền xám nền trắng; **nút ghost** không viền; **nút nguy hiểm** (xóa, hủy, bỏ khỏi lớp) chữ đỏ, luôn hỏi xác nhận khi không hoàn tác được. Nút bị khóa mờ 45%. Có viền focus tím cho bàn phím.
- Màu xanh dương của Admin và Giáo viên chỉ còn dùng cho liên kết, chip và mục đang chọn; không dùng cho nút.
- **Dòng bảng ở trang Admin [Chốt 2026-12-23]:** mỗi dòng một nút (Sửa hoặc Soạn), việc ít dùng nằm trong menu **⋯**; mục nguy hiểm trong menu chữ đỏ và vẫn hỏi lại. Chỉ nêu trạng thái **khác bình thường**, bằng nhãn cạnh tên; không có cột mà mọi dòng giống nhau.
- **Hộp hỏi [Chốt 2026-12-23]:** dùng hộp chung của console thay hộp của trình duyệt. Tiêu đề là việc, một câu nêu hậu quả, nút mang tên việc; Esc là không làm, tiêu điểm đầu ở nút an toàn. Riêng câu hỏi khi đóng thẻ trình duyệt vẫn là của trình duyệt.
- App học sinh giữ 44/32/64 ở trên (cảm ứng trên điện thoại); hai chuẩn dùng chung cách phân vai và quy tắc màu.
- Màn "Lớp học" của học sinh (`Phác thảo Vào lớp/`) theo chuẩn học sinh: nút phụ trong dòng 32px, nút chính 44px.

### 5.3. Nhắc "chưa điền đủ" **[Chốt 2026-12-16]**

Mọi bài nộp một lần nhắc **trên nút Submit**: nút đổi nền cam, chữ ngắn ("Answer all 6 items first" / "Fill all places first" / "Fill in every blank first" / "Fill in every line first") trong 2,6 giây rồi trả về "Submit"; ô còn trống viền cam. Không thêm dòng dưới card.

### 5.4. Thanh phát audio (bài nghe tổng) **[Chốt]**

| | Lượt 1 — nghe bắt buộc | Lượt 2 trở đi — nghe kỹ |
|---|---|---|
| Nút | Play ⇄ Stop. Stop giữa chừng = coi như chưa nghe: thanh về 0, Play lại phát từ đầu | Stop giữ vị trí, Play phát tiếp |
| Thanh | Chỉ chạy, **không kéo**, không mốc | **Kéo được**; mốc đoạn là gạch đứng mảnh (1px, cao 10px, xám mờ) kèm số nhỏ 12px ngay dưới, vùng chạm 26px; bấm mốc nghe riêng đoạn đó rồi dừng |
| Hoàn thành | Nghe hết mới hiện bảng đáp án | Không ảnh hưởng kết quả; không giới hạn số lần |

- Bài nghe tổng (60111, 60112, 60123, 60161, 60162, 60182, 60183): card **Listen** hiện trước, bảng đáp án sau khi nghe xong; card Listen ở lại (đi theo bước sửa) để nghe lại. Nghe **từng câu** (`itemAudio`) chỉ khi sách có audio riêng từng câu; hiện chưa mã nào dùng.
- Người soạn đánh dấu **đoạn** (`audio.segments`: nhãn, bắt đầu, kết thúc, chữ của đoạn) trong khối **Audio và script** của trình soạn từng mã (không có menu Audio riêng).
- Card kết thúc của bài nghe có mục **Script** (cùng cấp See details): thanh phát đơn giản + toàn văn chia đoạn, tô sáng chữ theo audio, **chạm chữ để nghe từ đó**. Script chỉ lộ ở cuối bài nên không vi phạm "không lộ đáp án".
- Admin view có nút "Skip audio (demo)".

### 5.5. Thanh tiến độ và xem lại (khuôn Từng đơn vị) **[Chốt]**

- Đầu mỗi card đơn vị là **thanh ô** (1 ô/câu, cao 44px): ✓ xanh = đúng ngay lần đầu; ✓ cam = đúng sau gợi ý; đỏ nhạt = lần thứ 4 trở đi; G/• xám = giữ bài/practise; viền hồng = đang làm; **nét đứt mờ và khóa** = chưa tới lượt.
- Câu **chưa tới lượt không bấm được**. Câu **đã xong bấm được để xem lại** (chỉ xem, không làm lại): hiện câu hỏi, câu trả lời cuối của học sinh và nhãn lượt. Không có nút Back; bấm ô khác để đổi, bấm lại ô đó hoặc ô đang làm để quay về. Đang ở bước sửa vẫn xem lại được câu trước. Đang ghi âm mà xem lại câu khác hoặc đổi sang Type thì bỏ lần ghi đó **[Chốt 2026-12-22]**.
- Bài hỏi–đáp và Study with AI xem lại theo kiểu **cặp hội thoại**: nhãn nhỏ "Coach" căn trái với chữ, vạch dọc dày 3px (hồng) bên trái; nhãn "You" căn phải với chữ, vạch dọc 3px (xám) bên phải; **không dùng bóng thoại** (tránh nhầm với khung chat chính).
- **Sau câu cuối:** card đơn vị **ở lại** trong chat (không biến mất, không thu thành một dòng) với tiêu đề "Your answers" **[Chốt 2026-12-22]** và dòng "Tap a number to look back at your answers."; card kết thúc hiện ngay bên dưới. Card chỉ thu gọn khi mở mã khác.

---

## 6. Hai khuôn luồng

### 6.1. Khuôn **Cả bài** (Batch)

Học sinh nhập hết rồi nộp một lần.

| Bước | Card | Ghi chú |
|---|---|---|
| 1 | **Card làm bài** ("Your answers" / "Your order") | Bảng chọn hoặc dãy ô; nút **Submit** (và Demo ở bản demo). Chưa đủ thì nhắc trên nút (5.3) |
| 2 | **First try** | Dải kết quả đứng yên: số câu, câu trả lời của học sinh, ✓/✗ |
| 3 | **Try again** — một card dùng chung | Tiêu đề là chỗ đang sửa ("Item 2 · 1 of 5"); chỉ đổi nội dung bên trong; bậc thang 7.2 |
| 4 | **Card kết thúc** | 4.3 |

Không có câu sai thì đi thẳng từ First try sang card kết thúc. Dùng cho: **Chọn**, **Sắp xếp theo nhãn**, **Trả lời ngắn điền chỗ trống**, **biểu mẫu nộp một lần** (60154, 60175).

### 6.2. Khuôn **Từng đơn vị** (Sequence)

Mỗi đơn vị (câu, dòng, từ, câu hỏi) một lượt: nhập → chấm → sửa ngay → sang đơn vị sau.

- **Một đơn vị = một card**, tiêu đề "Sentence 2" + "2/5"; đầu card là thanh ô (5.5); dưới là phần đề cố định (khung câu, câu hỏi — **câu hỏi thuộc card, không phải bóng của Coach**), bộ chuyển Speak/Type, vùng nhập, dòng trạng thái.
- Đúng: dòng trạng thái xanh, ô đổi dấu, khoảng 0,7 giây (1,2–1,6 giây ở bài nói) thì card kế thay chỗ.
- Chưa đạt: chính card chuyển sang trạng thái sửa (Hướng dẫn + "You said" + ô gợi ý + vùng nhập mới), **không mọc card mới**. Riêng bài dạng câu (60133, 60134, 60163, 60174): chỉ có ô gợi ý và vùng nhập, câu chưa đạt nằm sẵn trong ô để sửa tiếp, không có khối "You said" riêng **[Chốt 2026-12-22]**.
- Lời nói: ghi âm → ô **You said** sửa được (học sinh chỉnh nếu máy nghe sai) → **That's right** → mới chấm. "Again" (icon replay) thu lại.
- Dùng cho: Sắp xếp từng câu, Trả lời ngắn dạng câu, Nói theo mẫu, mọi Sản phẩm mở trừ biểu mẫu.

---

## 7. Bốn kiểu chấm và bậc thang sửa lỗi

### 7.1. Bốn kiểu chấm

| | **Khóa** | **Thang điểm** | **Rubric AI** | **Không chấm** |
|---|---|---|---|---|
| Đạt khi | Khớp một đáp án chấp nhận (`accept`) | Điểm ≥ ngưỡng `pass` (câu 70; chant 65) | AI không còn góp ý chính | Luôn đạt, chỉ ghi nhận |
| Trạng thái đạt | "✓ Correct" / "✓ Good answer" | "✓ 84/100" (số trần xanh bên trái nút mic) | "✓ Good sentence" / lời khen | — |
| Chưa đạt | "Not yet." | số điểm cam, "Not yet." | "One thing to check." | — |
| Lối ra | Không (gợi ý tiếp tục; lựa chọn sai bị khóa dần) | Lần 3: **Move on · practise later** | Từ lần 1: **Keep my sentence / talk / it** → "Kept, with a note" | — |
| Dòng nhỏ kết thúc | "Perfect — first try!" hoặc "3 of 5 on the first try" | "Average score 83/100" | "4 sentences saved for 60116" / chỉ nhãn | "Your choice is saved" (chữ lớn **Saved!**) |
| Nhãn từng câu (See details) | **1st try ✓** (xanh) · **2nd–3rd try ✓** (cam) · **4th try+** (đỏ nhạt) · **Kept / Practise later** (xám) | điểm /100 (+ "practise") | **Ready ✓ · Improved ✓ · Kept, with a note** (không điểm) | — |

Ghi chú:
- "Khóa mềm" (60145, 60146): kiểm tra từ khóa + câu đầy đủ ≥ số từ tối thiểu, nhận cách diễn đạt khác; dùng quy tắc, không cần AI.
- Số lượt = 1 + số lần sửa (cộng dồn ở bài nhiều bước). Dòng "x of y on the first try" chỉ đếm câu "1st try".
- **Nhãn dưới Rubric AI** do AI trả theo tiêu chí của task; hệ thống ghi **trạng thái từng tiêu chí** (đạt ngay / sau sửa / giữ) để làm báo cáo. Nếu cần quy ra số: (số dòng Ready + Improved) / tổng — chỉ dùng cho báo cáo, không hiện cho học sinh.
- Số từ của bài viết chỉ **nhắc**, không tính chưa đạt (60165: "38 words (the book asks for 40–50)").

### 7.2. Bậc thang sửa lỗi (khung chung) **[Chốt]**

Tối đa 3 lần cho mỗi chỗ sai. Mỗi lần: **Hướng dẫn → Ô gợi ý (số lần ở bên phải) → đường kẻ → vùng nhập → dòng trạng thái.**

- Lần 1: gợi ý tiếng Anh. Lần 2: gợi ý sâu hơn + nút **Tiếng Việt**. Lần 3: thêm **lối ra** (theo kiểu chấm).
- Bài gõ đáp án, từ lần 3: thêm dòng "Open your book and read this part again." + tiếng Việt.
- Ở bước sửa (một câu) **chạm là nộp**; ở card làm bài (nhiều câu) **chọn rồi Submit**.
- Sửa xong một chỗ thì sang chỗ kế, từ trái sang phải.
- Gợi ý do **người soạn** viết (3 bậc, chung cho cả bài hoặc riêng từng câu); với Rubric AI, gợi ý lần 1 lấy từ **góp ý của AI**, có thể bổ sung bởi người soạn.

### 7.3. Điều kiện hoàn thành và mastery

Ba khái niệm độc lập (kế thừa v1.1):

- **Completion (xong mã):** đã tới card kết thúc ít nhất một lần (kể cả Kept/Practise later).
- **Practice result:** kết quả theo kiểu chấm của mã.
- **Mastery:** đạt tiêu chí do Academic Team định cho Lesson. **[Mở/PENDING ACADEMIC]** — khung FINAL_V2 (≥80% item mới, ≥8/10…) được giữ làm tham chiếu; Lesson có task mới/đổi (L2, L3, L4, L7, L8) chờ Academic cấp lại trọng số và gate. Không code cứng công thức; lưu dữ liệu thô để tính sau.

---

## 8. Danh mục dạng bài (thẻ thiết kế)

Mỗi dạng một thẻ: **làm gì trên sách · App làm gì · cách nhập · cách kiểm tra · hỗ trợ khi sai · cần audio/tranh · bằng chứng lưu · dữ liệu người soạn nhập**. Mã chỉ khai báo thuộc dạng nào và nội dung riêng. Thiết kế dạng mới (Unit sau) = thêm một thẻ + một module; phần khung (A–C) không đổi.

### 8.1. Dạng 1 — **Chọn** (23 mã) · Cả bài · Khóa

| Mục | Nội dung |
|---|---|
| Trên sách | Chọn a/b/c, T/F, ghép chữ vào chỗ trống, nối. |
| Cách nhập | **Ma trận** (hàng = câu, cột = a/b/c hoặc T/F; ô tròn, chấm tím) · **Ngân hàng** (chạm ô trống rồi chọn chữ trong khung; `reuse` = số lần dùng; có thể có câu thừa; chữ đã dùng đủ số lần nền xám nhưng vẫn bấm được: chữ chuyển sang ô đang chọn, ô cũ thành trống **[Chốt 2026-12-22]**) · **Danh sách chọn** (60186). Hai cách thể hiện: *hộp* (dải ô số + nút) cho ngân hàng; *bảng* cho ma trận (60151 có chú thích dưới nhãn nên giữ bảng). Ô cao 44px. |
| Kiểm tra | Khớp khóa từng câu. |
| Khi sai | Chỉ câu sai vào Try again; gợi ý 3 bậc; lựa chọn đã sai bị khóa, loại trừ dần. Bài ghép 1–1 khóa chữ đã thuộc câu khác. |
| Audio/tranh | **Bài nghe tổng** (5.4) khi có audio. Tranh nằm ở sách; App không hiện tranh (gợi ý chỉ bằng chữ, trỏ vào chi tiết trong tranh). |
| Lưu | Lựa chọn lần đầu, số lần sửa từng câu, nhãn lượt. |
| Người soạn nhập | `layout`, `labels` (+`labelSub`), `bank`+`reuse`, `items[{n,key,h[3]}]`, `h` chung, `audio.segments`, `fullLines` (đáp án hoàn chỉnh theo câu). |
| Biến thể | **Think & Act** (60186): dạng riêng **Chọn không khóa** (không có đáp án đúng; không còn cờ `noKey` **[Chốt 2026-12-17]**), `allowOther`, chỉ ghi nhận lựa chọn, **Saved!**. **Không** nhắc lại sau một tuần [Quyết định v2: bỏ ở bản này; để Coach nhắc tùy chọn sau]. |
| Nguyên tắc | Nhãn đáp án không tự lộ đáp án (3.4). |

### 8.2. Dạng 2 — **Sắp xếp** (3 mã)

| Mục | **Theo nhãn** (60164, 60144) | **Từng câu / mảnh từ** (60163) |
|---|---|---|
| Khuôn · chấm | Cả bài · Khóa | Từng đơn vị · Khóa |
| Cách nhập | Dãy ô vị trí + hàng ô số cố định (vị trí và kích thước không đổi; số đã đúng thì khóa). Ở card làm bài, nhãn đã dùng nền xám nhưng vẫn bấm được: nhãn chuyển sang ô đang chọn, ô cũ thành trống **[Chốt 2026-12-22]**. Câu cố định (câu 4 ở 60164) là ô xám. Nhiều dãy trong một bài (`groups[]`, 60144: Conversation A, B), mỗi dãy một hàng ô, một Submit. | Speak / Type: học sinh đọc/gõ câu đã sắp xếp trong sách (bỏ chế độ Tap). |
| Khi sai | Gợi ý theo **vị trí**; tên dãy ghi ở tiêu đề sửa ("Conversation A · Place 2"). | Gợi ý theo câu; `bare` (chỉ vùng nhập, không You said cũ). |
| Người soạn nhập | `labels`, `key`, `fixedFirst`, `sentences`, gợi ý theo vị trí, `groups[]` | `items[{key,pieces,accept,why,h}]` |
| Đáp án hoàn chỉnh | "Order 4 – 2 – 5 – 1 – 3" + câu theo đúng thứ tự | câu đúng |

### 8.3. Dạng 3 — **Trả lời ngắn có đáp án** (4 mã) — 60131, 60133, 60134, 60174

| Mục | **Điền chỗ trống** (60131) | **Câu** (60133, 60134, 60174) |
|---|---|---|
| Khuôn · chấm | Cả bài · Khóa | Từng đơn vị · Khóa (nhiều đáp án) |
| Cách nhập | Ô gõ ngắn (1–2 chỗ/câu); giữ **gõ** vì đáp án một từ, mic hay nghe nhầm. Enter sang ô kế, ở ô cuối chỉ đóng bàn phím, không tự nộp **[Chốt 2026-12-22]**. | Speak / Type: học sinh đọc/gõ **cả câu** đã viết trong sách. Ở ô gõ câu và ô You said, Enter là gửi (áp dụng cả 60163) **[Chốt 2026-12-22]**. |
| Kiểm tra | `accept[]`: ("don't study" = "do not study"), không phân biệt hoa thường, bỏ dấu câu cuối. | `accept[]` nhiều cách đúng (vị trí trạng từ, "He …" / "Minh …"); chính tả, dấu câu kiểm tra trên sách (STT không phải bằng chứng chữ viết). |
| Khi sai | Gợi ý 3 bậc; ô gõ + Submit ở bước sửa. | Dải kết quả ở đầu card; sửa trong card; `bare` (chỉ vùng nhập). |
| Người soạn nhập | `items[{n,accept[],blanks,h}]`, `fullLines` | `items[{n,accept[],demoSay,why,h}]` |

### 8.4. Dạng 4 — **Nói theo mẫu** (3 mã: 60124 từ, 60125 câu, 60126 dòng chant)

| Mục | Nội dung |
|---|---|
| Khuôn · chấm | Từng đơn vị · **Thang điểm**. Ngưỡng đạt đặt ở **Task Form** (mặc định: đọc từ 70, đọc câu 70, đọc chant 65, theo tên đơn vị Word, Sentence, Line), từng bài ghi đè được **[Chốt 2026-12-17, thay ngưỡng `pass` trong Cấu hình]**; hai ngưỡng 70 và 65 có thể thống nhất [Mở] |
| Trên sách | Nghe mẫu rồi đọc to từ/câu/dòng; trọng tâm âm /ɑː/ và /ʌ/. |
| App | Card **"Listen to the model"** riêng (thanh phát, mỗi đơn vị một mốc, nghe tự do) luôn nằm ngay trên card đang làm. **Card làm bài không hiện chữ luyện đọc**: "Read word 3 from your book." + "Focus on /ɑː/ and /ʌ/." |
| Nhập | Nút mic tròn 64px; sau khi thu: số điểm trần bên trái mic (xanh khi đạt, cam khi chưa), nút nghe lại bản thu bên phải; dòng trạng thái không lặp số điểm. Không cần bước "I heard…" vì chấm phát âm so với mẫu. |
| Khi sai | Gợi ý 1 = **mẹo âm** (của người soạn, có thể nêu từ yếu); 2 = nói chậm từng từ + tiếng Việt; 3 = **Move on · practise later**. |
| Chấm | Công cụ chấm phát âm chuyên dụng (T3), so với audio mẫu; **không suy điểm phát âm từ transcript**. Bản giả lập dùng `demo[{score,weak,tip}]`. |
| Chant (60126) | Chấm từng dòng cùng khuôn; nhịp là phần cộng thêm [Mở] — nếu công cụ chấm chưa hỗ trợ chant thì chỉ ghi nhận hoàn thành (đề xuất 6.4). |
| Người soạn nhập | `units[{text,focus[],vi,audio}]`, `unitName`, `focusLabel`, `sounds`, `pass`, mẹo âm, audio mẫu. |
| Kết thúc | "Average score x/100"; See details: chữ mẫu + điểm từng đơn vị. |

### 8.5. Dạng 5 — **Sản phẩm mở** (14 mã) · Rubric AI (trừ hỏi–đáp: Khóa mềm)

Không có đáp án duy nhất; AI nhận xét theo tiêu chí. Màn hình học sinh **chỉ hiện nhãn**, không điểm (B7). Mọi biến thể có lối ra **Keep my …** từ lần 1 (góp ý của AI chỉ là đề xuất).

| Biến thể | Mã | Khuôn | Nhập | Ghi chú |
|---|---|---|---|---|
| **Viết theo khung** | 60115, 60135, 60184 | Từng đơn vị (mỗi khung một card) | Speak/Type: đọc hoặc gõ câu đã viết trong sách | Kiểm tra ngữ pháp và nghĩa; chính tả kiểm tra trên sách. Lưu câu cho mã sau (`saveFor`). |
| **Biểu mẫu** | 60154, 60175 | Cả bài (nộp một lần) | Mỗi dòng một ô + **mic nhỏ** (điền chữ vào ô, sửa được); dòng lựa chọn là hàng nút | 60154: dòng 1 chọn trường; dòng "fact" phải khớp chi tiết **đúng trường đã chọn** (kho `schools[].facts`); dòng "activity" chỉ nhắc nhẹ. 60175: `count:3` đếm số mục; Word Help của sách chỉ là gợi ý. |
| **Đoạn văn có checklist** | 60165 | Từng đơn vị, một đơn vị | Speak (đọc đoạn + xác nhận) / Type (nhiều dòng, đếm từ) | Dải **tiêu chí** thay dải câu (✓ có, • thiếu). Số từ chỉ nhắc. |
| **Hỏi–đáp theo thẻ** | 60145 | Từng đơn vị, Khóa mềm | Speak/Type | AI hỏi (chữ + Listen); học sinh trả lời theo thẻ Nam; đạt thì hiện bong bóng **You** rồi sang câu sau; bỏ cuộc (lần 3) thì hiện **Example answer** (vàng) và đi tiếp. |
| **Học sinh hỏi AI** | 60146 | Từng đơn vị, Khóa mềm | Speak/Type câu hỏi | Chấm **câu hỏi** (từ để hỏi, ≥ 4 từ, đúng từ khóa của trường hồ sơ); AI trả lời **bằng chữ** từ thư viện `fields[].answer`; học sinh tự ghi vào sách rồi **Next question / Finish**. Bỏ cuộc: **Example question** (vàng). |
| **Study with AI (talk)** | 60116, 60136, 60155, 60166, 60176, 60185 | Từng đơn vị, 2 đơn vị: **Question 1** (nói 30–45s) · **Question 2** (câu hỏi thêm 5–15s) | Ghi âm → You said → That's right | Card nguồn hiện bài đã lưu (3.3). Câu hỏi nằm **trong card** (nút nghe tròn bên trái câu). Nhãn theo 4 tiêu chí: ý chính · ngôn ngữ · phát âm · trả lời câu hỏi thêm. **Một khuôn chung** cho mọi Study with AI (60166 là bài **nói**, không phải sửa bài viết). Nói lại: tùy chọn; giữ bản tốt nhất. |

**Quy tắc chọn cách nhập:** nội dung học sinh viết trong sách là câu/đoạn → có Speak **và** Type; chỉ khi ô là một lựa chọn thì là nút bấm. Cách nhập mặc định mỗi dạng cố định trong danh mục nhưng học sinh **đổi được** tại chỗ (B9) [Quyết định v2: trả lời câu 7.4 theo phương án "mỗi dạng có mặc định, học sinh đổi được"].

**Lượt Study with AI — phản hồi của AI (khuôn chung):** một điều làm tốt + tối đa 1–2 điểm cần sửa (60145/60146: tối đa 1; 60155: tối đa 2; 60176: 1 điều tốt + 1 điều sửa) → câu hỏi thêm cố định của task → học sinh có thể nói lại.

---

## 9. Danh mục 47 mã

Cột **Dữ liệu** ghi chỗ dữ liệu mẫu cần thay bằng dữ liệu thật. Tên bài là tên làm việc trong phác thảo (sẽ thay bằng tiêu đề trên sách khi nhập qua Admin). "Audio" = bài có audio của sách (thu thật, tải lên) hoặc câu mẫu để nghe.

| Mã | Tên làm việc | Dạng | Hình thức | Khuôn | Chấm | Audio | Liên kết | Dữ liệu |
|---|---|---|---|---|---|---|---|---|
| 60111 | Listen and read: A Special Day | Chọn | ma trận a/b/c | Cả bài | Khóa | có |  |  |
| 60112 | Listen and match words with pictures | Chọn | ngân hàng | Cả bài | Khóa | có |  | đáp án tranh–từ giả định |
| 60113 | School things – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  |  |
| 60114 | Nam's first day – True / False | Chọn | ma trận T/F | Cả bài | Khóa |  |  |  |
| 60115 | Complete the sentences about you | Sản phẩm mở | viết theo khung | Từng đơn vị | Rubric AI |  | lưu cho 60116 |  |
| 60116 | Study with AI: talk about your school | Sản phẩm mở | nói với AI | Từng đơn vị | Rubric AI |  | nhận từ 60115 |  |
| 60121 | Lan's notes: play, do, have, study | Chọn | ngân hàng (dùng 2 lần) | Cả bài | Khóa |  |  |  |
| 60122 | Activities – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  |  |
| 60123 | Listen and choose the sound: a or b | Chọn | ma trận a/b | Cả bài | Khóa | có |  | ký hiệu âm a/b giả định |
| 60124 | Listen and repeat each word | Nói theo mẫu | đọc theo mẫu (Word) | Từng đơn vị | Thang điểm | có (mẫu) |  |  |
| 60125 | Read each sentence aloud | Nói theo mẫu | đọc theo mẫu (Sentence) | Từng đơn vị | Thang điểm | có (mẫu) |  |  |
| 60126 | After School Chant | Nói theo mẫu | đọc theo mẫu (Line) | Từng đơn vị | Thang điểm | có (mẫu) |  |  |
| 60131 | Present simple – verb forms | Trả lời ngắn | điền chỗ trống | Cả bài | Khóa |  |  |  |
| 60132 | Present simple – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  |  |
| 60133 | Write again with the adverb | Trả lời ngắn | câu (nói/gõ) | Từng đơn vị | Khóa |  |  |  |
| 60134 | Minh's chart – frequency adverbs | Trả lời ngắn | câu (nói/gõ) | Từng đơn vị | Khóa |  |  | biểu đồ Minh giả định |
| 60135 | Write four true sentences about your week | Sản phẩm mở | viết theo khung | Từng đơn vị | Rubric AI |  | lưu cho 60136 | nội dung mẫu |
| 60136 | Study with AI: talk about your school week | Sản phẩm mở | nói với AI | Từng đơn vị | Rubric AI |  | nhận từ 60135 | nội dung mẫu |
| 60141 | Complete the dialogue (a–d) | Chọn | ngân hàng | Cả bài | Khóa |  |  | thứ tự (2)–(4) giả định |
| 60142 | Everyday English – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  |  |
| 60143 | Complete the conversations (a–h) | Chọn | ngân hàng | Cả bài | Khóa |  |  |  |
| 60144 | Order two conversations | Sắp xếp | nhãn, 2 dãy | Cả bài | Khóa |  |  | thứ tự hội thoại suy từ chữ trích |
| 60145 | Answer the AI Coach using Nam's card | Sản phẩm mở | hỏi–đáp theo thẻ | Từng đơn vị | Khóa mềm |  |  | theo thẻ Nam trong sách |
| 60146 | Study with AI: ask about a friend | Sản phẩm mở | học sinh hỏi AI | Từng đơn vị | Khóa mềm |  |  | hồ sơ bạn và câu trả lời AI tự soạn |
| 60151 | Match schools with summaries | Chọn | ma trận A/B/C | Cả bài | Khóa |  |  |  |
| 60152 | School profiles – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  |  |
| 60153 | Complete the conversation (one extra) | Chọn | ngân hàng | Cả bài | Khóa |  |  |  |
| 60154 | Speaking plan – short notes | Sản phẩm mở | biểu mẫu | Cả bài | Rubric AI |  | lưu cho 60155 |  |
| 60155 | Study with AI: talk about the school you choose | Sản phẩm mở | nói với AI | Từng đơn vị | Rubric AI |  | nhận từ 60154 |  |
| 60161 | Listen to Emily – True / False | Chọn | ma trận T/F | Cả bài | Khóa | có |  | script nghe tự soạn |
| 60162 | Listen again – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa | có |  | script nghe tự soạn |
| 60163 | Put the words in order | Sắp xếp | mảnh từ | Từng đơn vị | Khóa |  |  |  |
| 60164 | Order the sentences into a paragraph | Sắp xếp | nhãn | Cả bài | Khóa |  |  |  |
| 60165 | Write 40–50 words about your school | Sản phẩm mở | đoạn văn có checklist | Từng đơn vị | Rubric AI |  | lưu cho 60166 |  |
| 60166 | Study with AI: talk about your school | Sản phẩm mở | nói với AI | Từng đơn vị | Rubric AI |  | nhận từ 60165 |  |
| 60171 | Complete the text (word box) | Chọn | ngân hàng | Cả bài | Khóa |  |  |  |
| 60172 | Look at the pictures – choose | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  | đáp án theo tranh giả định |
| 60173 | Language review – choose the best answer | Chọn | ma trận a/b/c | Cả bài | Khóa |  |  |  |
| 60174 | Find and correct the mistake | Trả lời ngắn | câu (nói/gõ) | Từng đơn vị | Khóa |  |  |  |
| 60175 | Dream School Card | Sản phẩm mở | biểu mẫu | Cả bài | Rubric AI |  | lưu cho 60176 |  |
| 60176 | Study with AI: talk about your dream school | Sản phẩm mở | nói với AI | Từng đơn vị | Rubric AI |  | nhận từ 60175 |  |
| 60181 | Look and match A–C with 1–3 | Chọn | ma trận A/B/C | Cả bài | Khóa |  |  | đáp án theo tranh giả định |
| 60182 | Listen and read: A School Day with Haruto | Chọn | ma trận a/b/c | Cả bài | Khóa | có |  |  |
| 60183 | Listen to Haruto – choose A, B or C | Chọn | ma trận A/B/C | Cả bài | Khóa | có |  | script nghe tự soạn |
| 60184 | Write five true sentences about your day | Sản phẩm mở | viết theo khung | Từng đơn vị | Rubric AI |  | lưu cho 60185 | nội dung mẫu |
| 60185 | Study with AI: talk about your school day | Sản phẩm mở | nói với AI | Từng đơn vị | Rubric AI |  | nhận từ 60184 | nội dung mẫu |
| 60186 | Think & Act: choose one good thing | Chọn | danh sách chọn | Cả bài | Không chấm |  |  |  |

**Ghi chú:**
- 60186 (Think & Act) là Chọn nhưng **Không chấm** (chỉ ghi nhận).
- Số mã theo dạng: Chọn 23 · Sắp xếp 3 · Trả lời ngắn 4 · Nói theo mẫu 3 · Sản phẩm mở 14 = 47.
- Mã báo cáo (60110, 60120, …, 60180, 60100) là mã **hệ thống**, không nằm trong 47 mã bài (mục 10).
- Dữ liệu của sách còn thiếu hoặc là giả định được liệt kê ở mục 16.2.

---

## 10. Kết quả, báo cáo, hoàn thành Lesson, thông báo phụ huynh

### 10.1. Dữ liệu ghi cho mỗi mã học sinh làm

Mỗi lần làm một mã (attempt) lưu: mã + **phiên bản task**, thời điểm, thiết bị; lần trả lời đầu và các lần sửa của từng đơn vị; số lượt; nhãn (1st try / 2nd try / … / Kept / Practise later); gợi ý đã dùng (hint 1, hint 2, Tiếng Việt); chế độ nhập (Speak/Type); transcript đã xác nhận (bài nói); điểm phát âm (nếu có); nhãn rubric từng tiêu chí; bản ghi âm (T5); nội dung đã lưu cho mã khác (3.3); trạng thái hoàn thành. Lần STT bị loại bỏ hoặc lỗi thu **không phải lần làm học thuật**.

### 10.2. "Hoàn thành Lesson" **[Chốt 2026-12-16]**

Một Lesson được coi là **hoàn thành** khi học sinh đã **tới card kết thúc ít nhất một lần ở mọi mã của Lesson** (Kept / Practise later vẫn tính là đã làm). Hoàn thành **không** đòi đạt điểm; mức đạt được báo cáo riêng (mastery, mục 7.3). Lesson 8 tính cả 60186. Task không bắt buộc (nếu sách đánh dấu) do Admin cờ `optional`.

### 10.3. Mã báo cáo

- Học sinh nhập `60110` (Lesson 1), `60120`, … `60180` → Coach trả **báo cáo Lesson** dạng card; nhập `60100` → **báo cáo Unit**.
- **Nội dung báo cáo** [Quyết định v2 — bản nháp, chi tiết bàn sau theo ghi chú của chủ dự án]: tiến độ (mã đã xong/chưa), kết quả mỗi mã theo nhãn/điểm (như See details), điểm mạnh (nhóm kỹ năng làm tốt), phần cần ôn (các mã có nhiều lượt, Kept, Practise later), gợi ý mã nên làm lại. Học sinh thấy bản học sinh (khích lệ, không so sánh); giáo viên thấy bản đầy đủ ở trang Giáo viên.
- **Ôn tập/mastery:** các hoạt động ôn câu yếu trong phác thảo cũ (WS2 T6, WS3 T6) **không có trên sách** nên **không phải mã bài**. **[Chốt 2026-12-16] Bỏ hẳn Review**: không dựng, không đưa vào báo cáo Lesson. Mastery vẫn chờ Academic Team cấp trọng số. Nếu sách sau này chỉ định ôn tập thì có mã riêng in trên sách (D7).
- Bốn file cũ không có mã (WS2 T5 viết câu→STT, WS2 T6, WS4 T3 đọc hội thoại, WS4 T4 role-play): **không dựng** thành mã bài; WS2 T6/WS3 T6 bỏ cùng Review; ý role-play đã nằm trong 60145/60146.

### 10.4. Trang Giáo viên **[Chốt] + [Quyết định v2]**

Độc lập với trang học sinh; chủ yếu xem kết quả. Tối thiểu: đăng nhập giáo viên; **tạo lớp** và **mã lớp**, **gửi mã lớp cho học sinh** (xem 10.4a); **tiến độ lớp** (bảng học sinh × mã: chưa làm / đã làm / nhãn); **câu sai nhiều theo mã**; xem **chi tiết một học sinh** (các lần làm, transcript, nghe lại bản ghi âm của lớp mình); xem báo cáo Lesson/Unit; xuất CSV. Giáo viên **không** sửa kết quả. Giáo viên chỉ thấy học sinh trong lớp của mình.

### 10.4a. Luồng vào lớp **[Chốt 2026-12-16]**

1. Giáo viên **tạo lớp**; hệ thống sinh **mã lớp** (6 ký tự).
2. Giáo viên **gửi mã lớp cho học sinh** (sao chép mã, hoặc tin nhắn mẫu), hoặc gửi **lời mời tới username** có sẵn.
3. Học sinh nhập mã lớp trong App (hoặc mở lời mời) và bấm **Chấp nhận**; **chỉ khi chấp nhận mới vào lớp**.
4. Giáo viên **không tự thêm** học sinh vào lớp. Giáo viên thấy danh sách **lời mời đang chờ**, có thể **hủy lời mời**.
5. Học sinh rời hoặc bị bỏ khỏi lớp: **kết quả vẫn giữ** trên tài khoản học sinh; giáo viên mất quyền xem. Giáo viên chỉ thấy học sinh **đã chấp nhận** vào lớp mình.
6. Học sinh chưa có tài khoản: nhờ Admin tạo (tài khoản do Admin tạo, U1).
6a. **Khối của lớp [Chốt 2026-12-17]:** giáo viên chọn khối 6–9 khi tạo lớp (lớp có sẵn mặc định 6); báo cáo của lớp có bộ chọn Unit, mặc định Unit mới nhất có Task đã xuất bản.
7. **Màn "Lớp học" trong App học sinh** [Đề xuất, đã phác thảo `Phác thảo Vào lớp/`]: (a) **Lời mời đang chờ** với Chấp nhận / Từ chối; (b) **Nhập mã lớp** 6 ô (dán được), tìm lớp, hiện **thẻ xem trước** (lớp, giáo viên, sĩ số) và nói rõ giáo viên sẽ xem gì (kết quả, bản chép lời, ghi âm, tiến độ; không sửa được), rồi **Chấp nhận vào lớp** hoặc **Không phải lớp của em**; (c) **Lớp của em** với **Rời lớp** (hộp xác nhận: kết quả vẫn giữ, giáo viên mất quyền xem, muốn vào lại cần mã hoặc lời mời mới); (d) lỗi: mã không tìm thấy, đã ở lớp này; (e) Coach nhắc một câu khi chưa vào lớp nào, không chặn việc học. Một học sinh có thể ở nhiều lớp. **[Chốt 2026-12-16]** Lối vào: mục **"Lớp học"** trong menu của App (menu mở bằng **nút ☰ riêng ở header, cạnh nút keypad**; menu gồm Lớp học, Báo lỗi, Đăng xuất); có **lời mời chờ** thì nút ☰ hiện chấm báo, và Coach gợi ý bằng một chip "Xem lời mời" trong chat; khi chưa vào lớp nào, Coach nhắc một lần mỗi phiên, không chặn việc học. Giới hạn nhập sai: **5 lần sai thì khóa nhập mã 15 phút** (vẫn nhận lời mời theo username); đếm theo tài khoản, ghi nhật ký.

Phác thảo giao diện: `Phác thảo Giáo viên/` (5 màn: Lớp của tôi, Tiến độ lớp, Câu sai nhiều, Chi tiết học sinh, Báo cáo Lesson/Unit) và `Phác thảo Vào lớp/` (phía học sinh).

### 10.5. Thông báo Zalo cho phụ huynh **[Chốt] + [Đề xuất]**

- Gửi khi học sinh **hoàn thành một Lesson** (10.2): bản tin ngắn gồm tên học sinh, Lesson, tiến độ tổng quan, 1–2 điểm nổi bật theo nhãn/điểm thân thiện.
- Cần: **Zalo Official Account**, mẫu tin được Zalo duyệt (ZNS), số điện thoại phụ huynh (Admin nhập khi tạo tài khoản), **sự đồng ý nhận tin** của phụ huynh (lưu thời điểm và bằng chứng).
- Hàng đợi gửi có thử lại; lỗi gửi ghi nhật ký; phụ huynh hủy nhận tin được. Bản dựng kế tiếp có sẵn tích hợp; chạy thật khi OA và mẫu tin được duyệt (trước đó chế độ giả lập: ghi nhật ký thay vì gửi).

---

## 11. Audio, ghi âm, STT, chấm phát âm và AI

### 11.1. Nguyên tắc chung

- Mỗi khả năng có **ba nguồn** (T2): **Tải lên** (audio thật), **Gen AI**, **Giả lập (mặc định)**. Admin cấu hình theo từng task hoặc toàn hệ thống; gỡ chế độ mặc định giả lập khi sẵn sàng.
- Ghi âm chỉ khi học sinh **chủ động bấm** và có quyền micro; có stop, nghe lại, thu lại; xử lý từ chối quyền và lỗi mạng bằng thông báo rõ.
- Không tự phát audio.

### 11.2. Audio của sách **[Chốt]**

Thu giọng người thật, **tải lên** qua Admin (mục 13) kèm script chia đoạn (`audio.segments`). Bản giả lập dùng giọng trình duyệt đọc script. Script trong phác thảo cho 60161/60162/60183 là **giả định** (16.2).

### 11.3. Chuyển giọng nói thành chữ (STT)

- STT là công cụ **ghi lại nội dung**, không phải công cụ chấm phát âm. Luôn hiện transcript trong **ô sửa được** (You said); học sinh xác nhận rồi mới chấm. STT nghe sai thì thu lại — **không tính là lỗi ngôn ngữ**.
- Không đủ bằng chứng thì ghi "chưa đánh giá", không chấm 0 hay giả điểm.
- STT có thể tự sửa chính tả hoặc thêm dấu câu: **không coi là bằng chứng chữ viết của học sinh**; chính tả/dấu câu kiểm tra trên sách.

### 11.4. Chấm phát âm **[Chốt] + [Quyết định v2]**

- Dùng **dịch vụ chấm phát âm chuyên dụng** (so với văn bản/audio mẫu), điểm ở mức từ/câu; không suy ra từ transcript. Tiêu chí phát âm của rubric (Study with AI) dùng điểm này; chưa có thì hiển thị là giả lập và **không** đưa vào nhãn thật.
- Không đánh đồng giọng/accent với độ dễ hiểu; chấp nhận biến thể phát âm hợp lệ và khoảng dừng ngắn.
- Ngưỡng đạt mặc định 70 (câu), 65 (chant); thay đổi được ở Admin.
- Nhà cung cấp [Đề xuất]: dịch vụ hỗ trợ chấm phát âm tiếng Anh cho người học (ví dụ Azure Speech Pronunciation Assessment); chọn sau khi thử với giọng trẻ em Việt Nam. Dùng lớp điều hợp (adapter) để đổi nhà cung cấp.

### 11.5. Gen AI

| Vai trò | Dùng cho | Chấm bằng |
|---|---|---|
| **Coach** | Lời hướng dẫn, trả lời câu hỏi học sinh về bài/sách, nhắc nhở; sinh theo tình huống | Gen AI + mẫu cố định ở mốc chuẩn (4.1) |
| **Giám khảo (Rubric AI)** | Nhận xét bài viết/nói theo tiêu chí của task: góp ý một điều làm tốt, tối đa 1–2 điều sửa, nhãn từng tiêu chí | Gen AI với prompt + tiêu chí do task cung cấp, đầu ra có cấu trúc (JSON) |
| **AI Coach** | Hỏi và trả lời trong 60145, 60146, Study with AI (câu hỏi/câu trả lời **soạn sẵn**, AI chỉ nhận xét) | quy tắc + AI |

- **Bài có đáp án đóng không dùng AI để chấm** (T4).
- AI **không làm hộ bài**, không tiết lộ đáp án bài chọn/điền; giới hạn độ dài, ngôn ngữ phù hợp lớp 6, từ chối nội dung không phù hợp lứa tuổi.
- Mọi lời AI về chấm điểm phải **có thể giải thích** bằng tiêu chí của task (lưu prompt phiên bản + đầu ra thô để kiểm tra).
- Giám khảo không dùng tự do để tạo item chấm mastery chưa kiểm định.
- Chi phí: giới hạn số lượt AI mỗi mã/ngày; dùng mô hình nhỏ cho phân loại và mô hình mạnh cho nhận xét [Đề xuất]; nhà cung cấp Claude API (model do cấu hình chọn).

---

## 12. Khen thưởng **[Chốt: có, không quan trọng] + [Quyết định v2]**

Mức nhẹ, không làm phân tâm và không dùng điểm số so sánh:

- Card kết thúc đã có **Congratulations!**; thêm hiệu ứng nhỏ (không confetti cho mỗi câu đúng) khi **xong mã** và khi **hoàn thành Lesson**.
- Card kết thúc có hình Coach vui kèm dấu ✓ xanh phóng nhẹ một lần; máy đặt giảm chuyển động thì đứng yên; không pháo giấy **[Chốt 2026-12-23]**.
- **Huy hiệu** theo Lesson hoàn thành và theo mốc (làm xong 1/5/10 mã) — hiện trong báo cáo Lesson.
- **Chuỗi ngày học** (ngày liên tiếp có làm ít nhất một mã), hiện trong báo cáo; không phạt khi đứt chuỗi.
- **Điểm thưởng:** [Mở] — chỉ làm khi có chính sách đổi thưởng; bản đầu ghi sự kiện nhưng chưa hiển thị.

---

## 13. Công cụ Admin (soạn bài và quản trị) **[Chốt: có trong bản dựng kế tiếp]**

### 13.1. Việc Admin làm

1. **Tài khoản:** tạo/khóa tài khoản học sinh và giáo viên (username + mật khẩu hoặc email), số điện thoại phụ huynh và đồng ý nhận Zalo; tạo lớp, mã lớp; đặt lại mật khẩu. **[Chốt 2026-12-23]** Mật khẩu tạm hiện một lần trong hộp riêng có nút Chép, chỉ đóng bằng nút trong hộp. Ô đồng ý nhận tin Zalo chỉ hiện khi có số điện thoại.
2. **Soạn task:** **tạo task mới** (nút "+ Task" mở **trang tạo Task riêng** **[Chốt 2026-12-19, thay hộp "+ Task" của 2026-12-17]**: nhập Khối, Unit, Lesson, Task ID, tên bài và chọn Task Form ở màn thao tác, biểu mẫu nội dung đổi theo cấu trúc của từng dạng; panel xem trước bên cạnh tự cập nhật theo từng thay đổi, hiện đúng giao diện học sinh và chạy thử được; dữ liệu giữ trên trang cho tới khi "Lưu nháp" hoặc "Lưu và xuất bản", thoát giữa chừng không để lại Task rỗng; lưu xong mở trình soạn của bài để làm audio, lời sửa AI và liên kết), rồi nhập nội dung từng mã theo **biểu mẫu của dạng bài** (13.2) — không nhập JSON tay; xem trước ngay bằng chính module học sinh (khung demo, có Demo/Skip audio); lưu nháp → **xuất bản**; mỗi lần xuất bản tăng **phiên bản task** (T7).
3. **Audio:** tải file audio, chia **đoạn** (nhãn, bắt đầu, kết thúc, chữ của đoạn) ngay trong **trình soạn của từng mã** (khối Audio và script, không có menu riêng); chọn nguồn (Tải lên / Gen AI / Giả lập).
4. **Kho nội dung phụ:** thư viện câu trả lời AI Coach (60145/60146), kho chi tiết theo trường (60154), danh sách `accept`, mẹo âm.
5. **Cấu hình:** nguồn âm thanh/STT/AI mặc định, giới hạn lượt AI, câu Coach chung (khen, động viên, nhắc mã kế tiếp), mẫu tin Zalo. **Ngưỡng đạt không còn ở Cấu hình** mà ở Task Form (13.1c) **[Chốt 2026-12-17]**.
6. ~~Review (tùy chọn)~~ — **đã bỏ** (2026-12-16).
7. **Giám sát:** nhật ký gửi Zalo, lỗi AI/STT, hàng đợi, xóa bản ghi âm quá hạn (T5).

### 13.1a. Cặp bài có dữ liệu liên kết **[Quyết định v2]**

Các cặp 60115→60116, 60135→60136, 60154→60155, 60165→60166, 60175→60176, 60184→60185 được Admin quản lý như một cặp:
- Trình soạn của **cả hai mã** có khối **Dữ liệu liên kết**: sơ đồ nguồn → nhận (trạng thái, bản), phần dữ liệu truyền sang, và với mã nhận: tiêu đề, kiểu hiển thị (thẻ, đoạn văn, danh sách) và mẫu card nguồn.
- **Mã nhận không xuất bản trước mã nguồn**; có nút **Xuất bản cả cặp** (kiểm tra cả hai, một trong hai lỗi thì không xuất bản mã nào).
- Xuất bản bản mới của mã nguồn khi mã nhận đã xuất bản: mã nhận bị đánh dấu **Cần rà lại** (card nguồn có thể đã đổi) cho tới khi Admin bấm "Đã rà lại".
- Hành vi khi học sinh chưa làm mã nguồn: **[Đề xuất]** nhắc quay lại làm mã nguồn trước (chọn được "dùng câu mẫu" nếu muốn).

**Lời sửa sau lần đầu sai [Chốt 2026-12-16]:** ở bài Viết theo khung, dòng Biểu mẫu và bài viết câu, **AI sinh bản nháp lời sửa** (gợi ý bậc 2 tiếng Anh, bậc 3 tiếng Việt) từ đáp án/rubric; bản nháp **được giữ nguyên để người soạn xét, sửa nếu cần**. Mỗi lời có trạng thái *AI nháp / Đã duyệt / Đã sửa tay*; **[Chốt 2026-12-16]** mã còn lời *AI nháp* chưa duyệt thì không xuất bản được (thêm vào kiểm tra 13.3). Học sinh chỉ thấy lời đã duyệt hoặc đã sửa tay.

**Tiêu chí kiểm tra bằng từ khóa [Chốt 2026-12-16]:** các tiêu chí kiểm tra nội dung (60165 tiêu chí đoạn văn; 60154 sự kiện và hoạt động theo trường; từ khóa đáp án ở 60145/60146) được Admin nhập bằng **thẻ chip** (mỗi tiêu chí một hoặc nhiều nhóm cụm từ, khớp một cụm trong nhóm là đạt; cụm có thể là từ đồng nghĩa). Hệ thống tự sinh biểu thức so khớp; Admin **không viết biểu thức chính quy**. Trình soạn có **ô thử câu** cho thấy cụm nào khớp.

### 13.1b. Cấu trúc sách và bộ soạn theo dạng bài **[Chốt 2026-12-16; phác thảo `Phác thảo Admin/`]**

**Cấu trúc sách (WP1) — đã bỏ [Chốt 2026-12-17]**: màn riêng này được thay bằng **Kho Task** (13.1c); thứ tự mã theo Task ID, không còn ↑ ↓. Mô tả cũ: màn riêng cho 8 Lesson: tiêu đề Lesson (theo sách), **thứ tự mã trong Lesson** (đổi bằng ↑ ↓), cờ **`optional`** (mã không bắt buộc, không tính vào điều kiện hoàn thành Lesson, mục 10.2). Học sinh thấy mã theo thứ tự này. Trình soạn từng mã hiện Lesson, thứ tự và cờ.

**Bảng nhập dùng chung (WP2).** Mọi danh sách (câu, khung, đơn vị, tiêu chí, rubric, lựa chọn, trường) cho **thêm, xóa, đổi thứ tự dòng**; ô nhiều giá trị (đáp án chấp nhận, từ khóa, nhãn, từ trong nhóm âm) nhập bằng **thẻ chip**. Kiểm tra trước xuất bản đếm theo **bảng đang sửa**: thêm hoặc xóa dòng thì số câu tự tính lại theo bảng; khóa và gợi ý cũng kiểm theo bảng đang sửa.

**Lời sửa (AI nháp → người duyệt).** Mỗi ô lời sửa có trạng thái **AI nháp / Đã duyệt / Đã sửa tay**; nút **Sinh lời sửa** điền các ô trống thành AI nháp, **Duyệt tất cả**. Mã còn AI nháp chưa duyệt **không xuất bản được**.

**Trường theo dạng bài** (mỗi trường dưới đây là một ô trong trình soạn):

| Dạng | Trường soạn |
|---|---|
| Chọn · ma trận (16 mã) | hình thức, nhãn cột, **nhãn phụ cột** (`labelSub`, 60151), **gợi ý chung**, đáp án, gợi ý 3 bậc từng câu, **câu đầy đủ** (`fullLines`, hiện ở bước xem lại) |
| Chọn · ngân hàng (6 mã) | ngân hàng lựa chọn, cờ **dùng lại** (`reuse`), gợi ý chung, đáp án, gợi ý từng câu, câu đầy đủ |
| Chọn không khóa (60186) | danh sách lựa chọn, cờ **cho viết ý khác** (`allowOther`); dạng này không có khóa nên **không có cờ `noKey`** **[Chốt 2026-12-17]** |
| Sắp xếp · mảnh (60163) | cách nhập và mặc định, tên đơn vị, câu đúng, các mảnh, gợi ý 3 bậc, giải thích lỗi |
| Sắp xếp · theo nhãn (60144, 60164) | tên dãy, nhãn, nội dung câu, **thứ tự đúng** (kéo ↑ ↓), cờ **câu đầu cố định** (`fixedFirst`, 60164), gợi ý theo bước; 60144 thêm/xóa dãy |
| Trả lời ngắn · điền chỗ trống (60131) | số chỗ trống, đáp án chấp nhận (chip), gợi ý chung, câu đầy đủ |
| Trả lời ngắn · viết câu (60133, 60134, 60174) | cách nhập, tên đơn vị, đáp án chấp nhận, gợi ý chung và theo câu, giải thích lỗi |
| Nói theo mẫu (60124–60126) | tên đơn vị, trọng tâm âm, ngưỡng đạt, **nhóm âm** (âm → danh sách từ), văn bản đọc, từ trọng tâm, **mẹo theo từng từ yếu** |
| Viết theo khung (60115, 60135, 60184) | cách nhập và mặc định, `saveFor`, khung mở đầu, **quy tắc kiểm tra**, từ khóa, lời sửa EN/VI |
| Nói với AI (6 mã) | câu hỏi chính, câu nối tiếp, thời lượng, mã nguồn, **hướng dẫn riêng cho AI**, rubric (thêm/xóa tiêu chí) |
| Biểu mẫu thẻ (60154, 60175) | tiêu đề thẻ, ghi chú kiểm tra, **lời hướng dẫn** (`help`), dòng (nhãn, loại, lựa chọn, **số mục yêu cầu** `count`, lời sửa EN/VI); 60154: **kho chi tiết theo trường** (sự kiện và hoạt động hợp lệ, chip) |
| Đoạn văn (60165) | số từ tối thiểu/tối đa, tiêu đề thẻ, hướng dẫn, cách nhập, **tiêu chí bằng chip** (tên ngắn, nhãn, từ khóa, ví dụ, lời sửa EN/VI) và ô **Thử câu** |
| Hỏi–đáp theo thẻ (60145) | mô tả cách làm (`how`), cách nhập, câu hỏi, trường trên thẻ, từ khóa chấp nhận, câu mẫu, gợi ý 3 bậc |
| Học sinh hỏi AI (60146) | cách nhập, trường, từ khóa nhận diện câu hỏi, câu hỏi mẫu, câu trả lời của AI, đáp án chấp nhận, gợi ý 3 bậc |

**Màn Kho nội dung phụ** chỉ xem: dữ liệu lấy thẳng từ trình soạn của từng mã (hỏi–đáp AI Coach, kho chi tiết 60154, đáp án chấp nhận, mẹo âm); muốn sửa thì mở mã tương ứng.

**Chưa nằm trong phạm vi:** nhập hàng loạt (**[Chốt]** chưa cần, xét lại sau khi dùng thử); lưu thật, tải audio thật, lịch sử phiên bản (thuộc bản dựng app). **Mã còn thiếu gợi ý 3 bậc trong dữ liệu** cần người soạn nhập trước xuất bản: 60111, 60122, 60132, 60142, 60152, 60161, 60162, 60172, 60173, 60174, 60181, 60182, 60183.

### 13.1c. Kho Task và Task Form **[Chốt 2026-12-17; điều chỉnh 2026-12-18]**

Chủ dự án chốt (Kế hoạch mục 9, B3–B7). Menu Admin: **Kho Task**, **Task Form**, Kho nội dung phụ, Quản trị (thay Cấu trúc sách và Soạn bài).

**Ba lớp, lớp dưới ghi đè lớp trên.** Nguyên tắc: Task Form tùy chỉnh tối đa để Admin điều chỉnh mọi thông tin học sinh nhận và tương tác, hạn chế sửa mã.

| Lớp | Nơi chỉnh | Admin chỉnh được |
|---|---|---|
| 1. Chung toàn app | Cấu hình | Giới hạn lượt AI, nguồn dịch vụ, mẫu tin Zalo, câu Coach chung |
| 2. Theo dạng | Task Form | Mọi câu chữ cố định của dạng (lời Coach khi đúng, sai, nhãn trạng thái, nhãn nút, dòng kết thúc, tiêu đề card, câu nhắc mở sách) và tham số hành vi trong giới hạn Spec (ngưỡng đạt, cách nhập được phép và mặc định, lượt hiện nút tiếng Việt, thời gian chuyển card, hình thức hiển thị bảng hoặc hộp, thời lượng riêng câu 2 của Nói với AI) |
| 3. Từng bài | Kho Task | Toàn bộ nội dung riêng của bài, cộng ghi đè bất kỳ mục nào của lớp 2 (hiện số bài ghi đè trên từng mục) |

- **Task Form** là 14 dạng (mục 8). Mỗi form có **nháp và Xuất bản**, có **số phiên bản**; lượt làm ghim phiên bản form như ghim phiên bản bài. Chỉ Admin sửa. Trang Task Form chỉ sửa **chữ và tham số** (có "Về mặc định", xem trước bằng module học sinh); **cấu trúc trường chỉ xem**, vì cấu trúc gắn với mã chấm và giao diện nên đổi cấu trúc vẫn phải sửa mã. Không có "Bỏ nháp" và lịch sử phiên bản ở bản này. Mặc định của form là đúng chữ và số app dùng trước đó: chưa chỉnh thì học sinh không thấy khác.
- **Không đưa lên Admin:** quy tắc đã chốt (không Show answer; bài mở chỉ nhãn, không điểm; tối đa 3 lần sửa; nút 44/32/64); logic chấm (khóa, khóa mềm, Rubric AI); đáp án không gửi về máy học sinh; kiểu tương tác mới (thêm thẻ ở mục 8 và module).
- **Trường nội dung bổ sung:** Nói theo mẫu thêm giọng mẫu thật và dòng tiếng Việt từng đơn vị; Sắp xếp mảnh từ có nhiều câu đúng bằng chip (`accept[]`); Điền chỗ trống có gợi ý 3 bậc riêng từng câu; Viết theo khung có quy tắc kiểm tra và từ khóa bằng chip, có ô Thử câu; Nói với AI có thời lượng riêng câu 2; Chọn có hình thức hộp hoặc bảng.
- **Dữ liệu giả lập (`sim`):** mỗi form có khối "Dữ liệu giả lập" thu gọn ở cuối trình soạn (13 trong 14 form có).
- **Kho Task:** bảng Task theo Khối, Unit, Lesson; **tự xếp theo Task ID** (thứ tự mã trong Lesson, keypad và mã kế tiếp đều theo Task ID); **bỏ đổi chỗ bằng ↑ ↓ và kéo thả**. Tên Lesson sửa ngay trong Kho Task; cờ không bắt buộc ở trình soạn từng bài. Task có thể **ẩn (lưu trữ)** hoặc **xóa hẳn** khi chưa có lượt làm (13.3).
- **Dùng Kho Task và trình soạn [Chốt 2026-12-23: Kế hoạch D]:** lọc "Cần xử lý" (nháp, có bản nháp, có lỗi, cần rà lại), sắp theo cột, gấp theo Lesson. Chọn nhiều bài để **xuất bản hoặc gỡ xuất bản cùng lúc**: hỏi một lần, nêu số bài, làm lần lượt từng bài, bài nào lỗi thì báo riêng bài đó. **Xóa hẳn phải gõ lại mã bài.** Trình soạn có thanh dính (trạng thái, Lưu nháp, Xuất bản), mục lục, Bài trước và Bài sau theo bộ lọc, Ctrl/Cmd + S; bấm một lỗi là tới đúng ô.
- **Địa chỉ trang Admin [Chốt 2026-12-23]:** mỗi trang, bài và phần có địa chỉ riêng theo id nội bộ; bộ lọc giữ trong địa chỉ, **không** đưa tên hay từ khóa tìm người dùng vào địa chỉ. Back và Forward hỏi khi còn phần chưa lưu.
- **Điện thoại ở trang Admin [Chốt 2026-12-23]:** xem và xử lý nhanh; soạn bài vẫn ở máy tính.
- **Task ID:** nhập mã 5 số, hệ thống tách thành Grade · Unit · Lesson · Task và tự kiểm tra ngay mã hợp lệ và chưa có trong Kho Task; trùng thì không cho đổi. Đổi được ở **mọi mã** (kể cả đã xuất bản hoặc đã có lượt làm); hộp xác nhận nêu ảnh hưởng, rồi hệ thống chuyển mọi chỗ trỏ tới mã cũ (mọi phiên bản, liên kết `saveFor`/`from` ở bài khác, lượt làm, audio, nội dung lưu cho mã nhận, nhật ký AI, nguồn audio trong Cấu hình). Điều chỉnh T7.
- **Kiểm thử phủ:** mọi trường có dữ liệu ở 47 mã đều có ô trong trình soạn; mở rồi lưu không sửa thì JSON giống hệt; có e2e mở đủ 14 form. Bảng phủ sinh tự động ở `docs/Ma trận phủ trường Task Form.md`.

**Điều chỉnh khi code (2026-12-17 đến 2026-12-19), ghi để khớp Spec với app:**
- **Khung bài mới rỗng** ghi dấu **"…"** ở mọi ô chữ bắt buộc chưa nhập; Task còn dấu này lưu nháp được nhưng **bị chặn xuất bản** ("Còn N chỗ chưa nhập"). "Nói với AI" thiếu mã nguồn (`link.from`) cũng là việc chặn xuất bản, không phải lỗi cấu trúc, để bài mới lưu nháp được.
- Xóa hẳn Task cũng xóa tệp audio của mã trên R2.
- Bảng `unit` không có lưu trữ: không có thao tác xóa Unit (3.2a).
- **Lớp học đổi khối được lúc nào cũng được** (có hộp xác nhận), vì kết quả gắn theo mã chứ không theo lớp.
- **Lời nhắc AI** của Unit khác Unit 1 khối 6 không nhắc "textbook" hay "in their book" (App không gắn sách); lứa tuổi và trình độ theo khối: 6 (11–12 tuổi, A1–A2), 7 (12–13, A1–A2), 8 (13–14, A2), 9 (14–15, A2–B1).
- `GET /api/tasks` trả thêm khối và Unit hiện tại của học sinh; App dùng Unit của mã mở gần nhất, chưa mở mã nào thì dùng Unit này. Câu Coach khi hết Unit là "You finished Unit {unit}!".
- Trang "Chi tiết học sinh" của giáo viên dùng Unit mặc định (Unit mới nhất của khối hiện tại); chưa có bộ chọn Unit ở trang này.
- **Bỏ đối chiếu sách in [Chốt 2026-12-18]:** xem 13.3.
- Dữ liệu thử nhiều Unit là lệnh riêng `pnpm demo:seed`, không nạp trong e2e; e2e dùng vùng riêng Khối 9 · Unit 98 và 99.

### 13.2. Khung hiển thị tự dựng từ dạng bài

Admin **chỉ khai báo** dạng/khuôn/kiểu chấm và nội dung riêng; khung hiển thị, bậc thang, card kết thúc **lấy từ dạng bài** (phần 5–8). Khối "{ } Soạn bài" trong phác thảo cho thấy dữ liệu mà Admin phải sinh ra cho mỗi mã.

### 13.3. Kiểm tra trước khi xuất bản

**Task không gắn sách in [Chốt 2026-12-17]:** trường đối chiếu sách in (`source_ref`: trang, số câu) là **tùy chọn**. Task không có trường này (mọi Task do Admin tạo) không bị chặn vì thiếu trang sách hay số câu lệch, và số câu tự tính từ nội dung. **[Chốt 2026-12-18]** App không có sách: bỏ hàng nhập Trang sách, Số câu theo sách, Số bài trên sách khỏi trang soạn của mọi Task, và bỏ luôn hai điều kiện đối chiếu cho cả 47 mã ban đầu (dữ liệu `source_ref` trong tệp mẫu vẫn giữ, không hiện). Dữ liệu giả định (`provisional`) chỉ chặn khi Admin tự bật cờ. Mọi điều kiện còn lại giữ nguyên: đủ khóa, gợi ý 3 bậc, audio có script chia đoạn, mã nhận của cặp liên kết tồn tại, không còn lời sửa *AI nháp*.

**Tạo, ẩn và xóa task [Chốt 2026-12-17]:** Task ID mới phải đúng định dạng 3.1, chưa có và nằm trong giới hạn Khối 6–9, Unit 1–99, Lesson 1–9, Task 1–9 (theo 3.2a; giới hạn "lớp 6, Unit 1" của đợt đầu đã bỏ — sửa ghi 2026-12-21). Task **chưa có lượt làm của học sinh** thì xóa hẳn được; task **đã có lượt làm** chỉ được **lưu trữ** (gỡ xuất bản, ẩn khỏi Kho Task mặc định, học sinh nhập mã thì nhận thông báo bài không còn, khôi phục được) để kết quả cũ không mất. Không xóa task đang được bài khác liên kết (13.1a).

Bắt buộc: đủ khóa cho mọi câu; mỗi câu có gợi ý 3 bậc (hoặc gợi ý chung); audio có script chia đoạn; với `saveFor/from` thì mã nhận tồn tại; nội dung Admin đã đánh dấu `provisional` (giả định) **không được xuất bản lên sản xuất** (xem đoạn "Task không gắn sách in" phía trên). Thêm: **không còn lời sửa ở trạng thái *AI nháp* chưa duyệt** (xem 13.1).

---

## 14. Kiến trúc kỹ thuật **[Đề xuất; hạ tầng Cloudflare theo T6]**

### 14.1. Thành phần

| Lớp | Đề xuất | Ghi chú |
|---|---|---|
| **App học sinh / giáo viên / Admin** | Web app **mobile-first** (PWA nhẹ, không cần offline); **TypeScript**, **React + Vite** [Chốt 2026-12-16; tách mã theo màn và dạng bài để giữ App nhẹ]; mỗi **dạng bài là một module** (`choose`, `order`, `short`, `repeat`, `open/*`) cùng giao diện chung (`mount(task, ctx)`, `onDone(result)`); Lucide cho icon | Phác thảo hiện dùng HTML/JS thuần; module hóa theo đúng ranh giới 5 dạng + 2 khuôn |
| **Hosting giao diện** | Cloudflare **Pages** | |
| **API** | Cloudflare **Workers** (REST/JSON), kiểm tra quyền theo vai trò | Không đặt khóa dịch vụ ở phía trình duyệt |
| **Cơ sở dữ liệu** | Cloudflare **D1** (SQLite) cho tài khoản, lớp, task, attempt, kết quả | Giữ lược đồ chuẩn hóa; dự phòng chuyển Postgres nếu quy mô lớn |
| **Tệp** | Cloudflare **R2**: audio sách, **bản ghi âm học sinh** (T5, vòng đời 1 năm), tệp xuất | Địa chỉ ký hạn ngắn, không công khai |
| **Hàng đợi/việc nền** | **Queues** + **Cron Triggers**: gửi Zalo, tổng hợp báo cáo, xóa bản ghi quá hạn, xử lý audio | |
| **Phiên và giới hạn** | Phiên lưu ở **D1** (token băm SHA-256); bộ đếm giới hạn tốc độ, khóa đăng nhập và lượt AI ở **Durable Objects** [Chốt 2026-12-16, Kế hoạch v1 R5] | Không dùng KV cho bộ đếm vì KV không nhất quán tức thời |
| **Xác thực** | Phiên bằng cookie an toàn (HttpOnly, SameSite); mật khẩu băm bằng thuật toán chậm (Argon2id/scrypt/PBKDF2 đủ lặp); đăng nhập bằng username hoặc email | Admin tạo tài khoản (U2) |
| **STT, chấm phát âm** | Qua **lớp điều hợp** (adapter) tới nhà cung cấp ngoài; có adapter **giả lập** mặc định | T2, T3 |
| **Gen AI** | Qua adapter tới Claude API (khóa lưu ở secret của Workers) | 11.5 |
| **Zalo** | Zalo OA / ZNS qua adapter; có adapter giả lập | 10.5 |

### 14.2. Mô hình dữ liệu (thực thể chính)

- **user** (id, role: student/teacher/admin, username/email, mật khẩu băm, trạng thái), **student_profile** (họ tên, lớp học, SĐT phụ huynh, đồng ý Zalo + thời điểm).
- **class** (giáo viên, tên, mã lớp, **khối 6–9** [Chốt 2026-12-17]), **invite** (class, username hoặc mã, thời điểm gửi, trạng thái: chờ / chấp nhận / hủy), **enrollment** (class, student; tạo khi học sinh chấp nhận).
- **unit** (khối, số Unit, tên, ghi chú cho AI; hàng chỉ tạo khi có Task đầu tiên, tên để trống được) [Chốt 2026-12-18], **lesson_title** (khối, Unit, Lesson, tiêu đề).
- **task** (**id nội bộ cố định** [Chốt 2026-12-21, ADR 0005: mọi bảng và liên kết trỏ `id`, đổi Task ID chỉ sửa `code`], code, level, unit, lesson, task_no, tên, dạng, khuôn, kiểu chấm, trạng thái, `archived_at` khi ẩn; `source_ref` chỉ còn trong dữ liệu 47 mã, không hiện), **task_version** (task, version, nội dung JSON theo dạng, ngày xuất bản, `provisional`), **task_form_version** (dạng, version, chữ và tham số, trạng thái nháp/xuất bản; lượt làm ghim `form_version`) [Chốt 2026-12-17].
- **audio_asset** (task_version, tệp R2, segments[]), **media** khác nếu có.
- **attempt** (student, task_version, bắt đầu/kết thúc, trạng thái, kết quả tổng), **attempt_unit** (attempt, đơn vị, các lần trả lời, số lượt, nhãn, gợi ý đã dùng, chế độ nhập).
- **recording** (attempt_unit, tệp R2, thời lượng, hết hạn), **transcript** (đã xác nhận).
- **stored_content** (student, mã nguồn, nội dung đã lưu — 3.3).
- **report** (student, lesson/unit, bản tổng hợp), **notification** (student/phụ huynh, loại, trạng thái gửi).
- **ai_log** (vai trò, prompt phiên bản, đầu ra thô, độ trễ, chi phí) và **audit_log**.

### 14.3. Quy tắc dữ liệu

- Kết quả luôn gắn **phiên bản task** đã làm; xuất bản bản mới không sửa kết quả cũ.
- Nhãn lượt, gợi ý, chế độ nhập lưu thô; điểm quy đổi tính khi cần.
- Xóa tài khoản: xóa dữ liệu cá nhân và bản ghi âm theo yêu cầu; giữ số liệu ẩn danh.

### 14.4. Hiệu năng và độ tin cậy

Phản hồi chấm bài đóng < 300ms phía Worker; bài nói: hiển thị "Converting…" và chấm theo luồng (STT → xác nhận → chấm); mọi gọi dịch vụ ngoài có timeout, thử lại và **chế độ giả lập khi lỗi** (báo rõ cho học sinh, không chấm sai); log và theo dõi lỗi.

---

## 15. Riêng tư, an toàn, trợ năng

- **Dữ liệu trẻ em (khoảng 11–14 tuổi):** thu thập tối thiểu; **ghi âm giọng nói lưu 1 năm** cần **đồng ý của phụ huynh** (T5). Bước đồng ý: [Mở] — đề xuất Admin ghi nhận đồng ý khi tạo tài khoản (cùng đồng ý Zalo), phụ huynh xác nhận bằng văn bản/biểu mẫu của trường. **Cần hỏi bên pháp lý về quy định bảo vệ dữ liệu cá nhân của Việt Nam** trước khi chạy thật.
- Quyền nghe ghi âm: **chỉ giáo viên của lớp** và Admin khi cần xử lý sự cố (có audit). Phụ huynh không nghe (không có trang riêng).
- Mã hóa khi truyền và khi lưu; địa chỉ tệp ký hạn ngắn; phân quyền theo vai trò và theo lớp.
- AI: lọc nội dung không phù hợp; không thu thập thông tin cá nhân qua trao đổi tự do; không gửi dữ liệu nhận diện cá nhân cho nhà cung cấp khi không cần (gửi mã ẩn danh).
- **Trợ năng:** điều khiển được bằng bàn phím và trình đọc màn hình (nút nghe có `aria-label`, ô thanh tiến độ có `role="button"` và `aria-disabled`); trạng thái luôn có chữ/icon ngoài màu; tôn trọng `prefers-reduced-motion`; vùng chạm theo 5.2.
- Bản quyền: audio và ngữ liệu SGK theo thỏa thuận (D1); lưu `source_ref`.

---

## 16. Điểm còn mở và dữ liệu giả định

### 16.1. Điểm còn mở

| # | Điểm mở | Đề xuất tạm |
|---|---|---|
| O1 | Định dạng mã khi vượt 1 chữ số cho lớp/Lesson | Hàm phân tích mã tách riêng; làm GSEC 6–9 trước (D5) |
| O2 | Trao đổi tự do với Coach ngoài bài: phạm vi, giới hạn, nhật ký | Coach chỉ trả lời về cách làm bài/sách; giới hạn lượt/ngày; lưu nhật ký cho giáo viên. GĐ1 chỉ trả câu cố định `chat.fixed` [Chốt 2026-12-21] |
| O3 | Mastery: trọng số và ngưỡng cho Lesson có task mới (L2, L3, L4, L7, L8) | Academic Team cấp; lưu dữ liệu thô (7.3) |
| O4 | Ngưỡng đạt phát âm thống nhất (70/65) | Giữ hai ngưỡng, chỉnh ở Admin |
| O5 | Lời động viên của Coach khi sai lần 2–3 | Sinh theo tình huống (Gen AI), tối đa một câu, không thay card |
| O6 | Chant (60126): chấm nhịp hay chỉ ghi nhận | Chấm từng dòng như câu; nhịp khi công cụ hỗ trợ |
| O7 | Điểm thưởng | Ghi sự kiện, chưa hiển thị |
| O8 | Nội dung báo cáo Lesson/Unit chi tiết | Bản nháp ở 10.3; bàn sau |
| O9 | Bước phụ huynh đồng ý ghi âm/Zalo và yêu cầu pháp lý | 15 |
| O10 | Ôn tập/Review từ phác thảo cũ | ĐÃ CHỐT 2026-12-16: bỏ hẳn Review |
| O11 | Bài đọc T/F quá dễ (đoán 50%): bước "Find the evidence" chọn số câu tham chiếu | Chưa làm; cần biết sách in có đánh số câu và quy ước câu False |
| O12 | Nút nghe cho câu trả lời của AI Coach ở 60146 | Hiện để chữ thuần |
| O13 | Thống nhất giữa trang học sinh dùng điểm số (trả lời 2.4a) và quyết định bài mở chỉ hiện nhãn | ĐÃ CHỐT 2026-12-16: bài mở chỉ hiện nhãn (B7) |

### 16.2. Dữ liệu giả định cần thay bằng dữ liệu thật **[Giả định dữ liệu]**

Các mã này có bài mẫu chạy được nhưng nội dung **không có trong PDF** (audio, tranh, biểu đồ, đáp án in). Chặn xuất bản sản xuất (13.3) cho đến khi Admin nhập dữ liệu thật:

| Mã | Cần |
|---|---|
| 60112 | Thứ tự 8 từ nghe (cần audio). **Tranh A–H đã đối chiếu 2026-12-22** (sách trang 10): A cặp, B thước, C máy tính, D hộp bút, E com-pa, F bút chì, G tẩy, H gọt bút chì. Bài mẫu HTML chỉ có 7 từ, chữ A–G và thêm bước phát âm không có trong sách: không dùng |
| 60123 | Đáp án 8 từ (thứ tự từ trong bài nghe, cần audio). **Ký hiệu âm đã đối chiếu 2026-12-21:** sách in cột thứ nhất /ɑː/, cột thứ hai /ʌ/, tức nhãn a = /ɑː/, b = /ʌ/ |
| 60134 | **Đã đối chiếu 2026-12-22** (biểu đồ sách trang 15): số ngày 2, 0, 4, 5, 2 → sometimes, never, usually, always, sometimes; còn đối chiếu đáp án in. Bài mẫu HTML dùng tên "An" và tự đặt số tick: không dùng |
| 60141 | Thứ tự phrase vào chỗ (2)–(4) (chữ trích bị lệch số; cần xem ảnh trang sách). Bài mẫu HTML: (1) this is, (2) Hello, (3) Nice to meet you, (4) Nice to meet you, too — chỉ là giả định |
| 60144 | Xác nhận thứ tự hội thoại A, B. Số câu đã đối chiếu 2026-12-21: A có 4 câu (a–d), B có 5 câu (a–e) |
| 60145, 60146 | Thẻ/hồ sơ và thư viện câu trả lời AI Coach |
| 60161, 60162, 60183 | Audio thật + script chính thức (script mẫu do Claude tự viết) |
| 60172, 60181 | **Đã đối chiếu tranh 2026-12-22** (sách trang 22, 24): 60172 = b, a, c, b, b; 60181 = C, A, B; còn đối chiếu đáp án in |
| 60111, 60122, 60132, 60142, 60143, 60152, 60153, 60173, 60182 | Đáp án **suy từ chữ trong PDF**; đối chiếu với đáp án in (60182 thêm ngày 2026-12-21: bài đọc và 5 câu hỏi có đủ trong sách) |
| 60114 | Đáp án T–F–F–T đọc từ sách; đối chiếu |
| Toàn bộ audio | Thu thật, tải lên (11.2) |

**Đối chiếu `Tài liệu/Bài mẫu HTML/` với sách (2026-12-21).** Thư mục có 45 trang HTML mẫu đời đầu (trước Spec v1.1) và `GSEC6-U1.pdf`; **chỉ để tham khảo**, không chép mã, không phải nguồn nội dung chính thức.
- Tình trạng: 34 trang chạy độc lập; 11 trang chỉ có khung dữ liệu, thiếu `_shared/` nên không chạy (60143, 60144, 60145, 60146, 60172, 60181–60186), phần lớn chưa có đáp án; 60123 và 60124 là cùng một tệp; **không có** 60126, 60136. Tranh và biểu đồ trong PDF chưa xem được (chỉ trích được chữ).
- **Đáp án khớp chữ trong sách** (dùng làm dữ liệu `provisional`, vẫn đối chiếu đáp án in): 60113, 60114, 60121, 60122, 60131, 60132, 60142, 60151, 60152, 60153, 60163, 60164 (thứ tự 4–2–5–1–3), 60171, 60173, 60174. Gợi ý của các trang này có 2 bậc và nhãn M1/M2/M3: dùng được làm bậc 1–2, vẫn thiếu bậc 3 (13.3).
- **Nội dung trang mẫu lệch sách hoặc lệch Spec, không dùng:** 60111 (điền từ, sách là 5 câu chọn về "A Special Day"); 60112, 60134 (xem bảng trên); 60133 (chọn vị trí A/B/C; sách và Spec: viết lại cả câu); 60166 (làm thành bài sửa bài viết; sách và Spec: nói với AI); 60184 (đọc to câu đã viết; Spec: viết theo khung).
- **Cách tương tác của trang mẫu đã bị Spec v2 thay:** "AI Tutor", Back to book, thanh tiến độ, pháo giấy, thẻ sửa thêm vào chat, gợi ý 2 bậc, giọng máy thay audio, điểm số ở bài nói (60155, 60176), emoji, keypad 4 số. Khi khác nhau thì theo Spec v2.
- **Sách khác quyết định của Spec (giữ Spec):** đề 60146 trong sách ghi "Listen to the answers"; Spec đã chốt AI trả lời bằng chữ (Bộ tiêu chuẩn, mục 60146; còn chờ xác nhận có thêm nút nghe hay không).

---

## 17. Phạm vi bản dựng kế tiếp, lộ trình và nghiệm thu

### 17.1. Trong phạm vi (T8)

App học sinh (chat + keypad + card, đủ 47 mã) · đăng nhập và lưu tiến độ · audio thật (tải lên) · ghi âm + STT + chấm phát âm (adapter, giả lập mặc định) · Coach Gen AI + Rubric AI · mã báo cáo Lesson/Unit · trang Giáo viên · công cụ Admin · Zalo · khen thưởng nhẹ. **Ngoài phạm vi:** trang phụ huynh; ứng dụng trên kho ứng dụng; chế độ ngoại tuyến; thanh toán.

### 17.2. Lộ trình đề xuất (giai đoạn, không hẹn ngày)

| GĐ | Nội dung | Kết quả kiểm chứng |
|---|---|---|
| 1 | Khung chat + keypad + tài khoản + thư viện thành phần + khuôn Cả bài/Từng đơn vị + dạng **Chọn** (23 mã) | Chạy được 23 mã Chọn với dữ liệu nhập qua Admin tối thiểu |
| 2 | Dạng Sắp xếp, Trả lời ngắn, thanh phát audio, bậc thang đầy đủ | 30 mã |
| 3 | Ghi âm/STT/chấm phát âm (adapter), Nói theo mẫu, Sản phẩm mở (viết, biểu mẫu, đoạn), Study with AI, AI Coach | 47 mã |
| 4 | Admin đầy đủ, trang Giáo viên, mã báo cáo, Zalo, khen thưởng | Bản thử với một lớp |
| 5 | Thay dữ liệu giả định bằng dữ liệu thật; gỡ chế độ giả lập mặc định; kiểm thử chấp nhận với học sinh thật | Phát hành pilot |

### 17.3. Tiêu chí nghiệm thu (rút gọn)

Dùng danh sách `Danh sách kiểm thử tay.md` làm gốc, bổ sung:

- Mọi mã trong mục 9 chạy đủ luồng: làm đúng ngay; sai → sửa (3 bậc) → xong; Reset; đổi mã giữa chừng.
- **Không có** nút Show answer nào; không lộ đáp án trước card kết thúc; không hiện lại đề; không hiện chữ luyện đọc ở 60124–60126 trước khi xong.
- Mép dưới card đứng yên ở mọi bước (đo ở các bước: đổi Speak/Type, hiện You said, bước sửa, nhắc thiếu, xem lại câu); dòng Correct/Not yet và ô nhắc không làm đổi chiều cao.
- Kích thước nút đúng 3 bậc (44/32/64) ở mọi màn hình của App học sinh; nút nghe luôn tròn 32px. Trang Admin và Giáo viên theo chuẩn máy tính 36/28 (5.2).
- Bài mở **không hiện điểm số**; giáo viên thấy trạng thái từng tiêu chí.
- Kết quả gắn phiên bản task; xuất bản phiên bản mới không đổi kết quả cũ.
- Quyền: học sinh chỉ thấy dữ liệu của mình; giáo viên chỉ lớp mình; bản ghi âm đúng quyền và bị xóa sau 1 năm.
- Zalo: gửi đúng một lần khi hoàn thành Lesson; có nhật ký; hủy nhận tin có hiệu lực.
- Chế độ giả lập: bật/tắt theo cấu hình; khi dịch vụ ngoài lỗi, App báo rõ và không chấm sai.
- Trợ năng: thao tác được bằng bàn phím và trình đọc màn hình ở các thành phần chính.

---

## 18. Nguồn và lịch sử

### 18.1. Nguồn

| Nguồn | Dùng cho |
|---|---|
| `GSEC6-U1.pdf` | Nội dung, mã, nhãn, thứ tự câu |
| `Phác thảo dạng gốc/` (HTML/JS, 47 mã mẫu) | Hành vi, giao diện, dữ liệu mẫu (`data.js`), nhập liệu mẫu cho Admin |
| `Tiêu chuẩn tương tác và giao diện.md` | Bộ tiêu chuẩn chi tiết (Phần A–D) và nhật ký quyết định theo từng bài |
| `Đánh giá chuẩn hóa dạng bài.md` | Lý do và mức chuẩn hóa |
| `Danh sách kiểm thử tay.md` | Kiểm thử chấp nhận |
| "Câu hỏi đặc tả GSEC6" (Claude Docs) | 52 câu hỏi và trả lời của chủ dự án |
| `Spec.md` v1.1, WS1–WS7 FINAL_V2 | Trọng số, rubric, mastery tham chiếu |

### 18.2. Thay đổi so với v1.1

- Cấu trúc theo **module dạng bài** (5 dạng · 2 khuôn · 4 kiểu chấm) thay cho danh sách worksheet/WS.
- **Không có Show answer**; bậc thang 3 lần + lối ra mềm; học sinh luôn xác nhận transcript trước khi chấm.
- **Bài mở chỉ hiện nhãn**, không điểm.
- Giao diện: **chat + keypad + card**; không có trang chủ/danh sách bài; mã báo cáo 60110/60100.
- Tài khoản, lớp, trang Giáo viên, Admin, Zalo, khen thưởng, Cloudflare đưa vào phạm vi.
- Quy chuẩn nút 44/32/64, nhắc thiếu trên nút Submit, xem lại câu, card ở lại sau câu cuối.
- Phủ đủ **47/47 mã** với dữ liệu mẫu và danh sách dữ liệu giả định cần thay (16.2).

### 18.3. Nhật ký

| Ngày | Thay đổi |
|---|---|
| 2026-12-16 | v2.0 bản nháp: tổng hợp từ phác thảo 47 mã đã duyệt, trả lời 7 vòng và Bộ tiêu chuẩn |
| 2026-12-16 | Dựng GĐ0 [Đề xuất, chờ duyệt]: nút ☰ cỡ chính 44px, cùng cỡ nút keypad (Q1). Nội dung lưu tiêu chí từ khóa dạng nhóm cụm từ (13.1a), không lưu biểu thức chính quy. Lời sửa có sẵn trong phác thảo được gắn trạng thái *AI nháp*, phải duyệt trước khi xuất bản |
| 2026-12-16 | Bổ sung: luồng vào lớp (10.4a) và màn Lớp học của học sinh; bộ soạn Admin M1–M5 (13.1b); chuẩn nút máy tính (5.2); tài liệu bàn giao `BẮT ĐẦU TỪ ĐÂY.md` ở thư mục gốc |
| 2026-12-17 | **Tạo Task mới (D10):** chủ dự án chốt: Admin tự tạo Task từ Task Form; Task của App không gắn sách in, đối chiếu sách chỉ là trường tùy chọn (13.3); giới hạn 9 Task/Lesson và 9 Lesson/Unit đủ dùng, chưa đổi định dạng mã (3.1); xóa hẳn nếu chưa có lượt làm, lưu trữ nếu đã có (13.3). Chia hai đợt: đợt 1 tạo, ẩn và xóa Task; đợt 2 (nhiều khối lớp và Unit) **[Mở]**. Kế hoạch ở `Kế hoạch dựng app.md` mục 9.11
| 2026-12-17 | **Nhiều khối và nhiều Unit (3.2a), đợt 2:** chủ dự án duyệt: khối của học sinh lấy theo lớp học, mã nào cũng mở được (D6); bỏ nút "Về sách" (D4); Unit có tên và ghi chú cho AI; Unit hoặc Lesson rỗng thì xóa được, đã có Task thì chỉ sửa tên; lớp học có khối 6–9 (10.4a, 14.2). **[Mở]** chưa dựng; kế hoạch ở `Kế hoạch dựng app.md` mục 9.12 |
| 2026-12-18 | **Unit và Lesson chỉ là thông tin của Task (3.2a):** chủ dự án chốt: tạo Task không liên quan tới tạo Unit; form "+ Task" có sẵn ô Khối, Unit, Lesson, Task; bỏ "+ Unit", "+ Lesson", xóa Unit và Lesson; Unit và Lesson tự có khi có Task và tự mất khi hết Task; tên Unit, ghi chú AI, tiêu đề Lesson là tùy chọn. Thay quyết định 2026-12-17 "Unit hoặc Lesson rỗng thì xóa được" |
| 2026-12-17 | **Task Form và Kho Task (13.1c):** chủ dự án chốt B3–B7: ba lớp (Cấu hình, Task Form, bài), Task Form có nháp và xuất bản, ngưỡng đạt chuyển vào Task Form (8.4), xóa cờ `noKey` (8.1), bỏ Cấu trúc sách (13.1b) và thay bằng Kho Task xếp theo Task ID, Task ID đổi được cho mọi mã (T7). Ghi đầy đủ ở B8 ngày 2026-12-19 |
| 2026-12-18 | **Bỏ đối chiếu sách in khỏi trang soạn:** chủ dự án chốt: bỏ hàng Trang sách (`source_ref`), Số câu theo sách, Số bài trên sách ở trang soạn của mọi Task; không còn tiêu chí chặn xuất bản "Chưa có trang sách" và "Số câu không khớp sách" (13.3), kể cả 47 mã ban đầu; dữ liệu `source_ref` giữ nguyên trong tệp mẫu |
| 2026-12-19 | **Trang tạo Task riêng (13.1 mục 2):** chủ dự án chốt: "+ Task" ở Kho Task mở trang riêng gồm màn thao tác (thông tin, chọn Task Form, biểu mẫu theo dạng) và panel xem trước tự cập nhật, chạy thử được; lưu xong mở trình soạn của bài. Thay hộp "+ Task" của 2026-12-17 |
| 2026-12-21 | **Bắt đầu v2 (`GSEC6-v2`):** chủ dự án chốt dựng lại theo `Kế hoạch dựng app v2.md`; Task có id nội bộ cố định, đổi Task ID chỉ sửa `code` (14.2, ADR 0005; hành vi T7 và 13.1c không đổi). Dọn mâu thuẫn: 13.3 bỏ giới hạn "đợt đầu lớp 6, Unit 1" và nói rõ `provisional` do Admin đánh dấu; 14.1 bộ đếm ở Durable Objects, phiên ở D1 (thay "KV hoặc Durable Objects") |
| 2026-12-21 | **Đối chiếu Bài mẫu HTML và sách (16.2):** chủ dự án đưa `Tài liệu/Bài mẫu HTML/` (45 trang mẫu đời đầu + `GSEC6-U1.pdf`), chỉ để tham khảo. Ghi vào 16.2: ký hiệu âm 60123 (a = /ɑː/, b = /ʌ/), số câu 60144 (A 4, B 5), 60182 thêm vào nhóm đáp án suy từ PDF, danh sách đáp án khớp sách, các trang mẫu lệch sách hoặc lệch Spec, đề 60146 trong sách khác quyết định đã chốt (giữ Spec) |
| 2026-12-21 | **GĐ1 Khung học sinh + Chọn [Chốt 2026-12-21: chủ dự án duyệt Kế hoạch v2 mục 12.1 và Q1–Q6]:** thanh phát bài nghe tổng (5.4: Listen hai lượt, Script ở card kết thúc) đưa lên GĐ1, chạy bằng audio **giả lập** (đồng hồ theo mốc đoạn, không phát tiếng) cho tới khi có audio thật (16.2); mật khẩu học sinh ≥ 8 ký tự (giáo viên và Admin giữ ≥ 12, ADR 0003); phiên học sinh hết hạn sau 30 ngày không dùng (nhân viên 8 giờ), hạn tối đa 30 ngày; gợi ý 3 bậc thuộc phần riêng, máy chủ trả từng bậc theo bước sửa; Admin bắt buộc TOTP ở staging và production, tắt ở dev; ô Ask your Coach gõ chữ không phải mã thì Coach trả câu cố định `chat.fixed` (Coach AI để GĐ3, O2); mã báo cáo `G UU L 0`, `G UU 0 0` và mọi dạng bài ngoài Chọn trả `chat.later`. **[Đề xuất 2026-12-21, chờ duyệt]** màn đăng nhập và đổi mật khẩu của App học sinh (C4) theo ảnh chụp khổ 375×812 ở `docs/Ảnh GĐ1/`; menu ☰ chưa có ở GĐ1 nên header tạm có nút đăng xuất (icon, cạnh nút keypad) |
| 2026-12-22 | **GĐ2 Sắp xếp, Trả lời ngắn [Chốt 2026-12-22: chủ dự án duyệt Kế hoạch v2 mục 12.2 và Q1–Q6]:** sửa đáp án 60112, 60172 theo tranh trong sách, thứ tự 8 từ của 60112 vẫn là giả định tới khi có audio (16.2); Speak giả lập: ô You said để trống, học sinh gõ câu vừa nói rồi bấm That's right, App không tự điền, Speak vẫn là cách nhập mặc định (6.2); bài Sắp xếp theo nhãn: dòng "x of y on the first try" đếm theo vị trí, không tính câu cố định, nhãn lượt ở See details ghi theo dãy (7.1, 8.2); lời giải thích lỗi `why` chỉ hiện ở See details của card kết thúc (8.2, 8.3); 60133 nhận trạng từ đứng đầu câu, trừ câu 2 (often) và câu 4 (câu hỏi). **[Chốt 2026-12-22]** card làm bài Sắp xếp theo nhãn: nhãn đã dùng nền xám nhưng vẫn bấm được, bấm thì nhãn chuyển sang ô đang chọn và ô cũ thành trống, để học sinh đổi ý được khi mọi ô đã đầy (8.2). **[Chốt 2026-12-22]** bài Điền chỗ trống: Enter sang ô kế, ở ô cuối chỉ đóng bàn phím, không tự nộp (8.3) |
| 2026-12-22 | **Sửa lỗi card làm bài Chọn ngân hàng [Chốt 2026-12-22]:** trước đây chữ đã dùng đủ số lần bị khóa, nên bài ghép 1–1 (như 60112) điền đủ ô rồi thì không đổi được đáp án. Nay chữ đó nền xám, vẫn bấm được: chữ chuyển sang ô đang chọn, ô cũ thành trống và được chọn tiếp; chữ dùng nhiều lần (60121) thì lấy từ ô có số lớn nhất. Card Try again không đổi: vẫn khóa lựa chọn đã sai và chữ đã thuộc câu khác (8.1). Sửa kèm bộ neo cuộn (4.2, không đổi quy chuẩn): card mới hiện trùng lúc đang cuộn vẫn neo 26px; bàn phím ảo mở ra thì ô đang gõ luôn thấy được, kể cả khi học sinh đã cuộn lên |
| 2026-12-22 | **Khuôn Từng đơn vị và Speak giả lập (GĐ2 bước 2.7, 2.8) [Chốt 2026-12-22]** các chỗ Spec chưa ghi: bước sửa của bài dạng câu chỉ có ô gợi ý và vùng nhập, câu chưa đạt nằm sẵn trong ô gõ hoặc ô You said để sửa tiếp, không chép lại ở chỗ khác (6.2, 8.2, 8.3); từ lần sửa 3 có dòng "Open your book…" (7.2); ở ô gõ câu và ô You said, Enter là gửi, vì card chỉ có một ô; ô trống thì nút Submit nhắc "Type the sentence" (5.3); xem lại câu hoặc đổi sang Type khi đang ghi âm thì bỏ lần ghi đó (5.5); sau câu cuối card mang tiêu đề "Your answers" (5.5); đã mở bài thì tin mới nhất luôn sát đáy, kể cả khi nội dung ngắn hơn màn hình (4.2) |
| 2026-12-22 | **GĐ3 Nói và Mở [Chốt 2026-12-22: chủ dự án duyệt Kế hoạch v2 mục 12.3 và Q1–Q9]:** chia 3A (đủ 47 mã, dịch vụ Giả lập) và 3B (dịch vụ thật); **chưa lưu bản ghi âm ở GĐ3**, chuyển việc lưu sang GĐ4, T5 (1 năm) không đổi; bản dev và e2e mở được mã còn lời sửa AI nháp, staging và production vẫn chặn (13.3); dịch vụ lỗi hoặc không có micro: báo rõ, cho thử lại, bài có Type chuyển sang Type, Study with AI hiện ô gõ thay thế, Nói theo mẫu cho Move on ngay, phần chưa chấm mang nhãn mới **Not checked** (xám), không tính là sai (7.1); bài Rubric: Keep có từ góp ý đầu tiên, sau 3 lần sửa không gọi AI nữa, chỉ còn Keep; Nói theo mẫu và Khóa mềm: Move on hiện cùng gợi ý 3/3 (7.1, 7.2); nút nghe câu hỏi ở 60145 và Study with AI dùng giọng đọc của trình duyệt, 60146 giữ câu trả lời bằng chữ, audio mẫu 60124–60126 giả lập không tiếng tới khi có bản thu thật; hạn mức mỗi học sinh mỗi ngày: 30 lần AI một mã, 100 lần AI tất cả các mã, 15 phút âm thanh, chỉnh được trong `settings`; chấm phát âm giọng `en-GB`, ngưỡng 70/65 (O4), chant chấm từng dòng, không chấm nhịp (O6); Coach trả lời tự do bằng AI làm sau cùng, khi 47 mã và Rubric thật đã ổn: chỉ về cách làm bài và nội dung Unit, không cho đáp án, 20 câu một ngày, lưu nhật ký (O2) |
| 2026-12-22 | **GĐ3 bước 3.1–3.4.** Theo Q1–Q9 đã chốt: đủ nội dung 47 mã, bộ ghi âm thật ở 60133, 60134, 60163, 60174 (chuyển giọng nói thành chữ còn giả lập nên ô You said vẫn trống); hạn mức đếm lại lúc 0 giờ Việt Nam và được trả lại khi dịch vụ lỗi. **[Đề xuất 2026-12-22, chờ duyệt]** các chỗ Spec chưa ghi: nút tròn 44px **nghe lại bản thu** nằm giữa Again và That's right (11.1); lỗi micro và lỗi dịch vụ báo ở dòng chữ dưới nút mic; bản thu dưới 0,3 giây coi là không nghe thấy; đang thu mà chuyển sang app khác, có cuộc gọi hoặc rút micro thì bỏ bản thu và báo "Recording stopped. Tap the mic to start again."; hết thời lượng trong ngày báo "You have used all your recording time for today. Switch to Type, or come back tomorrow."; nội dung 10 mã mới và cụm từ khóa bổ sung của 60145, 60165 ở `docs/Nội dung đợt 4.md` |
| 2026-12-22 | **GĐ3 bước 3.5–3.8.** Mở thêm 5 mã, App chạy được 35/47: 60124, 60125, 60126 (Nói theo mẫu, điểm giả lập), 60145, 60146 (Hỏi–đáp, chấm bằng từ khóa). Bộ chấm Rubric AI cho câu, đoạn, biểu mẫu, bài nói đã viết và có test, nối giao diện ở bước 3.9–3.11. Theo F7 của kế hoạch: từ khóa khớp nguyên từ, "it's" = "it is", "six A" = "6A". Theo Q6: nút nghe câu hỏi chỉ dùng giọng đọc nằm sẵn trên máy, máy không có thì ẩn nút. **[Đề xuất 2026-12-22, chờ duyệt]** các chỗ Spec chưa ghi: bài trên 5 đơn vị có điểm (60124) thì thanh ô xếp **hai hàng** để đủ chỗ cho điểm và dấu; điểm của đơn vị là **lần đọc cao nhất**, điểm trung bình bỏ qua đơn vị chưa chấm được, không chấm được đơn vị nào thì ghi "Not checked"; hết thời lượng ghi âm khi đọc báo "You have used all your recording time for today. Move on, or come back tomorrow."; 60146 bấm Move on thì Coach **vẫn trả lời câu hỏi mẫu** để học sinh có thông tin ghi vào sách; dòng mô tả `how` của 60145 chỉ hiện ở câu 1; 60145 đếm đủ 4 từ sau khi mở dạng rút gọn ("He's in 6A" = "He is in 6A"); See details ghi thêm câu Coach hỏi, câu Coach trả lời và nhãn "Example" cho câu mẫu |
| 2026-12-22 | **Quy trình: code và test tách riêng [Chốt 2026-12-22].** Lệnh viết mã chỉ viết mã (gồm cả tệp test); xong thì dừng, báo "đã viết, chưa kiểm tra". Mọi việc chạy kiểm tra chỉ làm khi có lệnh test riêng; kế hoạch con được duyệt không thay cho lệnh này. Chưa test thì chưa coi là xong. |
| 2026-12-22 | **CI chạy tay [Chốt 2026-12-22].** `ci.yml` chỉ còn `workflow_dispatch`: push và pull request không tự chạy kiểm tra, quét thư viện hay quét bí mật. Chạy khi chủ dự án ra lệnh. |
| 2026-12-22 | **GĐ2 xong [Chốt 2026-12-22]:** chủ dự án xác nhận đóng giai đoạn 2 (bản 0.3.0, 30 mã). |
| 2026-12-22 | **GĐ3 bước 3.9–3.11 (đã viết; kiểm tra Mức 3 đạt 2026-12-22: 600 test, e2e 56 đạt, 2 test chụp ảnh bỏ qua).** Mở nốt 12 mã, đủ 47/47 với AI giả lập: 60115, 60135, 60184 (viết theo khung), 60165 (đoạn văn), 60154, 60175 (biểu mẫu), sáu mã Study with AI; bài ở mã nguồn được lưu cho mã nhận, bấm **Reset** ở card kết thúc thì xóa bản lưu, còn gõ lại mã để làm lại thì bản cũ giữ tới khi làm xong (3.3). Card kết thúc của 12 mã này (thuộc bước 3.12) làm luôn: "4 sentences saved for 60116", bảng tiêu chí chỉ nhãn. **[Đề xuất 2026-12-22, chờ duyệt]** các chỗ Spec chưa ghi: AI lỗi hoặc hết lượt thì học sinh **vẫn giữ được bài chưa chấm** (nhãn "Not checked"), biểu mẫu có nút **"Save without a check"**; bài nói tính là phát âm rõ từ **70** điểm, học sinh không thấy điểm; gõ thay vì nói, hoặc dịch vụ phát âm lỗi, thì riêng tiêu chí phát âm ghi "Not checked"; chỉ thiếu phát âm thì gợi ý nói rõ hơn, không nhắc thêm ý; một bản thu chỉ trừ thời lượng một lần dù gửi tới hai dịch vụ; góp ý thật của AI mang chữ nhỏ "AI" cạnh số lần; card nguồn ghi "Your sentences / Your card / Your paragraph · mã nguồn"; chưa làm mã nguồn thì Coach nhắc bằng hai câu (Anh, Việt) rồi vẫn cho làm. Để lại cho bước 3.17: gửi kèm bài đã lưu để AI thật đối chiếu ý; góp ý riêng của AI cho từng dòng biểu mẫu |
| 2026-12-22 | **GĐ3 bước 3.14, bản 0.4.0 (kiểm tra Mức 3 đạt 2026-12-22, đã chụp ảnh).** Tài liệu phần 3A: danh sách kiểm thử tay G3.1–G3.31, mô hình đe dọa T16–T18. Hành vi App không đổi. **Chờ chủ dự án quyết:** card 7 dòng của 60175 che một phần nút Submit lúc mới mở (G3.19) |
| 2026-12-22 | **Sửa lỗi mất chữ khi mạng chậm (đã test Mức 3 ngày 2026-12-22; chủ dự án ra lệnh sửa).** Khuôn Từng đơn vị, cách nhập Type: đang chờ máy chủ vẫn gõ được. Sang câu mới thì giữ phần gõ thêm, bỏ câu vừa gửi; vào bước sửa của cùng câu thì giữ nguyên chữ đã sửa; không gõ thêm thì ô trống lại như trước. Nút Submit vẫn khóa khi đang chờ |
| 2026-12-22 | **GĐ4 Admin, Giáo viên, Vào lớp [Chốt 2026-12-22: chủ dự án duyệt Kế hoạch v2 mục 12.4 và Q1–Q8]:** chia 4A Lớp học, 4B Báo cáo và phụ huynh, 4C Soạn bài, 4D Cấu hình và giám sát, làm theo thứ tự đó; giáo viên thấy kết quả **thuộc khối của lớp**, kể cả làm trước khi vào lớp, thẻ xem trước lúc vào lớp nói rõ điều này (10.4, 10.4a); "câu sai nhiều" là tỉ lệ học sinh không đúng ngay lần đầu của mỗi câu, lấy lượt hoàn thành đầu tiên của từng em (10.4); ghi âm chỉ lưu **bản cuối của mỗi câu** trong một lượt và chỉ khi có đồng ý của phụ huynh, T5 (1 năm) không đổi (15); khen thưởng mức nhẹ làm ở 4B (12); "Báo lỗi" trong menu ☰ là một ô gõ tối đa 500 ký tự kèm mã bài đang mở, 5 lần mỗi ngày, Admin đọc ở Giám sát (10.4a, 13.1); hàng đợi gửi tin là bảng `notification` và việc chạy theo giờ, chuyển sang Cloudflare Queues khi nhiều lớp (thay đề xuất ở 14.1); khi chưa có khóa Claude, "Sinh lời sửa" điền chữ mẫu có dấu "…", bị chặn xuất bản cho tới khi người soạn sửa (13.1a, 13.3) |
| 2026-12-22 | **GĐ4 phần 4A Lớp học, bản 0.5.0 (đã test Mức 3 ngày 2026-12-22, chưa thử tay).** Theo Q1–Q3 đã chốt: hồ sơ tài khoản, lớp học, vào lớp bằng mã hoặc lời mời, menu ☰, trang Giáo viên (Lớp của tôi, Tiến độ, Câu sai nhiều, Chi tiết học sinh), CSV; khối của học sinh lấy theo lớp chấp nhận gần nhất (3.2a). Màn Báo cáo Lesson/Unit của giáo viên ở 4B, nghe ghi âm ở 4B. **[Chốt 2026-12-22: chủ dự án duyệt]** các chỗ Spec trước đó chưa ghi: giáo viên có **tên hiện cho học sinh** (Admin nhập), không hiện tên đăng nhập; mã lớp bỏ các ký tự 0 O 1 I L, gõ nhầm các ký tự này không tính là một lần sai; giáo viên mời một tên không có thật vẫn nhận câu trả lời như thường và thấy lời mời đang chờ, để không dò được tài khoản (T11); học sinh từ chối thì lời mời biến mất, giáo viên mời lại được; ô tiến độ là lượt **xong gần nhất**, bài mở lấy nhãn của phần cần chú ý nhất; Hỏi–đáp (60145, 60146) ở trang Giáo viên cũng chỉ có nhãn; giáo viên thấy câu trả lời từng lần và nội dung đúng của câu; SĐT phụ huynh chỉ hiện 3 số cuối, kể cả với Admin; rút đồng ý thì xóa thời điểm đồng ý, nhật ký vẫn giữ; Coach chỉ nhắc về lớp khi học sinh chưa gõ gì; menu và màn Lớp học của học sinh dùng tiếng Việt; "Báo lỗi" chưa hiện trong menu cho tới khi có màn Giám sát ở 4D |
| 2026-12-22 | **Chỉnh giao diện 4A sau khi xem ảnh [Chốt 2026-12-22] (đã qua Mức 3 2026-12-22).** (1) Trang lớp của giáo viên: đổi phần (Học sinh, Tiến độ, Câu sai nhiều) thì dòng báo cũ mất. (2) Màn Lớp học: không có câu báo thì không chừa khoảng trống. (3) Nhập mã của lớp đang có lời mời thì chỉ hiện thẻ xem trước; bỏ xem trước thì lời mời hiện lại. API xem trước trả thêm mã lời mời đang chờ của chính học sinh. |
| 2026-12-22 | **GĐ4 phần 4B Báo cáo và phụ huynh, bản 0.5.1 (đã qua Mức 3 2026-12-22).** Theo Q4, Q5, Q7 đã chốt: báo cáo Lesson và Unit (10.3), hoàn thành Lesson (10.2), khen thưởng nhẹ (12), lưu ghi âm bản cuối của mỗi câu khi có đồng ý (15, T5), tin Zalo Giả lập (10.5), việc chạy theo giờ. **[Chốt 2026-12-22: chủ dự án duyệt]** các chỗ Spec trước đó chưa ghi: "làm tốt" là nhóm dạng bài có từ 3 câu và ít nhất 80% đạt ngay, nêu tối đa 2 nhóm; "cần ôn" là mã có câu từ lần 3, Kept hoặc Practise later ở lượt xong gần nhất, học sinh thấy tối đa 3 mã, giáo viên thấy hết; báo cáo Unit của học sinh chỉ có dòng từng Lesson; xem báo cáo không đóng bài đang làm; lời mừng chỉ hiện lần đầu xong Lesson; huy hiệu và chuỗi ngày chỉ hiện khi đã có (chuỗi từ 2 ngày), ngày đổi lúc 0 giờ Việt Nam, hôm nay chưa học thì chưa tính là đứt; phụ huynh **rút đồng ý ghi âm** thì giáo viên không nghe được ngay và mọi bản đã lưu của em bị xóa hẳn trong khoảng một giờ; ghi âm của lượt bỏ dở bị xóa vì không ai nghe được; tin Zalo gồm tên học sinh, Lesson, số Lesson đã xong của Unit và điểm làm tốt bằng chữ, **không có điểm**; Lesson xong trước khi phụ huynh đồng ý thì không gửi bù; tin lỗi thử lại 5 lần (1, 2, 4, 8 giờ). **Cần chốt trước khi nối Zalo thật:** 10.5 yêu cầu tin có tên học sinh, trong khi quy tắc dự án là không đưa tên người dùng vào dịch vụ bên ngoài; và giờ được phép gửi (hiện gửi mọi giờ) |
| 2026-12-22 | **GĐ4 phần 4C Soạn bài, bản 0.5.2 (đã qua Mức 3 2026-12-22).** Theo 13.1–13.3 và Q8 đã chốt: Kho Task chia theo Unit và Lesson, đổi Task ID, ẩn, khôi phục, xóa hẳn; trình soạn đủ 14 dạng, nháp và xuất bản, xem trước chạy thử; "+ Task"; lời sửa AI nháp (Giả lập điền chữ mẫu có dấu "…") rồi duyệt; cặp liên kết; tải audio và chia đoạn; bảng phủ trường tự sinh từ lược đồ. **[Chốt 2026-12-22: chủ dự án duyệt]** các chỗ Spec trước đó chưa ghi: bấm Xuất bản thì phần chưa lưu được lưu trước; hai người cùng sửa một bài thì người lưu sau được báo, không ghi đè; mở rồi lưu mà không sửa thì không sinh bản mới; ghi âm và AI trong xem trước **luôn là giả lập**, không ghi lượt làm, không tốn hạn mức; khôi phục bài ẩn thì về trạng thái nháp, phải xuất bản lại; lượt làm thử của Admin không cản việc xóa hẳn; xuất bản cả cặp thì bỏ dấu "Cần rà lại" của mã nhận; **audio nhận MP3, M4A, WAV, tối đa 10 MB**, "Gen AI" chưa chọn được; tệp tải lên ở bản nháp thì học sinh chưa nghe được; không tải được tệp thì App chuyển sang phát giả lập và ghi rõ; bài nghe thiếu mốc hoặc thiếu chữ của đoạn thì chưa xuất bản được; đổi Task Form khi đang tạo bài thì xóa nội dung đã nhập nhưng giữ tên và lời dẫn; danh sách Kho Task mặc định hiện mọi khối, giấu bài đang ẩn |
| 2026-12-22 | **Chỉnh giao diện 4B, 4C sau khi xem ảnh [Chốt 2026-12-22] (đã qua Mức 3 2026-12-22).** (1) Khi xong Lesson, chip **See report** ở một hàng, **Enter code** và mũi tên → cùng ở hàng dưới. (2) Trình soạn: các ô trong cùng một khối có khoảng cách. (3) Bài chỉ có một câu ghi "1 item" và nhắc "Answer the item first" (hai chữ mới `common.oneItem`, `choose.nudgeOne`) |
| 2026-12-22 | **GĐ4 phần 4D Cấu hình và giám sát, bản 0.5.3 (đã qua Mức 3 2026-12-22, chưa thử tay).** Theo 13.1 mục 4, 5, 7, 13.1c và Q6 đã chốt: trang Task Form, Kho nội dung phụ chỉ xem, Cấu hình, Giám sát, "Báo lỗi" (500 ký tự, 5 lần mỗi ngày, kèm mã bài đang mở). **[Chốt 2026-12-22: chủ dự án duyệt]** các chỗ Spec trước đó chưa ghi: bấm Xuất bản ở Task Form thì phần chưa lưu được lưu trước; Task Form chỉ lưu mục khác mặc định, nên mục chưa sửa luôn theo chữ của App bản mới; xem trước Task Form chạy trên một bài thật của dạng đó, chọn được bài; Cấu hình **có hiệu lực ngay khi lưu, không có bản nháp**, riêng câu Coach thì học sinh thấy ở lần mở App kế tiếp; tắt một dịch vụ phải xác nhận; ở mẫu tin Zalo Admin chỉ sửa được chữ điền vào bốn ô (tối đa 100 ký tự mỗi ô), khung tin do Zalo duyệt và tên học sinh do App điền; Giám sát chỉ hiện tên đăng nhập, không hiện nội dung tin, số điện thoại hay đầu ra thô của AI, không nghe ghi âm ở đây; tin chờ quá 2 giờ thì cảnh báo việc chạy theo giờ có thể đang dừng; Admin đánh dấu báo lỗi "Đã xử lý" và mở lại được, học sinh không nhận trả lời. **Cần chốt trước khi thử lớp thật:** thời hạn giữ báo lỗi, `audit_log` và `ai_log` |
| 2026-12-22 | **Sửa theo đợt tự rà soát, bản 0.5.4 [Chốt 2026-12-22: chủ dự án ra lệnh viết mã nhóm A] (đã qua Mức 3 2026-12-23).** (1) App hoặc Console hỏng lúc đang vẽ thì hiện màn báo lỗi có nút tải lại. (2) Lần thử đăng nhập và mã lớp được đếm trước khi kiểm; kiểm đúng, hoặc chỉ thiếu mã xác thực, thì trả lại. (3) Đổi mật khẩu: sai mật khẩu hiện tại 5 lần trong 15 phút thì khóa việc đổi 15 phút, đăng nhập không bị khóa theo. (4) Tin mới của Coach được trình đọc màn hình đọc. Mở lại bài làm dở: xem dòng 0.5.5 ngay dưới. **Chưa làm, chờ quyết:** đổi màu để đạt tương phản WCAG AA. |
| 2026-12-22 | **Làm tiếp bài dở, bản 0.5.5 [Chốt 2026-12-22: chủ dự án đổi B2, cho làm tiếp] (đã qua Mức 3 2026-12-23).** Mở lại App mà còn bài đã nộp dở thì Coach hỏi Keep going / Start again (4.5). Thay cho "Bài làm dở không lưu". |
| 2026-12-23 | **Đổi 3 màu để đạt tương phản WCAG AA, bản 0.5.6 [Chốt 2026-12-23: chủ dự án duyệt màu] (đã qua Mức 3, chủ dự án duyệt ảnh 2026-12-23).** (1) Chữ phụ màu xám `#6b7280` thành `#646B78`. (2) Viền ô nhập chữ `#D5D9E0` thành `#858B96`; viền card, nút, chip và ô chọn giữ nguyên. (3) Chữ Script chưa đọc tới `#c4c9d2` thành `#6b7280`; lựa chọn đã khóa và ô chưa tới lượt giữ màu cũ. |
| 2026-12-23 | **Giao diện học sinh theo hình thức bài mẫu 60111, bản 0.5.7 [Chốt 2026-12-23: chủ dự án duyệt cả 5 mục và yêu cầu có khung trên máy tính] (đã qua Mức 3, chủ dự án duyệt ảnh 2026-12-23, chưa thử tay).** (1) Đầu trang hiện mã và tên bài đang làm. (2) Nút chính nền tím, chữ trắng. (3) Avatar Coach và học sinh là hình vẽ. (4) Bong bóng học sinh, nút mở keypad nền hồng nhạt `#F9E8F0`. (5) Dòng báo lỗi của card làm bài nằm cùng hàng với Submit; lề quanh dòng trạng thái cuối card ngắn lại, vẫn giữ chỗ. (6) Trên máy tính App có khung (5.1). Không lấy lại Back to book, thanh phần trăm, keypad 4 số, pháo giấy của bài mẫu. |
| 2026-12-23 | **Card thẳng cột với bóng thoại Coach, bản 0.5.8 [Chốt 2026-12-23: chủ dự án yêu cầu] (chủ dự án duyệt ảnh, chưa chạy test).** Trong khung chat của học sinh, mép trái mọi card trùng mép trái bóng thoại Coach (chừa cột avatar 40px); mép phải giữ nguyên. |
| 2026-12-23 | **UI/UX học sinh đợt C1 và C2, bản 0.5.10 [Chốt 2026-12-23: chủ dự án duyệt Kế hoạch C mục 12.6, đợt C1 và C2] (đã viết, chưa kiểm tra).** C1: đầu trang thêm Unit, Lesson; lời chào và hướng dẫn chung một bong bóng, lời nhắc mã lớp ngắn lại; card làm bài ghi "3/5 answered" thay "5 items", "5 parts"; cả ô bảng bấm được; dòng trạng thái cuối card nằm trong lề đáy; ở bước sửa, hàng không bấm được cao 32px. C2: nút ghi âm nền tím; nút nghe nền hồng nhạt; card kết thúc có Coach vui và dấu ✓; avatar vẽ lại; nền chat trắng ngả hồng. |
| 2026-12-23 | **UI/UX trang Admin đợt D1–D3, bản 0.5.11 [Chốt 2026-12-23: chủ dự án duyệt Kế hoạch D mục 12.7 và các đề xuất Q1–Q5] (đã qua Mức 3, chủ dự án duyệt ảnh [Chốt 2026-12-23]).** Mỗi dòng một nút và menu ⋯; chỉ nêu trạng thái khác bình thường; hộp hỏi và câu báo nổi dùng chung; mật khẩu tạm trong hộp riêng; đầu trang một hàng; trình soạn có thanh dính, mục lục, tới đúng ô có lỗi, Ctrl/Cmd + S, Bài trước và Bài sau; địa chỉ riêng cho từng trang và bài; làm nhiều bài cùng lúc; Xóa hẳn phải gõ lại mã; câu Coach chia 7 nhóm; Giám sát viết chi tiết bằng tiếng Việt; màn hẹp dùng menu và danh sách thẻ. Đổi chữ: "ghi đè" thành "chữ riêng", "TOTP" thành "xác thực hai bước". Sửa 5.2, 13.1, 13.1c. |
| 2026-12-23 | **Trang Admin sau đợt D4, bản 0.5.12 (sửa lỗi trong phạm vi Kế hoạch D đã chốt; đã qua Mức 3, chủ dự án duyệt ảnh [Chốt 2026-12-23]).** Nút vừa bấm bị gỡ hay bị mờ thì tiêu điểm về tiêu đề của trang đang mở. Bảng Lớp học ở màn hẹp thành thẻ. Nhật ký sửa hồ sơ ghi rõ phụ huynh đồng ý hay không đồng ý ở từng mục. |
