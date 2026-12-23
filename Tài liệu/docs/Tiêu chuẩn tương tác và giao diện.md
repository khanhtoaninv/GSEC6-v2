# GSEC6 – Bộ tiêu chuẩn dạng bài (bản 2, để duyệt)

Tổng hợp từ các lần chỉnh trong bản phác thảo `Phác thảo dạng gốc/` và file `Đánh giá chuẩn hóa dạng bài.md`. Bản 1 lưu ở `Tiêu chuẩn tương tác và giao diện (bản cũ).md`.

Trạng thái: **[Chốt]** bạn đã đồng ý · **[Thử]** đang áp dụng thử trong phác thảo · **[Mở]** còn câu hỏi.

**Cách đọc (ghi 2026-12-21):** từ sau Phần D, tài liệu ghi các quyết định theo thời gian; **mục ghi sau thay mục ghi trước**. Những chỗ ở Phần A–D đã bị mục sau thay đều được sửa trực tiếp và đánh dấu *sửa 2026-12-21*. Khi còn khác Spec v2 thì theo Spec v2.

Cấu trúc:
- **Phần A – Tiêu chuẩn chung:** áp dụng cho mọi bài.
- **Phần B – Hai khuôn luồng:** Cả bài, Từng đơn vị.
- **Phần C – Bốn kiểu chấm:** Khóa, Thang điểm, Rubric AI, Không chấm.
- **Phần D – Tiêu chuẩn riêng của 5 dạng gốc:** mỗi dạng chỉ khai báo khuôn, kiểu chấm, ô nhập và dữ liệu soạn bài.

---

# PHẦN A – TIÊU CHUẨN CHUNG

## A1. Nguyên tắc nền

1. **App không thay sách.** Học sinh làm bài trong sách rồi nhập mã 5 số để được kiểm tra và hỗ trợ. App không hiện lại đề. **[Chốt]**
2. **Card là nơi hiển thị sự thật; chat là nơi Coach nói chuyện.** Card hiện đúng/sai, gợi ý, đáp án, điểm, số lần. Chat chỉ có một câu ngắn về cảm xúc hoặc bước kế tiếp, không nhắc lại điều card đã hiện. **[Chốt]**
3. **Chọn ở đâu thì dấu vết ở đó.** Chọn bằng chip trong chat thì hiện bong bóng học sinh. Trả lời trong card thì ở lại trong card. **[Chốt]**
4. **Mở lại App thì làm tiếp được bài dở.** Coach hỏi Keep going / Start again; phần đã nộp được giữ, chữ chưa nộp thì mất (Spec v2 B2, 4.5). **[Chốt 2026-12-22]**
5. **Không lộ đáp án khi chưa làm xong.** **Không có nút Show answer ở bất kỳ bài nào.** Đáp án hoàn chỉnh chỉ có ở card kết thúc. Với bài chọn, lựa chọn đã sai bị khóa dần để loại trừ. **[Chốt]**
6. **Học sinh tự xác nhận.** App không tự điền, không tự nộp (kể cả ô cuối). Lời nói được chuyển thành chữ thì học sinh xác nhận "That's right" rồi mới chấm. **[Chốt]**
7. **Màu tím có chừng mực.** Tím để nhấn (viền ô số, ô đang làm, tiêu đề) và cho nút chính, mỗi vùng một nút. Nút khác màu xám. **[Chốt 2026-12-23, thay "nút hành động màu xám"]**

## A2. Khung màn hình, keypad, chat

- **Header:** avatar Coach, tên, dòng trạng thái, nút keypad góc phải. **[Chốt]** (nút keypad viền #C982A7, nền hồng nhạt #F9E8F0, chấm tím; dòng trạng thái hiện mã và tên bài khi đang làm; avatar là hình vẽ — *sửa 2026-12-23*)
- **Ô nhập dưới cùng:** "Ask your Coach…", nút gửi là icon máy bay giấy xám. **[Chốt]**
- **Keypad:** 5 ô số và bàn phím là chính; một hàng chip Lesson nhỏ (≈30px, mã + dấu ✓) là phụ; đường kẻ xám mờ ngăn hai vùng; nút × không viền. Đủ 5 số hợp lệ thì hiện tên bài và bật Open. **[Chốt]**
- **Bong bóng:** Coach bên trái, học sinh bên phải, avatar cùng cỡ; bong bóng học sinh nền hồng nhạt #F9E8F0 (*sửa 2026-12-23*). Bong bóng một dòng cao 40px. **[Chốt]**
- **Khoảng cách đáy:** tin mới nhất luôn cách ô nhập 26px (trừ lời chào đầu). **[Chốt]**
- **Chip trong chat:** chữ xám, viền xám, cao 34px; chip được chọn nổi lên, chip còn lại mờ và khóa; lựa chọn hiện thành bong bóng học sinh. **[Chốt]**
- **Đổi mã khi đang làm:** Coach hỏi, hai chip **Keep going / Switch**. Switch thì dừng audio, micro, hẹn giờ của bài cũ. **[Chốt]**

## A2b. Bộ icon **[Chốt]**

- Dùng **Lucide** (giấy phép ISC, file `icons.js` + `lucide-LICENSE.txt`), nét 2px, đầu tròn, màu theo chữ của chỗ chứa. **Không dùng emoji hay ký tự giả icon.**
- Bảng icon đang dùng:

| Chức năng | Icon Lucide |
|---|---|
| Ghi âm, Speak, Again | `mic` |
| Nghe (Listen, nghe từng câu) | `volume-2` |
| Gõ (Type, Enter code) | `keyboard` |
| Chạm thẻ từ (Tap) | `pointer` |
| Xóa ở keypad | `delete` |
| Phát audio | `play` (đặc) |
| Đang ghi âm | `circle` (đặc, đỏ, nhấp nháy) |
| Bài đã viết | `pencil` |
| Đúng / Sai | `check` / `x` (ký tự ✓ ✗ trong chữ tự đổi thành icon) |
| Tiếp theo | `arrow-right` |
| Làm lại (Reset) | `rotate-ccw` |
| Gửi | `send` |
| Mở keypad (header) | `grip` |
| Admin view | `wrench` |

- Cỡ: theo cỡ chữ (1.15em) trong nút và chip; 18–24px khi đứng riêng. Khi cần thêm icon mới, chọn trong cùng bộ Lucide.

## A3. Thư viện thành phần (mỗi thành phần chỉ có một cách hiển thị)

| Thành phần | Mô tả chuẩn | Dùng ở |
|---|---|---|
| **Card** | Viền, bóng, tiêu đề 40px (tên bên trái; trạng thái/số thứ tự bên phải); mép trái thẳng với bóng thoại Coach (thụt 40px), mép phải giữ nguyên **[Chốt 2026-12-23]** | Mọi card |
| **Dải kết quả** | Hàng ô cao 30–36px, mỗi ô một câu: số câu nhỏ + dấu. ✓ xanh = đúng ngay; ✓ cam = đúng sau gợi ý; • xám = Practise later / Kept (bỏ qua hoặc giữ bài; *sửa 2026-12-21: không còn "G = Guided" vì không có Show answer*); viền hồng = đang làm; ô nét đứt = chưa làm; ✗ đỏ = sai (chỉ ở First try) | Card First try (Cả bài), đầu card đơn vị (Từng đơn vị), dải sửa của Sắp xếp nhãn |
| **Dòng trạng thái** | Một dòng chữ căn giữa ngay dưới vùng nhập. Đúng: chữ xanh "✓ Correct" / "✓ Good answer" / "✓ 84/100". Chưa đạt: chữ xám "Not yet." (hoặc "62/100 · Not yet.", "One thing to check."). Không dùng hộp màu | Mọi bước nộp |
| **Ô gợi ý** | Nền xám nhạt, chữ xám đậm, số lần gợi ý bên phải căn đáy; chữ "Tiếng Việt" gạch chân từ lần 2 | Bậc thang mọi kiểu chấm |
| **Hướng dẫn** | Chữ xám, không khung ("Look at item 2 in your book.") | Đầu bước sửa |
| **You said** | Nhãn nhỏ "YOU SAID" + câu trả lời chưa đạt gần nhất của học sinh; vạch xám bên trái, không khung. Cập nhật sau mỗi lần chưa đạt | Bước sửa của khuôn Từng đơn vị (không dùng cho bài Nói theo mẫu và Nói với AI) |
| **Đường kẻ ngăn** | 1px #E2E5EA, ngăn phần thông tin với phần làm bài | Bước sửa |
| **Bộ chuyển Speak / Type / Tap** | Thanh xám, ô đang chọn nền trắng viền xám. Đổi tại chỗ: chỉ thay vùng nhập, card không dựng lại; lựa chọn được nhớ theo dạng bài | Mọi bài có nhiều cách nhập |
| **Ghi âm + xác nhận "You said"** | Nút mic tròn lớn 64px, chữ trạng thái nhỏ bên dưới ("Tap to record" → giây → "Converting…"); sau đó ô **You said** sửa được với Again (icon replay) / That's right (Spec 6, mục Lời nói). *Sửa 2026-12-21: thay "nút Record" và khung "I heard…" cũ.* | Mọi bài nói (trừ Nói theo mẫu: chấm phát âm, không cần xác nhận chữ) |
| **Nút Listen** | Nút hồng nhạt, icon loa tím *(sửa 2026-12-23, trước là xám)* | Audio sách, câu mẫu, câu hỏi Coach |
| **Card kết thúc** | Xem A5 | Mọi bài |

## A3b. Thanh phát audio (bài nghe tổng) **[Chốt]**

| | Lượt 1 – nghe bắt buộc | Lượt 2 trở đi – nghe kỹ |
|---|---|---|
| Mục đích | Học sinh nghe trọn cả bài một lần | Nghe lại để tìm đáp án |
| Nút | **Play ⇄ Stop**: đang phát thì nút thành Stop, bấm Stop thì thành Play | Như lượt 1; Stop giữ nguyên vị trí, Play phát tiếp từ vị trí đó |
| Stop giữa chừng | Coi như **chưa nghe**: thanh về 0, Play lại thì **phát từ đầu**; không tua, không bỏ qua | Dừng tại chỗ |
| Thanh thời gian | Chỉ chạy, **không kéo được**, không có mốc | **Kéo được** |
| Mốc đoạn | Không có | **Gạch đứng rất mảnh** (1px, cao 10px, **xám mờ**) cắt ngang thanh tại điểm bắt đầu mỗi đoạn, **số nhỏ ngay dưới gạch** (12px, xám, cùng cỡ dòng hướng dẫn). Vùng chạm 26px. Bấm gạch hoặc số thì nghe **riêng đoạn đó rồi dừng**; đoạn đang nghe: gạch đậm hơn, số đậm (vẫn xám, không dùng tím) |
| Hoàn thành | Nghe hết audio = hoàn thành → bảng đáp án hiện ra | Không ảnh hưởng đến kết quả; số lần nghe lại không giới hạn |

- **Người soạn (Admin):** mỗi bài nghe có mục **Tạo script**: nhập file audio và chia thành các **đoạn** (nhãn, thời điểm bắt đầu/kết thúc, chữ của đoạn). Các đoạn thành mốc ở lượt 2. Dữ liệu: `audio.segments[]`. Bài nghe từng từ (60112) mỗi mốc là một từ (khớp số câu); bài nghe đoạn văn (60182) mỗi mốc là một đoạn.
- Phác thảo dùng giọng giả lập của trình duyệt, nên kéo thanh hoặc bấm mốc sẽ phát đoạn tương ứng từ đầu đoạn; bản thật dùng file audio và mốc thời gian chính xác.
- Admin view có nút "Skip audio (demo)" để người xem bỏ qua lượt 1.

### Mục Script ở card kết thúc của bài nghe tổng **[Chốt]**
- Trong **See details** có thêm mục **Script** (có tam giác thu/phóng như See details), nằm sau đáp án hoàn chỉnh.
- Mở ra: một khung có **thanh phát phụ màu xám** (nút Play ⇄ Stop xám và thanh chạy xám, **không kéo, không mốc, không cue**) cùng **toàn văn script** chia theo đoạn người soạn đã đánh dấu. Dòng gợi ý nhỏ: "Tap any word to listen from there."
- **Muốn nghe từ điểm nào thì chạm vào chữ đó trong script**: audio phát từ chữ đã chạm (các chữ trước đó chuyển màu đậm để cho thấy vị trí).
- **Phát đến đâu tô sáng chữ đến đó:** từ đang đọc nền hồng nhạt, chữ đậm tím; các từ đã đọc chuyển màu đậm; các từ chưa đọc xám.
- Stop dừng tại chỗ; Play tiếp tục từ chữ đang đọc dở; phát hết thì Play lại từ đầu. Đổi bài hoặc đóng card thì tự dừng audio.
- Script chỉ lộ ở cuối bài, nên không vi phạm nguyên tắc "không lộ đáp án khi chưa làm xong".
- Phác thảo tô sáng theo thời gian giả lập (đều theo độ dài chữ); bản thật dùng mốc thời gian từng từ nếu có, hoặc theo đoạn.

## A4. Bậc thang sửa lỗi (khung chung)

- Tối đa 3 lần cho mỗi chỗ sai. Mỗi lần: **Hướng dẫn → Ô gợi ý (số lần) → đường kẻ → vùng nhập → dòng trạng thái.** **[Chốt]**
- Lần 1: gợi ý tiếng Anh. Lần 2: gợi ý sâu hơn + "Tiếng Việt". Lần 3: thêm **lối ra** (nội dung lối ra theo kiểu chấm, xem Phần C). **[Chốt]**
- Sửa xong một chỗ thì sang chỗ kế, từ trái sang phải. **[Chốt]**
- **Quy tắc chạm:** ở card làm bài (nhiều câu) thì chọn rồi bấm **Submit**; ở bước sửa (một câu) thì **chạm là nộp**, vì chỉ có một quyết định và có bậc thang đỡ. **[Thử]**

## A5. Card kết thúc

- Tiêu đề xanh "xxxxx complete ✓"; icon **Reset** ở góc phải. **[Chốt]**
- Chữ lớn luôn **Congratulations!**; bài không chấm dùng **Saved!**. Dòng nhỏ đổi theo kiểu chấm (Phần C). **[Thử]**
- **See details** có tam giác thu/phóng; bên trong là từng câu kèm nhãn, rồi đáp án hoàn chỉnh theo sách (nếu có). **[Chốt]**
- Ghi chú cách tính chỉ hiện ở Admin view. **[Chốt]**
- Coach chỉ hỏi "Ready for the next one? 60165" với hai chip **Enter code** và icon mũi tên →. **[Chốt]**
- Card sửa lỗi biến mất; các card khác thu thành một dòng "✓ …". **[Chốt]**

## A6. Lời Coach theo mốc

| Mốc | Lời Coach |
|---|---|
| Mở bài | Mã · tên bài, một câu hướng dẫn, dòng tiếng Việt nhỏ |
| Sau First try có câu sai | "Nice try! Let's fix the marked ones." (không liệt kê câu sai) |
| Thiếu câu trả lời | "Answer all 6 items first." + tiếng Việt |
| Câu hỏi của AI (hỏi đáp, Study with AI) | Câu hỏi trong bóng Coach, có nút Listen |
| Xong bài | "Ready for the next one? 60xxx" |
| Đổi bài | Hỏi Keep going / Switch |
| Sai lần 2, 3 | Chưa có câu động viên **[Mở]** |

## A7. Bảng màu và vùng chạm

| Thành phần | Chữ | Viền | Nền |
|---|---|---|---|
| Nút chính (Submit, Open, Sign in, That's right, Next, ghi âm 64px) **[Chốt 2026-12-23]** | trắng | #8B0450 | #8B0450; nhắc "chưa điền đủ" vẫn nền cam |
| Nút nghe (bài nghe tổng, nghe ngắn) **[Chốt 2026-12-23]** | tím | #C982A7 | #F9E8F0 |
| Nền khung chat **[Chốt 2026-12-23]** | — | — | #FDF7FA |
| Nút khác (Demo, mic nhỏ, nghe lại bản thu, Again, Keep, Move on…) | xám #646B78 | #D5D9E0 | trắng |
| Bong bóng học sinh, avatar, nút mở keypad **[Chốt 2026-12-23]** | #1f2937; nút keypad: tím | nút keypad: #C982A7 | #F9E8F0 |
| Chip trong chat | xám | #D5D9E0 | trắng; chọn: #EEF0F3 |
| Ô số chọn | xám | tím | trắng; khóa: #FAFAFA, chữ #c4c9d2 |
| Ô nhập chữ (card, ô chat, đăng nhập, Báo lỗi, trang Admin và Giáo viên) **[Chốt 2026-12-23]** | #1f2937; chữ gợi ý trong ô #646B78 | #858B96 | trắng |
| Chữ Script chưa đọc tới **[Chốt 2026-12-23]** | #6b7280; đã đọc: #1f2937 | — | — |
| Ô gợi ý | #4b5563 | — | #F4F5F7 |
| Đường kẻ ngăn | — | #E2E5EA | — |
| Ô đúng ✓ | xanh #15803d | #cfe9d7 | #f0fbf4 |
| Ô đúng sau gợi ý ✓ | cam #b45309 | #f3d9b8 | #fff7ed |
| Ô Practise later / Kept | xám #6b7280 | #E2E5EA | #F4F5F7 |
| Ô sai ✗ | đỏ #b91c1c | #f6d0d0 | #fef2f2 |
| Ô đang làm | tím | hồng #C982A7 | trắng (dải đơn vị) / hồng nhạt (dải sửa) |

Vùng chạm: nút 44px; chip chat 34px; chip Lesson 30px.

---

# PHẦN B – HAI KHUÔN LUỒNG

## B1. Khuôn Cả bài (Batch)

Học sinh nhập hết rồi nộp một lần.

| Bước | Card | Ghi chú |
|---|---|---|
| 1 | **Card làm bài** ("Your answers" / "Your order") | Nút **Demo** (chỉ phác thảo) và **Submit** |
| 2 | **Card First try** | Dải kết quả đứng yên: mỗi ô có số câu, câu trả lời của học sinh, ✓/✗ |
| 3 | **Card sửa lỗi** – một card dùng chung | Tiêu đề là chỗ đang sửa ("Item 2", "Place 3"); chỉ đổi nội dung bên trong; bậc thang A4 |
| 4 | **Card kết thúc** | A5 |

Không có câu sai thì đi thẳng từ First try sang card kết thúc. **[Chốt]**

Khuôn này cũng dùng cho **biểu mẫu chấm Rubric AI** (60154, 60175): card làm bài là các dòng ghi chú (dòng lựa chọn là hàng nút); First try hiện từng dòng với ✓ xanh hoặc • cam (AI có góp ý); card sửa lỗi dùng chung, lối ra "Keep it" từ lần 1. **[Chốt: nộp một lần]**

## B2. Khuôn Từng đơn vị (Sequence) **[Thử]**

Mỗi đơn vị (câu, dòng, câu hỏi) một lượt: nhập → chấm → sửa ngay → sang đơn vị sau.

- **Một đơn vị = một card.** Tiêu đề "Sentence 2", bên phải "2/5".
- **Đầu card là dải kết quả** (thay thanh tiến độ): các đơn vị đã xong mang dấu, đơn vị đang làm viền hồng, đơn vị sau là ô nét đứt. Đây là "First try sống" của khuôn này.
- Dưới dải: **phần đề cố định** nếu có (câu mẫu + Listen ở dạng Nói, khung câu ở dạng Viết); rồi **bộ chuyển Speak/Type/Tap**; rồi **vùng nhập** và **dòng trạng thái**.
- **Đúng:** dòng trạng thái xanh, ô của đơn vị đổi dấu, sau khoảng 0,7 giây card đơn vị kế tiếp thay chỗ.
- **Chưa đạt:** dòng trạng thái xám, rồi **chính card này chuyển sang trạng thái sửa**: vùng nhập thay bằng Hướng dẫn + **You said** (câu học sinh vừa nói/gõ) + Ô gợi ý + đường kẻ + vùng nhập mới. Không mọc card mới. Dải kết quả và phần đề vẫn giữ nguyên.
- Câu hỏi của AI (hỏi đáp) nằm trong bóng Coach ngay trước card đơn vị.

---

# PHẦN C – BỐN KIỂU CHẤM

| | **Khóa** | **Thang điểm** | **Rubric AI** | **Không chấm** |
|---|---|---|---|---|
| Thế nào là đạt | Khớp một đáp án chấp nhận | Điểm ≥ ngưỡng (`pass`, mặc định 70) | AI không còn góp ý chính | Luôn đạt (chỉ ghi nhận) |
| Dòng trạng thái đạt | "✓ Correct" / "✓ Good answer" | "✓ 84/100" | "✓ Good sentence" / lời khen ngắn | — |
| Dòng trạng thái chưa đạt | "Not yet." | "62/100 · Not yet." | "One thing to check." | — |
| Gợi ý lần 1 | Gợi ý tiếng Anh | Mẹo âm cần sửa ("In Monday, the first sound is a short /ʌ/…") | Góp ý của AI ("Check the plural…") | — |
| Gợi ý lần 2 | Gợi ý sâu + Tiếng Việt | "Say it slowly, word by word…" + Tiếng Việt | Góp ý cụ thể hơn + Tiếng Việt | — |
| Lối ra | Không có lối ra: gợi ý tiếp tục, lựa chọn sai bị khóa dần (không Show answer) | Lần 3: **Move on · practise later** – ghi "practise" | Từ lần 1: **Keep my sentence / Keep my talk** – giữ bài, ghi "Kept, with a note" | — |
| Dòng nhỏ card kết thúc | "3 of 5 on the first try" / "Perfect — first try!" | "Average score 83/100" | "4 sentences saved for 60116" hoặc chỉ nhãn (không có số điểm — *sửa 2026-12-21, theo mục "Chấm bài mở" bên dưới và Spec*) | "Your choice is saved" (chữ lớn **Saved!**) |
| See details | Từng câu + nhãn + đáp án hoàn chỉnh | Từng câu + điểm (+ "practise") | Bảng tiêu chí hoặc câu của học sinh + nhãn | Lựa chọn đã lưu |
| Nhãn từng câu | 1st try ✓ / 2nd try ✓ / … (*sửa 2026-12-21, theo mục "nhãn mức độ trong See details = số lượt làm"*) | Điểm /100 (+ Practise later) | Ready ✓ / Improved ✓ / Kept | — |

Ghi chú:
- Số lần ở kiểu Khóa = 1 lần chấm đầu + số lần trả lời ở các bước sửa.
- Rubric AI có lối ra ngay từ lần 1 (không đợi lần 3): bài mở không có đáp án sai, góp ý của AI chỉ là đề xuất, ép học sinh sửa 3 lần là không hợp lý. Đây là điểm điều chỉnh so với file đánh giá (đề xuất ban đầu là lần 3). **[Thử]**
- Dạng Nói với AI giữ bài tốt nhất; không còn card "Your score" riêng; card kết thúc chỉ hiện nhãn từng tiêu chí, không có số điểm (*sửa 2026-12-21*); Reset thay cho "Try again". **[Thử]**

---

# PHẦN D – TIÊU CHUẨN RIÊNG CỦA 5 DẠNG GỐC

Mỗi dạng chỉ khai báo 5 mục. Mọi thứ khác lấy từ Phần A–C.

## D1. Chọn (23 mã)

| Mục | Nội dung |
|---|---|
| Khuôn | Cả bài |
| Kiểu chấm | Khóa (Think & Act như 60186: Không chấm) |
| Ô nhập | Ma trận a/b/c hoặc T/F (vòng tròn, chấm tím, không tô nền); ngân hàng từ (có số lần dùng ×n); danh sách lựa chọn (Không chấm, có "Other idea…") |
| Ô nhập ở bước sửa | Hàng nút lựa chọn, chạm là nộp |
| First try | Lưới ô: ma trận 3 cột, ngân hàng từ 2 cột |
| Người soạn nhập | `layout` (matrix/bank), nhãn, khóa từng câu, ngân hàng từ + `reuse`, gợi ý 3 bậc (chung hoặc theo câu), `audio` (nếu có), `fullLines` |
| Đáp án hoàn chỉnh | Câu/câu hỏi + đáp án ("→ c. 8 am") |
| **Bài nghe tổng** (nghe cả đoạn rồi chọn đáp án) **[Chốt]** | Card **Listen** hiện trước, bảng đáp án chỉ hiện sau khi nghe xong. Thanh phát hai lượt, xem mục "Thanh phát audio" bên dưới. Card Listen ở lại để nghe lại; ở bước sửa hướng dẫn thêm "· play the audio again". Áp dụng cho mọi bài nghe chung: 60112, 60123, 60182, và (khi có bài mẫu) 60161, 60162, 60183 |
| Nghe theo từng câu (chỉ khi sách có audio riêng cho từng câu) | `itemAudio`: nút nghe nhỏ cạnh số câu và ở bước sửa. **Hiện chưa có mã nào dùng** |
| Mẫu | 60113, 60114, 60121, 60151, 60171, 60182, 60186; bài nghe tổng: 60112 (ngân hàng A–H, mỗi chữ một lần), 60123 (ma trận a / b, ký hiệu âm xem trong sách; trước là /ɑː/ – /ʌ/), 60182 |

## D2. Sắp xếp (3 mã)

| Mục | Theo nhãn (60164) | Từng câu (60163) |
|---|---|---|
| Khuôn | Cả bài | Từng đơn vị |
| Kiểu chấm | Khóa | Khóa |
| Ô nhập | Dãy ô vị trí + hàng ô số cố định (vị trí và kích thước không đổi; số đã đúng thì khóa) | Speak / Type (*bỏ Tap — sửa 2026-12-21 theo quyết định ở Phần "Khuôn Từng đơn vị" bên dưới*) |
| First try / sửa | First try hiện đúng thứ tự học sinh nhập (câu cố định là ô xám); dải sửa `4 2✓ ? ? ?` | Dải kết quả đầu card; sửa trong card |
| Người soạn nhập | Nhãn, thứ tự đúng, câu cố định, câu trong sách (`sentences`), gợi ý theo vị trí | Câu đúng, mảnh từ, gợi ý theo câu |
| Nhiều dãy trong một bài | `groups[]` (vd 60144: Conversation A, B): mỗi dãy một hàng ô và hàng chữ riêng, một Submit; First try và card sửa ghi tên dãy ("Conversation A · Place 2"); nhãn đúng ngay / sau hỗ trợ tính riêng từng dãy **[Thử]** | — |
| Đáp án hoàn chỉnh | Dòng "Order 4 – 2 – 5 – 1 – 3" + các câu theo đúng thứ tự | Các câu đúng |

## D3. Trả lời ngắn có đáp án (4 mã)

| Mục | Ô điền (60131) | Câu (60174) |
|---|---|---|
| Khuôn | Cả bài | Từng đơn vị |
| Kiểu chấm | Khóa, nhiều đáp án chấp nhận | Khóa, nhiều đáp án chấp nhận |
| Ô nhập | Ô gõ ngắn, 1–2 chỗ trống mỗi câu | Speak / Type |
| First try / sửa | Lưới 2 cột; sửa bằng ô gõ + Submit | Dải kết quả đầu card; sửa trong card |
| Người soạn nhập | `accept` (vd "don't study" = "do not study"), số chỗ trống, gợi ý, `fullLines` | `accept`, câu sai mẫu, gợi ý |
| Mẫu | 60131 | 60174 (sửa câu sai), 60134 (viết cả câu theo biểu đồ trong sách; chấp nhận "He …" và "Minh …"), 60133 (viết lại câu có trạng từ) |
| Đáp án hoàn chỉnh | Câu hoàn chỉnh | Câu đã sửa |

## D4. Nói theo mẫu (3 mã)

| Mục | Nội dung |
|---|---|
| Khuôn | Từng đơn vị (từ / câu / dòng chant) |
| Kiểu chấm | Thang điểm, ngưỡng `pass` (60125: 70; 60126: 65) |
| Phần đề cố định | Câu mẫu với các từ trọng tâm gạch chân + nút "Listen to the model" |
| Ô nhập | Ghi âm (không cần xác nhận "You said" vì chấm phát âm so với mẫu) |
| Dải kết quả | Mỗi ô hiện điểm (84, 81…); xanh = đạt ngay, cam = đạt sau gợi ý, xám = practise |
| Người soạn nhập | Văn bản mẫu, audio, từ trọng tâm, âm trọng tâm, ngưỡng, mẹo âm (gợi ý 1), câu tiếng Việt (gợi ý 2) |
| Đáp án hoàn chỉnh | Câu mẫu + điểm từng câu |

## D5. Sản phẩm mở (14 mã)

| Mục | Viết theo khung (60115) | Nói với AI (60116) | Hỏi đáp theo thẻ (60145) |
|---|---|---|---|
| Khuôn | Từng đơn vị (mỗi khung một card) | Từng đơn vị, 2 đơn vị: "Your talk" → "Coach's question" | Từng đơn vị (mỗi câu hỏi một card) |
| Kiểu chấm | Rubric AI | Rubric AI | Khóa mềm (từ khóa + câu đủ) |
| Phần đề cố định | Khung câu ("In my school bag, I have …") | Card "Your sentences · 60115" giữ lại phía trên để tham khảo | Câu hỏi trong bóng Coach, có Listen |
| Nguồn của Nói với AI | — | `sourceStyle`: `list` (câu đánh số, 60116, 60136, 60185, 60155), `para` (một đoạn văn, 60166), `card` (các dòng "Nhãn: nội dung", 60176). Lấy bài học sinh đã lưu ở mã nguồn; chưa có thì dùng ghi chú mẫu **[Thử]** | — |
| Ô nhập | Speak / Type | Ghi âm + xác nhận "You said" | Speak / Type |
| Lối ra | Keep my sentence (từ lần 1) | Keep my talk (từ lần 1) | Move on · practise later từ lần sửa thứ 3 (*sửa 2026-12-21 theo mục "Kiểu hội thoại cho bài hỏi–đáp" bên dưới*) |
| Kết thúc | "4 sentences saved for 60116"; bài được lưu cho mã sau | Chỉ nhãn từng tiêu chí (Ready ✓ / Improved ✓ / Kept), không số điểm (*sửa 2026-12-21*) | "3 of 5 on the first try" |
| Người soạn nhập | Khung câu, tiêu chí, góp ý mẫu, mã nhận dữ liệu (`saveFor`) | Câu hỏi mở, câu hỏi phụ, rubric (tiêu chí + điểm tối đa), thời lượng, mã nguồn (`from`) | Câu hỏi, trường trên thẻ, từ khóa, câu mẫu, gợi ý |

**Học sinh hỏi AI (60146)** **[Chốt — bảng sửa 2026-12-21 theo mục "Sản phẩm mở · mode ask (60146)" ở phần sau; bản cũ có bước nghe audio, gõ lại thông tin và Show answer, đã bỏ]**

| Mục | Nội dung |
|---|---|
| Khuôn | Từng đơn vị; mỗi đơn vị là một trường hồ sơ |
| Hỏi | Phần đề "Ask about: Name"; Speak/Type; đạt khi là câu hỏi có từ để hỏi, ≥ 4 từ, có từ khóa của trường ("name", "class"…). Chấm Khóa mềm. Chưa đạt → bậc thang sửa như mọi bài; từ lần sửa thứ 3 có lối ra **Move on · practise later** (bong bóng câu mẫu nhãn **Example question**, màu vàng) |
| AI trả lời | Đạt thì bong bóng You (câu hỏi) → bong bóng Coach **trả lời bằng chữ** (lấy từ `fields[].answer`); không có phần nghe; học sinh đọc rồi tự ghi vào hồ sơ trong sách, bấm **Next question** (câu cuối: **Finish**). Không có bước gõ lại thông tin |
| Kết quả | Ô dải theo lượt sửa câu hỏi: ✓ xanh khi đúng ngay; cam khi có sửa; xám khi Practise later |
| Kết thúc | "3 of 5 on the first try"; See details có câu hỏi đã hỏi và câu trả lời của AI |
| Người soạn nhập | `fields[]`: tên trường, từ khóa câu hỏi, câu hỏi mẫu, câu trả lời của AI (chữ), gợi ý |

**Viết đoạn có checklist (60165)** **[Chốt]**

| Mục | Nội dung |
|---|---|
| Khuôn | Từng đơn vị, chỉ **một đơn vị** (cả đoạn) |
| Kiểu chấm | Rubric AI theo checklist in trong sách (tên trường và nơi; một cơ sở vật chất + một hoạt động; một điều em thích) |
| Dải đầu card | **Dải tiêu chí** thay dải câu: mỗi tiêu chí một ô, ✓ xanh khi có, • cam khi thiếu |
| Ô nhập | Speak (đọc lại đoạn, xác nhận "You said") / Type (ô nhiều dòng, đếm từ trực tiếp) |
| Số từ | **Chỉ nhắc, không tính chưa đạt.** Dòng trạng thái ghi "38 words (the book asks for 40–50)"; đủ tiêu chí là đạt dù số từ lệch |
| Sửa | Card chuyển sang sửa: hướng dẫn nêu tiêu chí thiếu, You said (đoạn vừa nộp), góp ý AI trong ô gợi ý; nộp lại hoặc "Keep my paragraph" (từ lần 1) |
| Kết thúc | "Congratulations!" · "48 words · saved for 60166"; See details: từng tiêu chí (Ready / Improved / Kept) + đoạn văn của học sinh |
| Người soạn nhập | Số từ (khoảng), danh sách tiêu chí (nhãn ngắn, nhãn đầy đủ, góp ý mẫu, ví dụ), `saveFor` |

**Biểu mẫu nộp một lần (60154, 60175)** **[Chốt]**

| Mục | Nội dung |
|---|---|
| Khuôn | Cả bài |
| Kiểu chấm | Rubric AI mềm: đã điền, đúng loại ý cho dòng đó; 60154 thêm "Reason 1 phải là chi tiết có trong bài đọc 60151" |
| Ô nhập | Mỗi dòng một ô gõ; dòng có lựa chọn (trường em chọn) là hàng nút, chọn rồi Submit |
| First try | Danh sách dòng: nhãn + nội dung học sinh + ✓ (xanh) hoặc • (cam, AI có góp ý) |
| Sửa | Card sửa lỗi dùng chung; góp ý AI trong ô gợi ý; Submit lại hoặc "Keep it" (có từ lần 1) |
| Kết thúc | "Congratulations!" · "Saved for 60155/60176"; bài lưu dạng "Nhãn: nội dung" làm nguồn cho Study with AI |
| Người soạn nhập | `fields[]`: nhãn, `choice` (nếu có), tiêu chí AI cho từng dòng, góp ý mẫu, `saveFor` |

---

## Các điểm còn mở

1. Lời động viên của Coach khi sai lần 2, 3 (A6).
2. Ngưỡng đạt phát âm: hiện 70 (câu) và 65 (chant); có thống nhất một ngưỡng không?
3. Trao đổi ngoài bài (chat tự do): phạm vi, giới hạn, nhật ký – chưa thảo luận.
4. Schema soạn bài cho trang Admin: đã có dữ liệu mẫu từng mã (nút "{ } Soạn bài" ở Admin view); cần viết thành đặc tả khi soạn Spec v2.

### Bổ sung: bài ghép 1–1 (bank, reuse 1 – vd. 60112)
- Card First try chia 4 cột khi số câu chia hết cho 4 (8 câu → 4 cột × 2 hàng); các bài khác giữ 3 cột (2 cột với bank nhiều câu lẻ).
- Card sửa có dải câu ở đầu: câu đang sửa nổi bật (hồng), câu đã đúng hoặc đã sửa xong xám lại kèm chữ đáp án, câu chưa sửa để trắng.
- Chữ đã thuộc về câu khác (đúng sẵn hoặc vừa sửa xong) bị khóa (xám, gạch ngang), học sinh chỉ còn chọn trong số chữ chưa dùng.
- Card làm bài của bài ghép 1–1 dùng chữ ngắn (A–H) cùng khuôn với First try và card sửa: dải ô số (4 cột; ô đang chọn hồng, ô đã điền hiện chữ) + lưới chữ cùng 4 cột, ô số và ô chữ cùng độ rộng. Chữ đã dùng nền xám, vẫn bấm được để chuyển sang ô đang chọn [Chốt 2026-12-22, thay "khóa xám"; Spec v2 8.1]. Bài dùng từ dài (60171, 60121) giữ dạng danh sách.
- Card sửa: ô đã đúng/đã sửa xong xám, có dấu ✓ cạnh chữ đáp án.
- Mọi bài ghép từ ngân hàng (bank) đều dùng lưới ô: chữ ngắn (A–H) 4 cột; từ dài (60171) 2 cột; 60121 (từ ngắn, 8 câu) 4 cột. Ô số và ô từ cùng số cột, ở cả ba card (làm bài, First try, sửa).
- Bài nghe tổng (60112, 60123): khi vào bước sửa, card Listen được chuyển xuống ngay trên card làm lại gần nhất và đi theo từng câu sửa, để học sinh nghe lại mà không phải cuộn. Vẫn là một card Listen duy nhất, giữ nguyên trạng thái thanh phát.

### Cập nhật: tên card kết quả và lối ra khi bí
- Card kết quả lần đầu đặt tên **First try** (kết quả làm lần đầu), mục phụ "x/y correct".
- Không có Show answer. Với **bài gõ đáp án**, từ lần sửa thứ 3 card sửa hiện thêm dòng nhắc "Open your book and read this part again." kèm tiếng Việt; gợi ý vẫn tiếp tục, lựa chọn sai bị khóa dần.
- Card sửa (bài Cả bài) đặt tên **Try again**, bên phải ghi câu đang sửa (vd. "Item 1"), cùng khuôn với card First try phía trên.
- Card Try again ghi tiến độ cạnh câu đang sửa: "Item 2 · 1 of 5" (chỉ hiện khi có từ 2 câu cần sửa trở lên).
- Bài nghe tổng chọn nhãn (60123) dùng cùng lưới ô: dải 8 ô số (4 cột) + hai nút nhãn a và b (2 cột, nhãn được chọn lại nhiều lần nên không khóa); card First try, Try again (kèm tiến độ) và card Listen đi theo như 60112.
- Bài nghe tổng: sau khi hoàn thành, **Script** là mục riêng, cùng cấp và cùng kiểu với **See details** (không nằm lồng bên trong).
- Mọi bài Chọn đều dùng lưới ô (dải số + nút đáp án, ô cao 44px, chữ 13px); chỉ bài có chú thích dưới nhãn (vd. 60151: tên ba trường) giữ dạng bảng vì cần chỗ cho chú thích.

### Cập nhật: nhãn mức độ trong See details = số lượt làm
Thay Independent / After support / Guided bằng số lượt làm câu đó:

| Lần đúng | Nhãn | Màu |
|---|---|---|
| 1 | **1st try ✓** | xanh lá |
| 2–3 | **2nd try ✓**, **3rd try ✓** | cam |
| từ 4 | **4th try ✓**, **5th try ✓**… | đỏ nhạt |
| Không làm đúng (Keep my… / Move on) | **Kept** / **Practise later** | xám |

Số lượt = 1 + số lần sửa (tính tổng ở các bài nhiều bước như 60146 và dãy sắp xếp). Điểm vẫn chỉ tính các câu "1st try".
- See details: khi có đáp án đầy đủ theo từng câu (bài nghe 60112…), mỗi câu một dòng "(1) ruler → C  1st try ✓", không còn hai khối.
- Nhắc "chưa điền đủ" (Answer all…, Fill all…) hiện **ngay trong card đang làm**, trên hàng nút Demo/Submit, tự tắt sau 5 giây hoặc khi học sinh chọn tiếp. *(Đã thay 2026-12-16: nhắc trên nút Submit 2,6 giây, xem mục "Nhắc chưa điền đủ – một kiểu duy nhất" cuối tài liệu.)* Không đẩy sang khung chat Coach, để học sinh không rời mắt khỏi card.
- Khi ô nhắc làm card cao thêm, cuộn lại để **mép dưới card nằm trên lề hộp chat** (cùng nguyên tắc định vị card mới), không để card tràn xuống dưới màn hình.

### Hai cách thể hiện đáp án cho bài Chọn
- **Hộp (grid):** dải ô số + nút đáp án bên dưới. Dùng cho bài ghép (bank): 60112, 60171, 60121.
- **Bảng (table):** cột đầu là số câu (1, 2, 3…), các cột tiếp là a b c (mỗi hàng chọn một cột). Dùng cho bài matrix: 60113, 60114, 60123, 60151, 60182.
- Chọn bằng trường `view` ("grid" / "table") trong dữ liệu bài; mặc định bank = hộp, matrix = bảng.
- Bài dạng **bảng**: card Try again cũng là bảng. Hàng đã xong khóa xám, dấu ✓ ở cột đáp án đúng; hàng đang sửa chọn được; hàng chưa tới lượt mờ. Card First try giữ dải ô gọn (không lặp lại bảng đầy đủ).

### Nguyên tắc: nhãn đáp án không được tự lộ đáp án
Bài phát âm / ký hiệu (vd. 60123): nhãn trong app là **a / b**, học sinh phải xem ký hiệu âm trong sách để biết a, b là âm nào. Nếu ghi sẵn /ɑː/ và /ʌ/ thì chỉ cần nghe và ghép trong app là làm được bài mà không cần sách. Gợi ý cũng chỉ dẫn về sách, không nói âm nào dài hay ngắn.

### Ý tưởng để sau: bài đọc T/F quá dễ (60114…)
Chọn bừa T/F vẫn đúng 50%. Phương án đã bàn: sau khi T/F đúng hết, thêm bước "Find the evidence", học sinh chọn số câu tham chiếu trong bài đọc (gắn app với sách mà không đưa chữ của bài đọc vào app). Chưa làm vì: cần biết sách in có đánh số câu không, và cần quy ước câu tham chiếu cho câu False. Phương án "nghe lại bài đọc có highlight trước khi làm" đã bỏ, vì hiện chữ trong app làm app thay sách.
- Dòng nhỏ ở card hoàn thành (kiểu chấm Khóa): đúng hết lần đầu → "Perfect — first try!"; có sửa → "3 of 5 on the first try" (thay cho "3 of 5 on the first try", vì N cộng dồn số lần sửa của mọi câu, dễ hiểu nhầm).
- Khuôn Từng đơn vị (60163, 60174, 60145…): ô câu ở dải đầu card cao 44px, chữ 13px, cùng cỡ với ô của bài Cả bài. Bộ chuyển Speak/Type thu thấp còn 32px để nhường chỗ cho vùng làm bài. 60163 chỉ còn Speak và Type (bỏ Tap).
- Chế độ Speak: sau khi ghi âm, câu STT hiện trong **ô sửa được** ("You said", không kèm dòng hướng dẫn: học sinh tự hiểu ô là sửa được). Học sinh chỉnh cho đúng rồi bấm "That is right"; nội dung đã sửa mới là câu được chấm. "Again" để ghi âm lại. Dùng chung cho mọi bài có Speak.
- Bài Sắp xếp/Trả lời ngắn dạng câu (60163, 60174): card sửa không có dòng "Fix it in your book. Then try again."; chỉ còn dòng "You said", gợi ý và vùng nhập. Dòng nhắc sách (bookcue) chỉ hiện khi bài có đặt cue.
- Bài đọc/gõ lại câu (60163, 60174): bước sửa **chỉ còn vùng nhập**, không có khối "You said" cũ và không có gợi ý. Ô STT mang nhãn "You said" và hiện câu học sinh vừa nói; chạm vào để sửa.
- Ô STT "You said" không có khung vây ngoài: nhãn + ô chữ đặt thẳng trong card, cùng lề với các phần khác.

### Cách chọn bài (keypad và ô Ask your Coach)
- **Keypad, 3 số cuối:** gõ 3 số cuối của mã (số cuối của Unit + Lesson + Task, ví dụ 112 cho 60112). Có đúng một bài khớp → hiện tên bài, nút Open bật ngay, và danh sách các bài trong lesson đó (bài khớp được tô). Có nhiều bài cùng 3 số cuối (từ Unit 10 trở đi) → hiện các bài gợi ý, ghi rõ Unit, chạm để chọn. Không khớp bài nào → quay về danh sách lesson gần nhất, không báo lỗi (vì có thể đang gõ dở một mã 5 số).
- **Ô Ask your Coach:** gõ mã 5 số, hoặc 3 số cuối, rồi bấm gửi hoặc Enter. Khi ô nhập chỉ có số, nút gửi đổi màu tím. 5 số hoặc 3 số khớp một bài → mở bài; 3 số khớp nhiều bài → Coach hiện các lựa chọn; số khác → Coach nhắc mã có 5 số (hoặc 3 số cuối).
- Nói theo mẫu (60125, 60126): vùng ghi âm tách khỏi nút "Listen to the model" bằng đường kẻ; sau khi thu xong, khung ghi âm (sóng, giờ, nút Record) được giữ lại và kết quả ("62/100 · Not yet.") hiện ngay dưới nút Record, để học sinh hiểu kết quả là của lần ghi âm, không phải của nút nghe mẫu.
- **Bố cục mới của Nói theo mẫu (thay mục trước):** hàng đầu là nút loa tròn nhỏ (nghe mẫu) đứng cạnh câu, câu căn trái, từ trọng tâm gạch chân. Bên dưới là vùng ghi âm: sóng, nút mic tròn lớn ở giữa (khi thu chuyển sang ô vuông, xám đậm, có nhịp), chữ trạng thái nhỏ ("Tap to record", giây, "Converting…"). Kết quả hiện ngay dưới nút mic. Không còn hai nút chữ nằm ngang cùng cỡ.
- **Nói theo mẫu, cập nhật (thay mục bố cục trước):** nghe mẫu nằm ở một **card riêng "Listen to the model"**, cùng khuôn card Listen của bài nghe: thanh phát, mỗi câu một mốc có số, chạm số để nghe riêng câu đó. Nghe tự do, không có lượt bắt buộc. Card này luôn nằm ngay trên card câu đang làm (đi theo từng câu như ở bước sửa của bài nghe tổng). Card câu chỉ còn câu mẫu (từ trọng tâm gạch chân), nút mic tròn lớn và kết quả dưới nút mic. Bước sửa nhắc "Listen again in the card above."
- **Nút ghi âm thống nhất:** mọi nơi có ghi âm (Nói theo mẫu, Speak ở bài gõ/nói, bài Mở) dùng nút mic **tròn** lớn, chữ trạng thái nhỏ bên dưới ("Tap to record" → giây → "Converting…"). Không còn nút Record dạng chữ.
- **Nghe lại bản thu của mình (Nói theo mẫu):** thu xong, nút loa tròn nhỏ hơn hiện bên phải nút mic để nghe lại đoạn mình vừa thu; sang bước sửa của cùng câu, nút loa vẫn còn (nghe được lần thu trước). Phác thảo phát âm thanh giả thay cho bản thu thật.
- Card Listen to the model: dòng hướng dẫn chỉ ghi "Tap play to listen" (bỏ "or tap a number…"); bước sửa của Nói theo mẫu không còn dòng "Listen again in the card above."
- **Điểm của lần thu (Nói theo mẫu):** hiện thành con số trần (không vòng tròn, cỡ 26px) **bên trái nút mic** (đối xứng với nút loa nghe lại bên phải): xanh khi đạt, cam khi chưa đạt. Vòng tròn ở lại cho đến khi học sinh thu lần mới, kể cả khi sang bước sửa. Khi đạt, card dừng thêm 1,6 giây rồi mới sang câu tiếp. Dòng dưới nút mic chỉ còn "Passed" hoặc "Not yet.", không lặp lại số điểm.
  - Cập nhật: số điểm để trần, xanh khi đạt, cam khi chưa đạt. Không có dòng chữ kết quả (Passed / Not yet.) dưới nút mic, vì dòng này làm màn hình nhảy.
- Ô "You said" (Speak): nút ghi âm lại là **icon replay** (không chữ, không mic), nằm bên trái; nút "That is right" chiếm phần còn lại.

## Câu tuần tự (khuôn Từng đơn vị) — khóa theo thứ tự, xem lại câu đã xong

- Dải ô số đầu card là **thanh tiến độ có thao tác**: ô câu **chưa tới lượt** bị khóa (mờ, nét đứt, không bấm được); ô câu **đã xong** (✓ / G) bấm được; ô câu **đang làm** sáng tím.
- Bấm ô câu đã xong → trong card hiện bảng **xem lại**: câu hỏi, câu trả lời cuối cùng của học sinh, nhãn lượt (1st try…). **Không có nút Back**: bấm ô số khác để xem câu khác; bấm lại ô đó hoặc ô câu đang làm để quay về. Thanh số là điều hướng duy nhất. Đang ở bước sửa (Try again) vẫn xem lại được câu trước, quay về thì bước sửa còn nguyên.
- **Chỉ xem, không làm lại**: làm lại sẽ phá kết quả "lần đầu" và thứ tự tuần tự. (Nếu sau này cần "làm lại câu trước" thì đó là quyết định riêng, chưa làm.)
- Bài nào muốn cho xem lại thì `u.done({..., rv:{q, a}})` (HTML đã escape). Hiện làm cho 60145; các bài unitFlow khác chưa truyền `rv` nên ô đã xong chưa bấm được — áp dụng dần khi duyệt.
- **Neo mép dưới:** mỗi lần chuyển giữa "xem lại" và "đang làm", chiều cao card đổi nhưng mép dưới card vẫn dính lề trên hộp chat (gọi `scrollToLatest`); phần thay đổi luôn đẩy lên phía trên. Đã đo ở 60145: mép dưới 718, hộp chat 744 ở mọi lần chuyển.
- **Neo mép dưới ở tầng chung (áp dụng mọi bài):** `engine.js` có bộ quan sát đổi kích thước (ResizeObserver) cho mọi tin/card trong chat. Khi học sinh đang ở sát đáy (cách đáy < 150px) mà chiều cao tin cuối đổi — đổi Speak/Type, hiện You said, sửa câu dài ra, ô nhắc, bước sửa, xem lại câu — mép dưới được bù ngay trong cùng khung hình, nên mép dưới đứng yên và phần phát sinh đẩy lên trên. Nếu học sinh đã tự cuộn lên đọc phần trên thì không kéo xuống. Card cao hơn màn hình thì không neo (để thấy đầu card). Đã đo ở 60145 (Speak⇄Type ở câu 1, câu 2, bước sửa; ghi âm → You said → sửa dài → thu lại; xem lại câu), 60163 (đổi cách nhập), 60113: khoảng cách card–hộp chat luôn 26px.
- **Lưu ý kỹ thuật (neo mép dưới):** `.chat` có `scroll-behavior:smooth`, nên mọi lệnh bù cuộn trong bộ neo phải dùng `scrollTo({behavior:"instant"})`; nếu để mặc định, mép dưới trượt dần theo hiệu ứng và học sinh thấy card "nhảy". Cách kiểm tra đúng: ghi vị trí mép dưới tại mỗi lần bố cục đổi (ResizeObserver đăng ký sau bộ neo), không đo sau khi xong.

## Sản phẩm mở · mode "ask" (60146) — học sinh HỎI, AI TRẢ LỜI bằng chữ (đã sửa)

- **Không có phần nghe.** Mỗi đơn vị = một trường hồ sơ: (1) học sinh thu âm (hoặc gõ) **câu hỏi**; (2) AI đánh giá câu hỏi (từ để hỏi, ≥ 4 từ, đúng từ khóa của trường; chưa đạt thì bậc thang sửa như mọi bài); (3) đạt thì **AI Coach trả lời bằng chữ** lấy từ thư viện câu trả lời của bài (`fields[].answer`), học sinh đọc và tự ghi vào hồ sơ trong sách, rồi bấm **Next question** (câu cuối: **Finish**).
- **Không còn bước "gõ lại thông tin đã nghe"**: sản phẩm của học sinh là câu hỏi, nên chấm chỉ ở câu hỏi (Khóa mềm). Nhãn lượt = số lượt sửa câu hỏi; xem lại câu (bấm ô số) hiện câu hỏi đã hỏi + câu AI trả lời.
- Thư viện câu trả lời (nội dung soạn bài) do người soạn viết cho từng trường; cùng cấu trúc với kho câu trả lời của 60145 (trường → câu trả lời đầy đủ).
- Chờ xác nhận: có cần phát âm (nút nghe) cho câu trả lời của AI không — hiện để chữ thuần theo yêu cầu.
- **Kiểu hội thoại cho bài hỏi–đáp (60145, 60146):** lời của học sinh là bong bóng **You** bên phải (avatar xám), lời của AI Coach là bong bóng **Coach** bên trái; card làm bài luôn nằm sau cùng, mép dưới dính hộp chat. 60145: Coach hỏi (có Listen) → học sinh trả lời đạt thì hiện bong bóng You rồi mới sang câu sau. 60146: học sinh hỏi đạt → bong bóng You (câu hỏi) → bong bóng Coach (câu trả lời bằng chữ) → card chỉ còn nhắc ghi hồ sơ + Next. Chỉ hiện bong bóng của câu đã đạt (lần sai nằm trong card sửa, không vào lịch sử hội thoại). **Bỏ cuộc (đã chốt phương án A):** câu mẫu của app KHÔNG giả làm lời học sinh — bong bóng bên phải có nhãn nhỏ **Example question** và màu vàng (không dùng gạch ngang chữ vì gạch = sai/hủy). 60146 có lối ra "Move on · practise later" từ lần sửa thứ 3 (nhãn xám Practise later ở See details). 60145 (dialog) cũng có lối ra "Move on · practise later" từ lần sửa thứ 3; bỏ cuộc thì bong bóng bên phải là câu mẫu có nhãn **Example answer** (màu vàng), học sinh vẫn đi tiếp câu sau.

## Sản phẩm mở · biểu mẫu có chọn trường (60154) — kiểm tra theo trường đã chọn (đã sửa)

- Đối chiếu sách (Lesson 5 · Task 4): 4 dòng ghi chú ngắn (trường em chọn · lý do 1 là một chi tiết từ bài đọc Task 1 · lý do 2 · một hoạt động em muốn làm). App khớp nhãn, tên và thứ tự trường.
- **Lỗi cũ:** lý do 1 chỉ bị bắt khi trùng câu demo; chọn Pine Hill mà ghi chi tiết của Green World (smart board) vẫn "Looks good"; gợi ý sửa cứng tên Green World.
- **Cách mới:** `DEMOS["60154"].schools` = kho chi tiết theo từng trường (nội dung soạn bài, lấy từ bài đọc 60151; bản thật AI so với bài đọc, bản phác thảo dùng từ khóa): `facts` (chi tiết có trong bài đọc về trường đó) và `acts` (hoạt động học sinh làm được ở đó). Trường nào cũng cần kho này khi soạn bài.
  - Dòng **lý do 1** (`fact`): phải khớp chi tiết của ĐÚNG trường đã chọn, ghi chú ngắn ("smart board", "ten classes") được chấp nhận. Không khớp → bước sửa, gợi ý nêu đúng tên trường vừa chọn ("this is not a fact about Pine Hill School").
  - Dòng **hoạt động** (`act`): chỉ **nhắc nhẹ** nếu không phải hoạt động của trường đó ("can students do this at …?"); "Keep it" có từ lần 1, giữ lại không bị tính sai.
  - Dòng **lý do 2**: chỉ cần có nội dung (ý riêng của học sinh).
  - Giữ câu bẫy demo "big swimming pool" ở Green World (bài đọc chỉ có swimming clubs) với lời nhắc riêng.
- Đã thử: Pine Hill + smart board → nhắc đúng tên trường, sửa lại thành chi tiết Pine Hill thì qua; Pine Hill đúng cả → "Looks good"; Pine Hill + swimming club → nhắc nhẹ dòng hoạt động, Keep it được.
- Chưa làm: 60155 (nói dựa trên ghi chú đã lưu của 60154), chưa có trong DEMOS.

## Chấm bài mở (Rubric AI) — màn hình học sinh chỉ hiện NHÃN (đã chốt, bắt đầu từ 60154)

- Bài mở không có đáp án duy nhất nên **không hiện điểm số** cho học sinh (không "4/4", không "Score x/y"). Mỗi dòng/tiêu chí chỉ có nhãn: **Ready ✓** (đạt lần đầu) · **Improved ✓** (có góp ý, sửa rồi đạt) · **Kept, with a note** (giữ ý của mình kèm ghi chú). Không có nhãn "sai".
- Phía sau vẫn **ghi trạng thái từng dòng** để làm báo cáo; nếu cần quy ra số thì dùng "số dòng Ready + Improved / tổng số dòng", chỉ để báo cáo, không hiện lên màn hình học sinh.
- Biểu mẫu nhiều dòng (60154, 60175): đã đúng (card kết thúc chỉ có nhãn, dòng "Saved for 60155"). Dòng phụ "N to check" ở card First try là số dòng cần xem lại, không phải điểm.
- *(Đã áp dụng — xem mục mode "talk" bên dưới: card kết thúc chỉ hiện nhãn.)* Ghi chú cũ: mode "talk" (60116, 60176, 60115…) hiện đang có bảng rubric kèm điểm `v/max` và dòng "Score x/y" — cần đổi sang nhãn khi duyệt các bài này.

## Sản phẩm mở · mode "talk" (60155, và 60116/60166/60176) — nói dựa trên ghi chú đã lưu

- **60155 (sách: Lesson 5 · Study with AI · Task 5):** "Use your notes in Task 4. Talk about the school you choose." Nguồn = ghi chú đã lưu ở 60154 (hiện ở card "Your plan · 60154"); chưa làm 60154 thì dùng ghi chú mẫu (nhãn "Demo notes"). Language Help trong sách (I'd like to go to… because…, I'd like to…, It has… / Students can…) được dùng trong gợi ý sửa.
- Luồng: card ghi chú → **Start speaking · 30–45s** → lượt 1 "Your talk" (thu âm → học sinh xác nhận "You said" → AI nhận xét; thiếu ý thì sửa ngay hoặc **Keep my talk**) → lượt 2 "Coach's question" (hỏi thêm, trả lời 5–15 giây) → card kết thúc.
- Tiêu chí (rubric): ý nội dung (trường, hai lý do, một hoạt động) · ngôn ngữ · phát âm (giả lập) · trả lời câu hỏi thêm.
- **Card kết thúc chỉ hiện nhãn** (đã áp dụng cho cả mode talk): mỗi tiêu chí là Ready ✓ (đạt ngay lần nói đầu) · Improved ✓ (đạt sau khi nói lại) · Kept, with a note (giữ bài); không còn `v/max`, không còn dòng "Score x/y".
- Sửa kèm: khung ghi chú kiểu card tách nhãn/nội dung theo dấu ": " CUỐI CÙNG (nhãn của 60154 tự có dấu ": "); gợi ý sửa lấy từ `demoFeedback[].h2/h3` của từng bài, không dùng chữ mặc định của 60116.
- Lưu ý bản phác thảo: câu nói mẫu của demo luôn là câu của trường Green World, không đổi theo trường học sinh đã chọn ở 60154 (bản thật nói thật, AI nhận xét theo ghi chú đã lưu).

## Cách nhập của biểu mẫu nhiều dòng (60154, 60175) — có thêm nói (đã chốt)

- Ghi chú ở 60154 thực chất là **câu khá dài** ("I can learn English with friends from other countries"), nên không chỉ gõ: **mỗi ô chữ có nút mic tròn nhỏ (32px) bên phải**. Bấm mic → thu (nút đổi thành stop) → "…" → chữ tự điền vào ô, học sinh **sửa được** trước khi Submit (thay cho bước xác nhận "You said" ở bài một ô). Dòng **chọn trường** vẫn là nút chọn. Ô ở bước sửa (Try again) cũng có mic.
- **Quy tắc chọn cách nhập cho dạng Sản phẩm mở:** nội dung học sinh viết trong sách là câu/đoạn → có Speak và Type (60115, 60165, 60145…); chỉ khi một ô là lựa chọn thì ô đó là nút bấm. Không còn bài mở nào chỉ có Type vì "ngắn".
- Lưu ý: ở 60131 (điền từng ô, đáp án một từ) vẫn giữ gõ vì từ ngắn, mic hay nghe nhầm.

## 60175 (Dream School Card) — đối chiếu sách và chỉnh (Lesson 7 · Task 5)

- Sách: "Complete your Dream School Card using words, phrases, or full sentences." 7 dòng (School name · Place · School type · Three facilities · One school activity · One good thing students do · Why I like it) + Word Help gợi ý từ. App khớp 7 dòng và nhãn; Word Help chỉ là gợi ý (không bắt chọn đúng từ), nội dung tự do — app KHÔNG thay Word Help, chỉ dẫn lại trong gợi ý sửa.
- **Kiểm tra thật:** dòng "Three facilities" có `count:3` — app đếm số mục (ngăn bằng dấu phẩy / "and" / ";" / "/"), ít hơn 3 thì vào bước sửa (hint 2: "Add one more from Word Help…"). Các dòng còn lại chỉ cần có nội dung (AI nhận xét "đúng loại ý" ở bản thật). Mô hình: dòng `count` (đếm số mục) dùng được cho mọi biểu mẫu cần "N điều".
- Có mic nhỏ mỗi ô (xem mục cách nhập biểu mẫu); dòng nhập ở bước sửa nhận cả Enter.
- **Lỗi đã sửa trong lúc duyệt:** thêm mic vào ô làm nút Submit của bước sửa không bấm được (mã chọn "nút đầu tiên" trúng nút mic); đã chọn đúng nút trong `.actions`. Demo trap của biểu mẫu không có ô chọn trường (60175) từng có nguy cơ lỗi vì thiếu chỉ số trường — đã xử lý.
- Dữ liệu lưu cho 60176 = "Nhãn: nội dung" từng dòng, hiển thị dạng card nhãn/nội dung ở 60176.
- **Nhắc "chưa điền đủ" ở biểu mẫu (60154, 60175) không thêm dòng chữ dưới ô** (làm card đổi chiều cao): chữ nhắc hiện ngay trên nút Submit ("Fill in every line first", nền cam nhạt, 2,6 giây rồi trả về "Submit"), các ô còn trống được viền cam. Chiều cao card giữ nguyên (đo 650 → 650px). Chỗ khác (bài Chọn, Sắp xếp…) vẫn dùng ô nhắc trong card (`cardNote`); nếu muốn thống nhất cách "nhắc trên nút" cho mọi bài thì quyết định riêng.

## Việc chờ bàn: quy chuẩn chung cho các nút (người dùng dặn 2026-12-15)

Sau này sẽ họp lại **một bộ quy chuẩn nút duy nhất** để tránh "mỗi card một kiểu". Chưa chốt, nên trong lúc duyệt từng bài KHÔNG chỉnh lẻ chiều cao/kiểu nút; ghi lại điểm lệch để bàn một lần. Điểm lệch hiện có:
- Submit/Demo ở biểu mẫu (44px) cao hơn ô nhập (37px) và hàng mic (32px); Submit ở bài từng đơn vị cũng 44px nhưng ô nhập 39px.
- Chiều cao: nút 44px · ô số/đáp án 44px · bộ chuyển Speak/Type 32px · mic ô dòng 32px · mic lớn 64px · nút replay 56px.
- Nút Demo (chỉ để người xem thử) hiện lớn ngang Submit; nhắc "chưa điền đủ": biểu mẫu nhắc trên nút Submit, bài khác nhắc bằng ô trong card.
- Kiểu nút: `.btn.p/.s/.g`, chip, nút mic tròn, icon replay — cần một bảng kích thước và vai trò.

## 60176 (nói dựa trên Dream School Card) — đối chiếu sách và kiểm tra

- Sách (Lesson 7 · Study with AI · Task 6): "Use your Dream School Card from Task 5. Talk about your dream school." Không có Language Help riêng. App khớp: nguồn = thẻ đã lưu ở 60175 (card "Your card · 60175", nhãn/nội dung từng dòng; chưa làm 60175 thì dùng thẻ mẫu "Demo notes") → Start speaking · 30–45s → lượt 1 "Your talk" (thu → xác nhận "You said" → nhận xét; thiếu ý thì sửa ngay hoặc Keep my talk) → lượt 2 câu hỏi thêm của Coach ("What is the best thing about your dream school? Why?") → card kết thúc.
- Tiêu chí: ý từ thẻ · ngôn ngữ (câu đầy đủ) · phát âm (giả lập) · trả lời câu hỏi thêm. Card kết thúc chỉ hiện nhãn (Ready ✓ / Improved ✓ / Kept, with a note), không điểm.
- Đã chạy hết luồng trên khổ 375×812, không lỗi console; thẻ nguồn hiện đúng 7 dòng nhãn/nội dung theo dữ liệu 60175 vừa lưu; gợi ý sửa dùng lời của người soạn ("Add the activity, the good thing students do and why you like it").
- Bản phác thảo: câu nói mẫu của demo luôn là Rainbow School, không đổi theo thẻ học sinh đã lưu (bản thật nói thật, AI nhận xét theo thẻ đã lưu).


---

## Bổ sung 20 mã còn thiếu (bộ bài mẫu đủ 47/47)

Rà lại PDF `GSEC6-U1.pdf` so với bảng `MAP`: 27 mã đã có bài mẫu, **20 mã còn thiếu** nay đã soạn (không đổi code thành phần, chỉ thêm dữ liệu trong `data.js`, dòng hướng dẫn trong `copy.js`).

| Dạng | Mã mới | Dùng khuôn có sẵn |
|---|---|---|
| Chọn · ma trận | 60111, 60122, 60132, 60142, 60152, 60172, 60173 (a/b/c), 60161 (T/F), 60162, 60183 (a/b/c hoặc A/B/C), 60181 (A–C) | `choose` ma trận; 60111/60161/60162/60183 có audio |
| Chọn · ngân hàng | 60141 (4 chỗ), 60143 (8 chỗ), 60153 (5 chỗ, 1 câu thừa) | `choose` bank, mỗi cụm một lần |
| Trả lời ngắn | 60133 (đặt trạng từ, có nhiều vị trí đúng) | `short` mode sentence |
| Nói theo mẫu | 60124 (8 từ, hai nhóm âm) | `repeat` |
| Sản phẩm mở | 60135, 60184 (viết theo khung); 60136, 60185 (nói từ câu đã viết) | `write` và `talk`, chỉ hiện nhãn |

**Đáp án chỉ là dữ liệu mẫu, cần đối chiếu sách in:**
- Suy từ chữ trong PDF: 60111, 60122, 60132, 60142, 60143, 60152, 60153, 60173.
- Giả định, vì PDF không có audio hoặc tranh: script nghe của 60161/60162 (Emily) và 60183 (Haruto); đáp án tranh của 60172 và 60181; thứ tự (2)–(4) của 60141 (chữ trích bị lệch số).

Đã chạy thử cả 20 mã trên khổ điện thoại: card hiện đúng, không lỗi console; luồng nộp bài của 60141, 60143, 60153 và 60181 chạy được (đúng hết thì ra card kết thúc, sai thì vào bước sửa).


**Đã duyệt (2026-12-16):** nhóm Chọn dùng audio 60111, 60161, 60162, 60183 (đáp án và script nghe vẫn cần đối chiếu sách in).

**Đã duyệt (2026-12-16):** nhóm ngân hàng điền 60141, 60143, 60153 (sau khi giữ sẵn chỗ cho dòng Correct/Not yet ở thẻ sửa, `.retry .micro:empty`). Thứ tự (2)–(4) của 60141 vẫn cần đối chiếu sách in.

**Sửa (2026-12-16):** mọi bài Từng đơn vị (viết theo khung, trả lời ngắn dạng câu/sắp xếp từ, nói theo mẫu) đều cho bấm ô câu đã xong để xem lại câu hỏi, câu trả lời và nhãn lượt, như 60145/60146 (trước đó chỉ hai bài này có).

**Bài Study with AI (talk), sửa 2026-12-16:** câu hỏi của lượt nói không còn là bong bóng Coach tách khỏi card mà là câu hỏi của bài tập, nằm trong card (kèm nút Listen). Thanh ô đổi từ "Talk | Q" thành "1 | 2", tiêu đề card "Question 1" / "Question 2"; ô thấp hơn ô câu thường (36px so với 44px, class `talkcard`). Áp dụng cho 60116, 60136, 60155, 60166, 60176, 60185. Chiều cao ô và nút vẫn nằm trong việc chờ bàn quy chuẩn nút chung.

**Xem lại ở bài hội thoại và Study with AI (2026-12-16):** bấm ô đã xong (1) khi đang ở ô 2 hiện cặp "Coach: câu hỏi" (bong bóng trái, nền hồng nhạt) và "You: bản nói đã xác nhận" (bong bóng phải, nền xám), kèm nhãn lượt. Dùng chung cho 60145, 60146 và mọi bài talk; cờ `rv.dlg` trong `u.done`.

**Điều chỉnh kiểu xem lại hội thoại (2026-12-16):** không dùng bóng thoại (dễ nhầm với khung chat chính). Coach: vạch dọc dày 3px màu hồng bên trái, chữ căn trái; You: vạch dọc 3px màu xám bên phải, chữ căn phải; mỗi bên có nhãn nhỏ "Coach" / "You" phía trên.

**Sau câu cuối của bài Từng đơn vị (2026-12-16):** card không biến mất và không thu thành một dòng nữa; nó ở lại trong chat (class `finished` + `keep`), chỉ còn thanh ô, kèm dòng "Tap a number to look back at your answers.". Học sinh bấm bất kỳ ô nào để xem lại câu (đủ cả câu cuối), card kết quả hiện ngay bên dưới. Card cũ chỉ thu gọn khi mở mã khác. Thanh ô dùng ủy quyền sự kiện nên bấm được cả sau khi dựng lại.

**Bài nói theo mẫu (60124, 60125, 60126) – không lộ câu luyện đọc (2026-12-16):** card làm bài chỉ ghi "Read word/sentence/line N from your book." và "Focus on …"; học sinh đọc từ sách. Chữ luyện đọc chỉ hiện ở phần kết quả (See details). Bước sửa không còn chép lại câu; xem lại ô đã xong hiện "Word N / Score". Mẹo âm của người soạn (ví dụ về Monday và lunch) vẫn hiện sau lần đọc chưa đạt vì đó là góp ý, không phải đề.

**Đã duyệt (2026-12-16):** nhóm Sản phẩm mở 60135, 60136, 60184, 60185; bài nói theo mẫu 60124 (không lộ câu luyện đọc, áp dụng cho 60125/60126). Còn chờ: nhóm ma trận a/b/c (60122, 60132, 60142, 60152, 60172, 60173, 60181), 60133; quyết định về dấu ✓ hiện ngay khi có bản ghi (khuôn Từng đơn vị dạng nói).

**Đã duyệt (2026-12-16):** nhóm ma trận a/b/c 60122, 60132, 60142, 60152, 60172, 60173, 60181 (đáp án 60172 và 60181 vẫn cần đối chiếu tranh trong sách in). Còn chờ: 60133.

**Quyết định (2026-12-16):** ở bài nói/đọc theo khuôn Từng đơn vị, giữ nguyên thứ tự: ghi âm, học sinh xác nhận bản ghi ("That's right"), rồi mới hiện ✓/chưa đạt. Không hiện kết quả trước khi xác nhận.

**Đã duyệt (2026-12-16):** 60133. Toàn bộ 20 mã bổ sung đã được duyệt; bộ bài mẫu 47/47.

---

## Quy chuẩn nút (đã chốt 2026-12-16; thay mục "Việc chờ bàn" ở trên)

Ba bậc kích thước, áp dụng cho mọi card:

| Bậc | Cao | Dùng cho |
|---|---|---|
| **Chính** | 44px | Submit, Start, Save, Next; ô đáp án (a/b/c, T/F, A–C), ô số trong bài sắp xếp, ô câu trong thanh tiến độ (kể cả ô 1 \| 2 của Study with AI), ô nhập chữ, nút play của bài nghe |
| **Phụ** | 32px | Bộ chuyển Speak/Type; mic nhỏ ở từng ô dòng; nút nghe ngắn (tròn, chỉ icon loa, có `aria-label="Listen"`); chip trong khung chat; nút Demo |
| **Ghi âm** | 64px | Mic ghi âm chính |

Quyết định kèm theo:
- Nút nghe ngắn: mọi nơi (trong card, trong bong bóng Coach) dùng nút tròn 32px chỉ icon loa, đặt bên trái nội dung cần nghe. Bài nghe dài vẫn dùng nút play 44px và thanh tua.
- Nút Demo (chỉ người duyệt dùng): 32px, kiểu chữ phụ không viền, nằm bên trái Submit; Submit giữ 44px.
- Ô nhập chữ 44px; hàng có mic nhỏ thì mic căn giữa theo chiều dọc.
- Ô 1 \| 2 của Study with AI đưa về 44px, không còn ngoại lệ 36px.
- Đã đo 16 màn hình trên khổ 375×812: mọi nút nằm trong ba bậc trên (ngoại lệ có chủ ý: vạch đánh dấu trong thanh tua bài nghe, ô bảng ma trận 45px do viền).
- Các điểm lệch ghi ở mục "Việc chờ bàn" phía trên nay đã giải quyết; riêng cách nhắc "chưa điền đủ" (biểu mẫu nhắc trên nút Submit, bài khác nhắc trong card) vẫn là hai kiểu và chưa bàn.

**Chuẩn nút máy tính (Admin, Giáo viên; chốt 2026-12-16):** 36px chính, 28px phụ trong dòng bảng; nút chính tím #8B0450 (một nút mỗi vùng), nút thường viền xám, ghost không viền, nút nguy hiểm chữ đỏ có xác nhận. Xanh dương chỉ cho liên kết, chip, mục đang chọn. **[Chốt 2026-12-23]** Trang Admin: mỗi dòng bảng một nút, việc khác trong menu ⋯; chỉ nêu trạng thái khác bình thường; hỏi lại bằng hộp chung của console. Chi tiết ở Spec v2 mục 5.2. Màn "Lớp học" của học sinh đã đưa nút phụ từ 34px về 32px.

**Nhắc "chưa điền đủ" – một kiểu duy nhất (chốt 2026-12-16):** mọi bài nộp một lần (chọn ma trận/ngân hàng, sắp xếp, điền chỗ trống, biểu mẫu) nhắc ngay **trên nút Submit**: nút đổi sang nền cam, chữ ngắn (ví dụ "Answer all 6 items first", "Fill all places first", "Fill in every blank first", "Fill in every line first") trong 2,6 giây rồi trả về "Submit"; ô còn trống được viền cam. Không thêm dòng chữ dưới card nên card không đổi chiều cao. Hàm dùng chung `nudgeSubmit(c,msg,targets)` trong `engine.js`; không còn `cardNote` cho việc này và không còn dòng tiếng Việt kèm theo.

**Đã duyệt (2026-12-16):** quy chuẩn nút 3 bậc 44/32/64 và cách nhắc "chưa điền đủ" trên nút Submit. Việc kế tiếp: đối chiếu dữ liệu giả định với sách in và audio (60112, 60123, 60134, 60141, 60144, 60161, 60162, 60172, 60181, 60183); khi được yêu cầu thì soạn Spec v2.
