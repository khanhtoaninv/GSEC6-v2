# GSEC6 – Danh sách kiểm thử tay

> **Ghi 2026-12-21:** mục 0–9 viết cho bản phác thảo; các chỗ trái Spec v2 đã sửa (đánh dấu *sửa 2026-12-21*). Mục 0 đổi sang cách chạy App. Viết lại đầy đủ theo App v2 ở GĐ4 (Kế hoạch v2, K6).

Cách ghi: sau mỗi mục ghi **OK**, **Lỗi** (kèm mô tả/ảnh) hoặc **Ý kiến** (muốn đổi). Mục nào ghi Lỗi/Ý kiến sẽ thành task chỉnh sửa ở vòng sau.

## GĐ1 (App v2, bản 0.2.x) — duyệt tay của chủ dự án

Viết theo Kế hoạch v2 mục 12.1.3 (mục 7: duyệt nội dung đợt 2 và chạy thử trên điện thoại). Các mục 0–9 bên dưới là của bản phác thảo, chỉ tham khảo khi duyệt GĐ1.

**Chuẩn bị:** ở thư mục gốc chạy `pnpm db:migrate`, `pnpm seed`, rồi `pnpm account:create student <tên> "<Họ tên>"` và `pnpm account:create admin <tên>` (ghi lại mật khẩu tạm), rồi `pnpm dev`. Máy tính: App học sinh `http://localhost:5180` (Viewport → Mobile 375×812), Console `http://localhost:5181`. Điện thoại: địa chỉ `Network:` mà Vite in ra (README, mục "Thử trên điện thoại").

| # | Việc | Cần quan sát |
|---|---|---|
| G1.1 | Đăng nhập học sinh bằng mật khẩu tạm | Màn đăng nhập (ảnh duyệt ở `docs/Ảnh GĐ1/`); sau đó buộc sang màn "New password"; mật khẩu mới < 8 ký tự, trùng mật khẩu tạm, nhập lại khác đều báo rõ |
| G1.2 | Nhập sai mật khẩu 5 lần | Lần thứ 6, kể cả đúng mật khẩu, báo "Too many tries. Try again in 15 minutes." |
| G1.3 | Chat mở đầu | Coach chào theo tên; dòng tiếng Việt nhỏ; nút keypad xám góc phải; nút đăng xuất cạnh đó (tạm, thay menu ☰ ở giai đoạn sau) |
| G1.4 | Gõ `113`, `60113`, `999`, `1234`, một câu hỏi bất kỳ, `60110` | Mở 60113; mở 60113; "No task ends in 999"; nhắc mã 5 số; câu cố định `chat.fixed`; "This task opens in a later version" |
| G1.5 | Keypad | 5 ô số + bàn phím; chip Lesson (mã + ✓ khi xong); gõ 3 số cuối hiện tên bài, Open bật; đủ 5 số hợp lệ thì Open bật |
| G1.6 | Làm 60113: bấm Submit khi chưa chọn hết | Nút Submit đổi nền cam "Answer all 6 items first" khoảng 2,6 giây; ô trống viền cam; card không đổi chiều cao |
| G1.7 | Làm 60113 có câu sai | First try: dải ô có câu trả lời của em, ✓/✗; Coach "Nice try! Let's fix the marked ones."; Try again "Item 2 · 1 of n"; chạm là nộp; lựa chọn sai bị khóa (✗ mờ); từ lần sửa 2 có "Tiếng Việt" |
| G1.8 | Xong bài | Card "60113 complete ✓", Congratulations!, dòng "x of y on the first try" hoặc "Perfect — first try!"; See details có nhãn 1st try ✓ / 2nd try ✓…; card Try again biến mất; Coach "Ready for the next one? 60114" + chip Enter code và → |
| G1.9 | Reset ở card kết thúc | Làm lại từ đầu, không hỏi |
| G1.10 | Đang làm dở, nhập mã khác | Coach hỏi Keep going / Switch; Switch thì card cũ thu thành dòng "60113 · not finished" |
| G1.11 | Bài ngân hàng 60121, 60143, 60171 và bài ghép 1–1 60112, 60141, 60153 | Dải ô số + lưới chữ; ×n giảm khi dùng; chữ dùng hết nền xám nhưng vẫn bấm được để chuyển sang ô đang chọn *(sửa 2026-12-22)*; bước sửa khóa chữ đã thuộc câu khác |
| G1.12 | Bài nghe 60111, 60112, 60123, 60161, 60162, 60182, 60183 | Card Listen trước; Stop giữa chừng ở lượt 1 về 0; nghe hết mới hiện bảng đáp án; lượt 2 kéo được, có mốc đoạn; ở bước sửa card Listen đi theo; card kết thúc có mục Script (chạm chữ để nghe từ đó). Audio là **giả lập** (không có tiếng) |
| G1.13 | 60186 (Think & Act) | Chọn một ý hoặc "Other idea…" (phải viết chữ); Save → Saved!, "Your choice is saved" |
| G1.14 | Mép card | Ở mọi bước, mép dưới tin hoặc card mới nhất cách ô nhập khoảng cố định (26px); cuộn lên đọc thì không bị kéo xuống |
| G1.15 | Điện thoại thật: một iPhone (Safari) và một Android cũ (Chrome) | Bàn phím ảo không che ô nhập; cuộn chat mượt; mép card vẫn đứng yên khi bàn phím bật/tắt |
| G1.16 | Console: đăng nhập Admin | Tài khoản: tạo học sinh (mật khẩu tạm hiện một lần), đặt lại mật khẩu, khóa (có hỏi xác nhận) và mở lại; Kho Task: 34 bài theo Task ID, Xuất bản / Gỡ xuất bản, bài còn lỗi kiểm không xuất bản được; nút 36/28 |
| G1.17 | Nội dung đợt 2 | Đọc `docs/Nội dung đợt 2.md` theo Lesson, so với sách: đáp án, gợi ý 3 bậc, câu đầy đủ; đặc biệt các mục **GIẢ ĐỊNH** (tranh 60112, 60172, 60181; script tự viết 60161, 60162, 60183; 8 từ của 60112 và 60123) |

## GĐ2 (App v2, bản 0.3.x) — duyệt tay của chủ dự án

Viết theo Kế hoạch v2 mục 12.2.5 (mục 7). GĐ2 thêm 7 mã: Sắp xếp theo nhãn 60144, 60164; Điền chỗ trống 60131; Từng đơn vị 60133, 60134, 60163, 60174. Ảnh các màn: `docs/Ảnh GĐ2/`.

**Chuẩn bị:** lấy bản mới nhất, chạy `pnpm install`, `pnpm seed` (60133, 60134, 60144 là nội dung mới; `pnpm seed` xóa nội dung và **lượt làm cũ** của D1 cục bộ rồi nạp lại; tài khoản thử giữ nguyên), rồi `pnpm dev`. Không có migration mới. **Speak là giả lập:** App không xin quyền micro, không thu tiếng; bấm dừng xong thì tự gõ câu vừa nói.

| # | Việc | Cần quan sát |
|---|---|---|
| G2.1 | 60164: mở bài | Dãy ô vị trí, câu 4 đứng đầu là ô xám không bấm được; hàng nhãn đứng yên. Chạm nhãn thì vào ô đang chọn, ô kế được chọn; nhãn đã dùng nền xám |
| G2.2 | 60164: điền đủ rồi chạm một nhãn đã dùng | Nhãn chuyển sang ô đang chọn, ô cũ thành trống; bấm Submit thì nhắc "Fill all places first", card không đổi chiều cao |
| G2.3 | 60144: hai hội thoại, xếp sai vài chỗ ở Conversation A | Một nút Submit chung; First try hiện ✓/✗ từng dãy; Try again ghi "Conversation A · Place 1 · 1 of 3"; chạm nhãn là nộp; nhãn đã đúng chỗ và nhãn vừa thử sai bị khóa |
| G2.4 | 60144, 60164: card kết thúc | "x of y on the first try" đếm theo **vị trí** (60164 tính trên 4, không tính câu cố định); See details: "Order b – c – d – a", nhãn lượt **theo dãy**, rồi các câu theo đúng thứ tự |
| G2.5 | 60131: điền chỗ trống bằng bàn phím | Câu 7, 8 có hai ô; Enter sang ô kế, không nộp (Spec 8.3); thiếu ô thì nhắc "Fill in every blank first" |
| G2.6 | 60131: sửa sai ba lần liền ở một câu | Gợi ý 1/3, 2/3, 3/3 (từ 2/3 có "Tiếng Việt"); từ lần sửa 3 có dòng "Open your book and read this part again."; nhãn "4th try+" ở See details |
| G2.7 | 60163, chọn Type, câu 1 đúng | Một card cho cả bài, "Sentence 1", "1/5"; đúng thì "✓ Correct" khoảng 0,7 giây rồi sang câu 2; câu chưa tới lượt là ô nét đứt, không bấm được; ô gõ, Enter là gửi (Spec 8.3) |
| G2.8 | 60163, câu 2 gõ sai | Chính card đó hiện gợi ý; câu vừa gõ còn trong ô để sửa tiếp; không mọc card mới |
| G2.9 | Đang sửa câu 2, gõ dở, bấm ô 1 rồi bấm lại ô 2 | Ô 1: câu đã trả lời và nhãn lượt, chỉ xem; quay lại ô 2 thì chữ gõ dở và gợi ý còn nguyên |
| G2.10 | 60133 bằng Speak | Bấm mic → đếm giây → bấm dừng → "Converting…" → ô You said **trống**; gõ câu vừa nói; chỉ chấm sau khi bấm **That's right**; Again (icon) thu lại |
| G2.11 | Đổi Speak ⇄ Type giữa bước sửa; thoát rồi mở lại bài cùng dạng | Không mất gợi ý và số lượt; máy nhớ cách nhập lần trước |
| G2.12 | Sau câu cuối của bài Từng đơn vị | Card ở lại với tiêu đề "Your answers" và dòng "Tap a number to look back at your answers."; card kết thúc hiện bên dưới; See details có câu đúng và lời giải thích ngắn dưới mỗi câu |
| G2.13 | Viết cách khác vẫn đúng: 60133 câu 1 "Usually, I do my homework after dinner", câu 3 với "don't"; 60134 dùng "Minh" thay "He"; 60174 "7:15" thay "7.15"; bỏ dấu chấm, viết thường | Đều được chấm đúng. Câu nào đúng mà App báo sai thì ghi lại nguyên văn để bổ sung |
| G2.14 | Reset và Switch ở 60164, 60131, 60163 | Như G1.9, G1.10; đang ghi âm mà Switch thì lần ghi dừng |
| G2.15 | **Điện thoại thật** (một iPhone Safari, một Android Chrome): 60131, 60163 | Bàn phím ảo không che ô đang gõ; gõ xong một câu, sang câu kế thì bàn phím giữ nguyên và card không nhảy; bật/tắt bàn phím thì mép card vẫn sát ô nhập |
| G2.16 | Nội dung đợt 3 | Đọc `docs/Nội dung đợt 3.md` (60133, 60134, 60144), so với sách: đáp án, các cách viết được nhận, gợi ý 3 bậc |
| G2.17 | Đáp án đợt 2 đã sửa theo tranh: 60112, 60172 | 60112: tranh A–H = cặp, thước, máy tính, hộp bút, com-pa, bút chì, tẩy, gọt bút chì; 60172 = b, a, c, b, b |

## GĐ3 phần 3A (App v2, bản 0.4.x) — duyệt tay của chủ dự án

Viết theo Kế hoạch v2 mục 12.3.6 và 12.3.7. GĐ3 thêm 17 mã, App mở đủ **47 mã**: Nói theo mẫu 60124, 60125, 60126; Hỏi–đáp 60145, 60146; Viết theo khung 60115, 60135, 60184; Đoạn văn 60165; Biểu mẫu 60154, 60175; Study with AI 60116, 60136, 60155, 60166, 60176, 60185. Ảnh các màn: `docs/Ảnh GĐ3/`.

**Chuẩn bị:** lấy bản mới nhất, chạy `pnpm install`, `pnpm db:migrate` (có migration mới 0002), `pnpm seed` (xóa nội dung và **lượt làm cũ** của D1 cục bộ rồi nạp lại; tài khoản thử giữ nguyên), rồi `pnpm dev`. Thử trên Chrome máy tính có micro, khổ 375×812.

**Cái gì là giả lập:** micro thu thật, nhưng chưa có gì gửi ra ngoài. Chuyển thành chữ luôn trả trống nên học sinh tự gõ câu vừa nói; điểm phát âm là số đặt sẵn, mỗi lần đọc lại cộng 12; AI xét bài bằng từ khóa. Vì vậy **chưa đánh giá được chấm đúng hay sai**, chỉ duyệt luồng, chữ và giao diện.

**Đổi dịch vụ để thử lỗi:** `pnpm services` xem cấu hình; `pnpm services ai=off` tắt AI, `ai=simulated` bật lại; `stt`, `pronunciation` làm tương tự; `audioSecondsPerDay=5` để hết thời lượng nhanh (mặc định 900), `aiPerTask=1` để hết lượt AI nhanh (mặc định 30).

### Micro

| # | Việc | Cần quan sát |
|---|---|---|
| G3.1 | 60163, Speak: bấm mic lần đầu | Trình duyệt chỉ xin quyền **lúc bấm mic**, không xin khi mở App hay mở bài; đếm giây; bấm dừng thì biểu tượng micro của trình duyệt tắt |
| G3.2 | Thu xong, bấm nút tròn nghe lại giữa Again và That's right | Nghe đúng tiếng vừa thu; Again thì bản cũ mất |
| G3.3 | Chặn micro trong trình duyệt rồi bấm mic | "The microphone is blocked. Allow it in your browser, then tap the mic again."; đổi sang Type làm tiếp được |
| G3.4 | Đang thu thì: xem lại câu khác; gõ mã khác rồi Switch; chuyển sang app khác | Lần thu bị bỏ, micro tắt; trường hợp cuối báo "Recording stopped. Tap the mic to start again." |
| G3.5 | `audioSecondsPerDay=5`, thu quá 5 giây | "You have used all your recording time for today…"; không tính là một lần làm |

### Nói theo mẫu và Hỏi–đáp

| # | Việc | Cần quan sát |
|---|---|---|
| G3.6 | 60125: mở bài | Card "Listen to the model" ở trên (giả lập, chưa có tiếng); card dưới ghi "Read sentence 1 from your book.", **không in câu luyện đọc** |
| G3.7 | 60125: đọc cả bốn câu | Câu 1 được 84; câu 2 được 66, dưới mức 70 nên "Not yet." và gợi ý 1/3; đọc lại được 78 thì qua. Card kết thúc "Average score 83/100 · simulated"; See details mới hiện chữ của từng câu |
| G3.8 | 60124: thanh ô | Tám ô xếp hai hàng, có điểm và dấu; chạm ô đã đọc để xem lại điểm |
| G3.9 | `pronunciation=off`, đọc một câu ở 60125 | "Scoring is not working right now…"; nút Move on hiện ngay; đơn vị bỏ qua ghi "Not checked", không kéo điểm trung bình xuống |
| G3.10 | 60145: trả lời "Nam", rồi "His name is Nam." | Lần đầu nhắc "Use a full sentence."; lần sau đạt, cặp Coach/You nằm phía trên card. Nút nghe câu hỏi dùng giọng của máy; máy không có giọng tiếng Anh thì không có nút |
| G3.11 | 60145: sai ba lần liền ở câu 2 | Move on chỉ hiện cùng gợi ý 3/3; bấm thì hiện câu mẫu màu vàng, nhãn Example |
| G3.12 | 60146: hỏi "What's your friend's name?" | Coach trả lời bằng chữ sau khi câu hỏi đạt; nhắc ghi vào sách; bấm Next question sang câu sau. Bấm Move on thì Coach vẫn trả lời câu hỏi mẫu |

### Bài mở

| # | Việc | Cần quan sát |
|---|---|---|
| G3.13 | 60115: câu 1 gõ "Big school" | "One thing to check." và một góp ý; "Keep my sentence" có **ngay lần đầu**; sửa đạt thì nhãn "Improved ✓", giữ thì "Kept, with a note" |
| G3.14 | 60115: một câu gửi bốn lần không đạt | Lần sau chỉ còn "Keep my sentence", không gửi lại được nữa |
| G3.15 | 60165: gõ "I like my school." rồi viết đủ ý | Dải ba tiêu chí: có ý nào sáng ý đó; dòng đếm từ chỉ nhắc 40–50, viết ngắn hơn không bị tính sai |
| G3.16 | 60154: chọn Pine Hill School, Reason 1 ghi "It has smart boards", các dòng khác ghi đúng | First try "1 to check"; góp ý nói đây không phải chi tiết về Pine Hill School; "Keep it" giữ nguyên được |
| G3.17 | 60154, 60175: thiếu một dòng rồi Submit; mic nhỏ cạnh ô | "Fill in every line first", card không đổi chiều cao; mỗi lúc chỉ một mic chạy |
| G3.18 | 60175: "library and garden" ở Three facilities | "This line needs 3 items."; "library, garden, pool" thì đạt |
| G3.19 | 60175: vừa mở, khổ 375×812 | Card 7 dòng cao hơn khung chat nên hiện từ đỉnh (Spec 4.2), nút **Submit bị che một phần**, phải cuộn. Ghi ý kiến: để vậy hay thu gọn |
| G3.20 | `ai=off`, gửi một câu 60115 và nộp 60154 | "The AI checker is not working right now…", chữ không mất; giữ được bài, nhãn "Not checked"; biểu mẫu có "Save without a check". `ai=simulated` lại thì gửi bình thường |
| G3.21 | Card kết thúc của cả 12 bài mở | "4 sentences saved for 60116", "Paragraph saved for 60166", "Saved for 60155"; chỉ có nhãn, **không có con số điểm nào** |
| G3.22 | Mạng chậm (Chrome DevTools → 3G), bằng Type: gửi câu 1 của 60115 rồi gõ ngay câu 2, gõ nối sau câu cũ hoặc chọn hết rồi gõ đè | Chữ gõ trong lúc chờ ở lại trong ô khi card sang câu 2; câu 1 không bị mang theo. Nút Submit khóa tới khi có kết quả |

### Study with AI và dữ liệu liên kết

| # | Việc | Cần quan sát |
|---|---|---|
| G3.23 | 60136 khi chưa làm 60135 | Coach nhắc bằng hai câu (Anh, Việt); card nguồn ghi "Demo notes"; vẫn làm được |
| G3.24 | Làm xong 60115 rồi mở 60116 | Card nguồn ghi "Saved by you" và đúng các câu vừa viết |
| G3.25 | 60116: Start speaking, trả lời Question 1 và 2 bằng mic | Không gõ thay được khi micro chạy tốt; bốn tiêu chí ở See details chỉ có nhãn |
| G3.26 | 60116 với micro bị chặn | Có ô "Or type what you said here."; tiêu chí phát âm ghi "Not checked" |
| G3.27 | Gõ lại 60115 nhưng chưa làm xong, mở 60116; sau đó làm xong 60115, bấm **Reset**, mở 60116 | Lần đầu vẫn thấy bài cũ; sau Reset thì về "Demo notes" |
| G3.28 | Năm cặp còn lại: 60135→60136, 60154→60155, 60165→60166, 60175→60176, 60184→60185 | Đúng bài vừa lưu; ba kiểu card nguồn: danh sách, thẻ, đoạn văn |

### Điện thoại và nội dung

| # | Việc | Cần quan sát |
|---|---|---|
| G3.29 | **Điện thoại thật** (iPhone Safari, Android Chrome) qua mạng LAN: 60175, 60165, 60115 bằng Type | Bàn phím ảo không che ô đang gõ; ô nhiều dòng cuộn được; card không nhảy. Micro **không chạy** qua địa chỉ `http://`; App báo trình duyệt không thu được âm thanh. Micro trên điện thoại thử ở bước 3.15 (HTTPS) |
| G3.30 | Nội dung đợt 4 | Đọc `docs/Nội dung đợt 4.md`, so với sách: lời sửa nháp của 6 mã (60115, 60135, 60154, 60165, 60175, 60184), câu hỏi thêm, Demo notes và tiêu chí của 6 bài Study with AI |
| G3.31 | Các mục **[Đề xuất, chờ duyệt]** của GĐ3 ở Spec v2 mục 18.3 | Ghi duyệt hay đổi từng mục |

## GĐ4 phần 4B (App v2, bản 0.5.1) — duyệt tay của chủ dự án

**Chuẩn bị:** `pnpm install`, `pnpm db:migrate` (migration 0004), rồi `pnpm dev`. Không cần chạy lại `pnpm seed`. Việc chạy theo giờ gọi tay bằng `curl http://localhost:8791/__scheduled`.

| # | Việc | Cần quan sát |
|---|---|---|
| G4.22 | Học sinh gõ `60110` khi chưa làm bài nào, rồi khi đã làm vài mã | Card báo cáo: số mã đã xong, lời khích lệ, "See results"; bài mở **chỉ có nhãn** |
| G4.23 | Gõ `60100`, và gõ mã báo cáo bằng keypad | Báo cáo Unit có dòng từng Lesson; nút Open của keypad sáng khi đủ 5 số |
| G4.24 | Gõ `60110` khi đang làm dở một bài | Card báo cáo hiện, bài dở vẫn làm tiếp được; bấm chip "Do … again" thì hỏi Keep going / Switch |
| G4.25 | Làm xong mã cuối cùng của một Lesson, rồi làm lại mã đó | Lần đầu có lời mừng và chip "See report"; lần sau không mừng lại |
| G4.26 | Báo cáo có huy hiệu, chuỗi ngày, mã nên làm lại | Đủ rõ, không gây áp lực, không so sánh với bạn |
| G4.27 | Bật "đồng ý lưu ghi âm" cho một em, em nói ở 60133 hoặc 60124; giáo viên mở Xem bài | Chỉ câu đã nói có nút "Nghe"; nghe đúng bản thu cuối |
| G4.28 | Em chưa có đồng ý nói cùng bài đó | Không có nút "Nghe" |
| G4.29 | Bỏ đánh dấu đồng ý ghi âm, giáo viên tải lại | Mất nút "Nghe" ngay; sau lượt chạy theo giờ, bật đồng ý lại cũng không còn bản cũ |
| G4.30 | Chi tiết học sinh → tab Báo cáo, đổi Unit và từng Lesson | Bảng đủ mã; "Cần ôn" hợp lý |
| G4.31 | Em có số và đồng ý Zalo xong một Lesson, rồi gọi việc chạy theo giờ | Bảng `notification` có một dòng `sent`, `source = simulated`; không có tin thật nào được gửi |
| G4.32 | Các mục **[Đề xuất, chờ duyệt]** của 4B ở Spec v2 mục 18.3 và ADR 0006 | Ghi duyệt hay đổi từng mục; trả lời hai câu cần chốt trước khi nối Zalo thật |

## GĐ4 phần 4C (App v2, bản 0.5.2) — duyệt tay của chủ dự án

**Chuẩn bị:** `pnpm install`, `pnpm db:migrate` (migration 0005), rồi `pnpm dev`. Không cần chạy lại `pnpm seed`. Mở Console bằng tài khoản Admin, vào Kho Task. Phần 10 bên dưới là của bản v1; chỗ nào khác thì theo bảng này.

| # | Việc | Cần quan sát |
|---|---|---|
| G4.33 | Kho Task: lọc Khối, Unit, tìm theo tên; "Sửa tên" ở một Lesson | Bài chia theo Unit và Lesson, đúng thứ tự Task ID; tên Lesson mới hiện ngay |
| G4.34 | **Ba dạng mẫu:** Soạn 60113 (ma trận), 60121 (ngân hàng), 60186 (không khóa) | Biểu mẫu dễ hiểu, đủ ô; panel xem trước đổi theo sau khoảng nửa giây và chạy thử được tới card kết thúc |
| G4.35 | Sửa tên và một đáp án của 60113 → Lưu nháp; mở mã đó bằng tài khoản học sinh; rồi Xuất bản | Trước khi xuất bản học sinh vẫn thấy bản cũ; sau đó thấy bản mới |
| G4.36 | Lướt 11 dạng còn lại: 60164, 60163, 60131, 60133, 60124, 60115, 60116, 60154, 60165, 60145, 60146 | Ô nào khó hiểu, thiếu, hoặc thừa |
| G4.37 | "+ Task": tạo một bài ở Khối 9 Unit 98, chọn vài Task Form khác nhau | Danh sách "việc cần sửa" rõ; nút "Lưu và xuất bản" chỉ sáng khi đủ; thoát giữa chừng không để lại bài rỗng |
| G4.38 | Soạn 60165: "Thử câu", sửa một lời sửa, "Duyệt tất cả" | Thấy cụm nào khớp; trạng thái lời sửa đúng |
| G4.39 | Xuất bản bản mới của 60115, rồi mở 60116 | 60116 có dấu "Cần rà lại"; bấm "Đã rà lại" thì hết |
| G4.40 | Soạn 60111: Nguồn audio "Tải lên", chọn một tệp MP3, nghe và lấy mốc cho vài đoạn, xuất bản, mở bằng máy học sinh (cả iPhone nếu có) | Tiếng thật; thanh phát, mốc đoạn và Script chạy đúng |
| G4.41 | Đổi Task ID một bài; Ẩn rồi Khôi phục; thử Xóa hẳn bài đã có người làm và bài chưa ai làm | Hộp hỏi nêu đủ ảnh hưởng; bài đã có người làm thì không xóa được |
| G4.42 | "Chữ và tham số riêng của bài": ghi đè chữ nút Submit của một bài, rồi "Về theo Task Form" | Chỉ bài đó đổi chữ |
| G4.43 | Các mục **[Đề xuất, chờ duyệt]** của 4C ở Spec v2 mục 18.3 | Ghi duyệt hay đổi từng mục |

## GĐ4 phần 4A (App v2, bản 0.5.0) — duyệt tay của chủ dự án

Viết theo Kế hoạch v2 mục 12.4. Phần 4A thêm: hồ sơ tài khoản, lớp học, vào lớp, menu ☰, trang Giáo viên, xuất CSV.

**Chuẩn bị:** lấy bản mới nhất, chạy `pnpm install`, `pnpm db:migrate` (có migration mới 0003), rồi `pnpm dev`. **Không cần** chạy lại `pnpm seed`. Console mở ở `http://localhost:5181`, App học sinh ở `http://localhost:5180`. Hai app ở máy dev dùng chung cookie, nên mở giáo viên và học sinh ở **hai trình duyệt khác nhau** (hoặc một cửa sổ ẩn danh).

### Admin

| # | Việc | Cần quan sát |
|---|---|---|
| G4.1 | Tạo giáo viên "Cô Lan" và 2 học sinh, một em có SĐT phụ huynh và cả hai ô đồng ý | Cột Phụ huynh chỉ hiện 3 số cuối, "Zalo", "Ghi âm"; số sai dạng thì nút tạo bị khóa |
| G4.2 | Sửa hồ sơ học sinh: đổi tên, bỏ một ô đồng ý, xóa số | Ô số để trống thì số cũ giữ nguyên; đánh dấu "Xóa số đang lưu" thì mất |
| G4.3 | Tìm "nguyen" khi có em họ Nguyễn; lọc Giáo viên | Tìm không cần dấu; số đếm hiện dạng 2/10 |
| G4.4 | Tab Lớp học bằng tài khoản Admin | Thấy mọi lớp; tạo lớp phải chọn giáo viên |

### Giáo viên

| # | Việc | Cần quan sát |
|---|---|---|
| G4.5 | Đăng nhập giáo viên, tạo lớp Khối 6 | Vào thẳng Lớp của tôi, không thấy công cụ Admin; mã lớp 6 ký tự không có 0, O, 1, I, L |
| G4.6 | Sao chép mã, sao chép tin nhắn mẫu, dán ra chỗ khác | Tin nhắn mẫu đủ rõ để gửi phụ huynh và học sinh |
| G4.7 | Mời một tên đúng và một tên không có thật | Hai lần báo giống hệt nhau; cả hai nằm ở "Lời mời đang chờ"; hủy được |
| G4.8 | Tiến độ sau khi học sinh làm vài mã (một bài chấm, 60124, một bài mở) | Ô ghi "4/5 đúng ngay", "83 điểm", bài mở **chỉ có nhãn**; bảng cuộn ngang, cột tên đứng yên |
| G4.9 | Câu sai nhiều | Tỉ lệ hợp lý; chữ của câu đủ để nhận ra câu nào trong sách |
| G4.10 | Bấm tên học sinh → Xem bài | Thấy từng lần trả lời, gợi ý đã dùng, cách nhập; không có chỗ nào sửa được kết quả; nút quay lại về đúng bảng |
| G4.11 | Xuất CSV, mở bằng Excel | Tiếng Việt đúng dấu; "4/5 đúng ngay" không bị đổi thành ngày tháng |
| G4.12 | Đổi khối của lớp sang 7 | Hỏi xác nhận; bảng tiến độ báo Khối 7 chưa có bài; đổi lại 6 thì kết quả còn nguyên |

### Học sinh (khổ 375×812)

| # | Việc | Cần quan sát |
|---|---|---|
| G4.13 | Đăng nhập khi chưa ở lớp nào | Coach nhắc đúng một câu về mã lớp, không chặn làm bài |
| G4.14 | Menu ☰ | Nút 44px cạnh keypad; có Lớp học, Đăng xuất, số phiên bản; chạm ra ngoài thì đóng |
| G4.15 | Nhập mã lớp: gõ chữ thường, dán cả mã | 6 ô điền đúng; thẻ xem trước ghi lớp, giáo viên, sĩ số và **giáo viên sẽ xem gì** |
| G4.16 | "Không phải lớp của em", rồi nhập lại và chấp nhận | Trước khi chấp nhận, giáo viên chưa thấy em trong lớp |
| G4.17 | Nhập sai mã 5 lần | Báo số lần còn lại; lần thứ 5 khóa 15 phút; lời mời vẫn nhận được |
| G4.18 | Có lời mời chờ, mở lại App | Nút ☰ có chấm; chip "Xem lời mời" mở màn Lớp học |
| G4.19 | Mở Lớp học khi đang làm dở một bài, rồi quay lại | Bài đang làm còn nguyên |
| G4.20 | Rời lớp | Hỏi xác nhận; giáo viên tải lại trang thì không còn thấy em; em vẫn mở được bài đã làm |

### Quyết định

| # | Việc | Cần quan sát |
|---|---|---|
| G4.21 | Các mục **[Đề xuất, chờ duyệt]** của 4A ở Spec v2 mục 18.3 | Ghi duyệt hay đổi từng mục |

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
