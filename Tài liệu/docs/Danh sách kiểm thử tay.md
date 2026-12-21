# GSEC6 – Danh sách kiểm thử tay

> **Ghi 2026-12-21:** mục 0–9 viết cho bản phác thảo; các chỗ trái Spec v2 đã sửa (đánh dấu *sửa 2026-12-21*). Mục 0 đổi sang cách chạy App. Viết lại đầy đủ theo App v2 ở GĐ4 (Kế hoạch v2, K6).

Cách ghi: sau mỗi mục ghi **OK**, **Lỗi** (kèm mô tả/ảnh) hoặc **Ý kiến** (muốn đổi). Mục nào ghi Lỗi/Ý kiến sẽ thành task chỉnh sửa ở vòng sau.

## 0. Chuẩn bị

| # | Việc |
|---|---|
| 0.1 | Mở App học sinh (dev: `http://localhost:5190`, hoặc staging), đăng nhập bằng tài khoản học sinh thử, bấm **Ctrl+F5** *(sửa 2026-12-21; bản phác thảo cũ: `http://localhost:8765/Phác thảo dạng gốc/`)* |
| 0.2 | Chọn khổ điện thoại: 375×812 (Viewport → Mobile) |
| 0.3 | Các bước "Demo → Submit" làm trong **xem trước của Admin** (trình soạn hoặc trang "+ Task", có Demo / Skip audio, Spec 13.1); App học sinh không có nút Demo *(sửa 2026-12-21)* |
| 0.4 | Thử cả chế độ **Speak** (mặc định, giả lập ghi âm) và **Type** (gõ thật) ở mọi bài có hai chế độ |

## 1. Kiểm tra chung (làm với 2–3 mã bất kỳ)

| # | Việc | Cần quan sát |
|---|---|---|
| 1.1 | Khoảng cách đáy | Tin mới (bong bóng, card) luôn cách ô nhập khoảng cố định |
| 1.2 | Chiều cao | Tiêu đề card và bong bóng một dòng cùng cao (≈40px) |
| 1.3 | Đổi mã giữa chừng | Đang làm dở, nhập mã khác → hỏi Keep going / Switch; Switch thì bài cũ biến mất, không có tiếng/micro còn chạy |
| 1.4 | Mã sai | Nhập "99999" → báo không tìm thấy, bài đang làm không bị mất |
| 1.5 | Keypad | Chip Lesson, dấu ✓ khi xong, đường kẻ mờ, nút × không viền, nút mở keypad màu xám |
| 1.6 | Màu và nút | Nút xám, chip xám, ô số viền tím; không còn nút tím/xanh lá nổi bật |
| 1.7 | Card kết thúc | "Congratulations!" + dòng nhỏ đúng kiểu chấm; icon Reset ở góc phải; mũi tên Next trong chat; See details có tam giác |
| 1.8 | Reset | Bấm Reset ở card kết thúc → làm lại từ đầu, không hỏi xác nhận |
| 1.9 | Không lộ đáp án | Không có nút Show answer ở bất kỳ bài nào; đáp án chỉ có ở card kết thúc |
| 1.10 | Nút Tiếng Việt | Chỉ có từ gợi ý 2; bấm thì dòng tiếng Việt hiện trong ô gợi ý |
| 1.11 | Ô nhập "Ask your Coach" | Gõ chữ bất kỳ → Coach trả lời mẫu; gõ mã 5 số → mở bài |

## 2. Dạng Chọn (Cả bài, Khóa)

Cách làm sai có chủ ý: bấm **Demo** (điền sẵn có một vài câu sai) rồi **Submit**.

| Mã | Việc | Cần quan sát |
|---|---|---|
| 60113 | Demo → Submit → sửa hai câu | First try 3 cột có câu trả lời của em; card sửa dùng chung; gợi ý 2 bậc, câu sai khóa dần; đáp án đầy đủ chỉ hiện ở card kết thúc (không có nút Show answer) |
| 60114 | T/F | Hai cột T/F; kết thúc có đáp án đầy đủ |
| 60121 | Ngân hàng từ, mỗi từ dùng 2 lần | Số ×n giảm khi dùng; First try 2 cột; ô sửa 4 từ |
| 60151 | Nối A/B/C | Nhãn kèm tên trường |
| 60171 | Ngân hàng, 2 từ thừa | Từ thừa không bị khóa sai |
| 60182 | Có audio | Card Listen → "I'm ready" → làm bài; bước sửa có nhắc nghe lại |
| 60112 | Bài nghe tổng, chọn A–H | Lượt 1: bấm play → nút thành Stop; bấm Stop giữa chừng → thanh về 0, Play lại phát từ đầu; thanh **không kéo được**, **không có mốc**. Nghe hết (~20 giây) → mới hiện bảng. Lượt 2: thanh kéo được, hiện 8 gạch đứng mỏng trên thanh, số nhỏ bên dưới; bấm gạch hoặc số → chỉ nghe đoạn đó rồi dừng; Stop giữ vị trí. Làm xong bài: mở See details → **Script** → Play: chữ tô sáng theo audio; Stop; đổi mã khác thì audio dừng |
| 60182 | Bài nghe tổng (dài ~40 giây) | Như 60112; dùng "Skip audio" ở Admin view nếu không muốn đợi |
| 60123 | Bài nghe tổng, chọn a hay b (ký hiệu âm xem trong sách) | Giống 60112 (thanh hai lượt, 8 mốc); ma trận hai cột |
| 60186 | Think & Act | Chọn một lựa chọn hoặc "Other idea…" → "Saved!" (không phải Congratulations), không có điểm |

## 3. Dạng Sắp xếp

| Mã | Việc | Cần quan sát |
|---|---|---|
| 60164 | Demo → Submit | First try đúng thứ tự em nhập; dải sửa `4 ? ? 1✓ 3✓`; ô số 1 2 3 5 cố định kích thước, số đúng thì xám; **không tự điền ô cuối**; không có Show answer, thứ tự đúng chỉ ở card kết thúc *(sửa 2026-12-21)* |
| 60144 | Hai hội thoại | Hai hàng ô riêng; chạm chữ ở dãy B khi đang chọn dãy A → vào đúng dãy; First try tách theo dãy; card sửa ghi "Conversation A · Place 2" |
| 60163 | Speak (mặc định), Type | Dải ô đầu card; câu 2 và 4 sai khi dùng Demo/Speak → card chuyển sang sửa **trong cùng card**, có "You said"; đổi Speak/Type khi đang sửa → card không nhảy; không có chế độ Tap *(sửa 2026-12-21)* |

## 4. Dạng Trả lời ngắn

| Mã | Việc | Cần quan sát |
|---|---|---|
| 60131 | Demo → Submit | First try 2 cột; ô sửa có 1–2 chỗ trống (câu 7, 8) |
| 60174 | Speak/Type | Câu 3 sai khi Speak → sửa trong card; các câu đúng đi tiếp sau ~0,7 giây |
| 60134 | Type: câu 2 "He never arrive late for school." | Hiện "You said"; gợi ý theo chủ ngữ; chấp nhận cả "He…" và "Minh…" |

## 5. Dạng Nói theo mẫu

| Mã | Việc | Cần quan sát |
|---|---|---|
| 60125 | Câu 2 lần 1 được 62/100 | Dải ô đầu card hiện điểm; dòng "62/100 · Not yet."; gợi ý 1 là mẹo âm; lần 2 → 81 đạt; ô câu 2 màu cam; kết thúc "Average score 83/100" |
| 60126 | Line 3 lần 1 được 58/100 | Chant: ngưỡng 65; kết thúc "Average score 86/100" |
| 60125 | Cố tình không đạt 3 lần (Record → Again…) | Nút "Move on · practise later" xuất hiện ở lần 3; ô xám; See details ghi nhãn xám "Practise later" |

## 6. Dạng Sản phẩm mở

| Mã | Việc | Cần quan sát |
|---|---|---|
| 60115 | Câu 2 (AI note) | Góp ý nằm trong ô gợi ý; nút "Keep my sentence" có từ lần 1; ô Keep màu xám |
| 60116 | Làm trọn bài | Card nguồn giữ phía trên; hai lượt "Your talk" → "Coach's question"; không còn card điểm riêng; card kết thúc chỉ có nhãn từng tiêu chí (Ready ✓ / Improved ✓ / Kept), **không có số điểm** *(sửa 2026-12-21)* |
| 60166, 60176 | Study with AI | Nguồn dạng đoạn (60166), dạng thẻ 7 dòng (60176) |
| 60145 | Câu 4 lần 1 sai | Câu hỏi trong bóng Coach; sửa trong card; "4 of 5 on the first try" (số câu thật của bài) |
| 60146 | Hỏi AI | Câu hỏi chưa đủ ("Friend's name?") → gợi ý, sửa trong card; câu hỏi đạt → bong bóng You (câu hỏi) rồi bong bóng Coach **trả lời bằng chữ**, không có phần nghe, không có bước gõ lại thông tin; Next question / Finish; cố tình sai 3 lần → "Move on · practise later", bong bóng vàng "Example question" *(sửa 2026-12-21)* |
| 60154 | Biểu mẫu 4 dòng | Chọn trường (nút), điền, Demo → Submit; First try có ✓ và •; sửa dòng "Reason 1" |
| 60175 | Biểu mẫu 7 dòng | Dòng "Three facilities" bị đánh dấu •; Keep it; "Saved for 60176" |
| 60165 | Viết đoạn | Speak: lần 1 thiếu ý "I like" (38 từ) → nhắc số từ + sửa; Type: gõ đoạn ngắn đủ ý → vẫn đạt, chỉ nhắc số từ; ô nhập đếm từ khi gõ |

## 7. Chuỗi nối tiếp

| # | Việc | Cần quan sát |
|---|---|---|
| 7.1 | 60115 → 60116 | Bài viết ở 60115 hiện lại ở card nguồn của 60116 |
| 7.2 | 60165 → 60166 | Đoạn văn hiện đúng ở 60166 |
| 7.3 | 60175 → 60176 | Thẻ hiện đúng ở 60176 |
| 7.4 | 60154 → 60155 | Ghi chú đã lưu hiện ở card "Your plan · 60154" của 60155; chưa làm 60154 thì hiện ghi chú mẫu có nhãn "Demo notes" *(sửa 2026-12-21)* |
| 7.5 | Làm xong rồi tải lại trang | Dấu ✓ ở keypad còn; bài làm dở thì mất |

## 8. Câu hỏi cần bạn trả lời khi kiểm thử

1. Màu ô dải (xanh / cam / xám) có đủ phân biệt không, nhất là ô "Practise later / Kept" xám?
2. Ô gợi ý và "You said" chồng nhau có chật không ở khổ nhỏ?
3. "Keep my sentence/paragraph/talk" có đủ rõ, hay dễ bấm nhầm vì xuất hiện từ lần 1?
4. Dạng Nói: dải ô hiện điểm có dễ đọc không, hay thà hiện ✓ và đưa điểm vào card kết thúc?
5. Có chỗ nào Coach nên nói thêm khi sai lần 2, lần 3 (lời động viên)?
6. Đường kẻ ngăn trong card sửa lỗi đã đủ thấy chưa?
7. Có chỗ nào trên điện thoại nhỏ (320px) bị tràn hoặc phải cuộn ngang không?

## 9. Cách đưa phản hồi cho mình

Mỗi lỗi hoặc ý kiến ghi theo mẫu: `[mã] [bước] → điều thấy → điều muốn`. Ví dụ: `60125 câu 2 lần 1 → ô dải hiện 62 chữ nhỏ khó đọc → chỉ hiện ✓/•`. Ảnh chụp màn hình thì càng tốt. Mình sẽ gom thành danh sách task chỉnh và làm theo thứ tự bạn chọn.

## 10. Console: Task Form và Kho Task (B5–B6, v0.8.5–0.8.6)

Mở console (`http://localhost:5191`), đăng nhập Admin.

| # | Việc | Cần quan sát |
|---|---|---|
| 10.1 | Menu | Nhóm Nội dung còn Kho Task, Task Form, Kho nội dung phụ; không còn Cấu trúc sách; mở `#/book` thì về Kho Task |
| 10.2 | Task Form → danh sách | 14 form, khuôn · chấm, số mã (cộng lại 47 khi mới nạp dữ liệu ban đầu), bản đang dùng, nháp, số bài ghi đè |
| 10.3 | Mở từng form (14 form) · tab Chữ | Mỗi khóa có ghi chú "hiện ở đâu" đúng; tìm kiếm, nhóm gập, "Chỉ khóa đã sửa"; xóa một biến `{n}` thì báo lỗi ngay và không lưu được |
| 10.4 | Tab Tham số | Nói theo mẫu: bảng ngưỡng Word/Sentence/Line; Viết theo khung: cách nhập; Nói với AI: thời lượng câu 2; Chọn ma trận: bảng/hộp; "Về mặc định" gỡ giá trị |
| 10.5 | Tab Cấu trúc, Mã đang dùng | Cấu trúc chỉ xem; danh sách mã bấm được sang trình soạn; bài có ghi đè có dấu |
| 10.6 | Lưu nháp → Xem trước → Xuất bản | Xem trước thấy chữ mới và dòng "Đang dùng Task Form nháp"; Xuất bản hỏi lại, nêu số mã; App học sinh mở mã mới thấy chữ mới. Trả lại mặc định sau khi thử |
| 10.7 | Kho Task | Nhóm theo Lesson, mã tự xếp theo Task ID, không còn nút ↑ ↓ hay kéo thả; sửa tên Lesson rồi Lưu tên Lesson |
| 10.8 | Trình soạn · Task ID | Ô Task ID sửa được kể cả mã đã xuất bản. Gõ mã đã có (vd 60185) thì báo ngay "đã có trong Kho Task"; gõ mã sai (Task 0, Lesson 0, khối ngoài 6–9) thì báo lỗi; mã ở Unit khác là hợp lệ *(sửa 2026-12-21 theo Spec 3.2a)*; gõ mã trống thì báo chưa có và hiện nút Đổi Task ID. Đổi xong: mở mã mới, Kho Task xếp đúng chỗ, học sinh mở được mã mới. (Thử trên bản sao D1 hoặc trả lại mã cũ sau khi thử) |
| 10.9 | Trình soạn · Ghi đè Task Form | Ô "Theo Task Form" hiện giá trị của Task Form hiện tại; khối Ghi đè: sửa một chữ thì có dấu "Đang ghi đè", "Về theo Task Form" gỡ; lưu rồi học sinh thấy chữ riêng ở đúng bài đó |
