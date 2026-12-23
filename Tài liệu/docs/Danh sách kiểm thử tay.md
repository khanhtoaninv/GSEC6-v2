# GSEC6 – Danh sách kiểm thử tay

Danh sách duy nhất để nghiệm thu bằng tay, viết lại ngày 2026-12-22 theo Spec v2 và App bản 0.5.3 (Kế hoạch v2 K6, bước 4.20). Thay mọi danh sách G1.x–G4.x và mục 0–10 của bản phác thảo; bản cũ xem trong lịch sử git. Các số cũ còn được tài liệu khác nhắc tới ghi ở cuối tệp.

**Cách ghi:** sau mỗi mục ghi **OK**, **Lỗi** (kèm mô tả hoặc ảnh) hoặc **Ý kiến** (muốn đổi). Mẫu ghi lỗi: `[số mục] [mã bài] → điều thấy → điều muốn`.

**Cột "Đợt":** 1 là làm trước, đủ để cho một lớp dùng thử; 2 là làm sau.

## Chuẩn bị

1. Lấy bản mới nhất, rồi ở thư mục gốc chạy lần lượt `pnpm install`, `pnpm db:migrate` (bản 0.5.3 có migration 0006), `pnpm dev`. Máy chưa từng nạp nội dung thì chạy thêm `pnpm seed` trước `pnpm dev`. Lệnh này xóa nội dung và **lượt làm cũ** của máy, tài khoản thử giữ nguyên.
2. Tạo tài khoản Admin: `pnpm account:create admin <tên>`, ghi lại mật khẩu tạm. Các tài khoản khác tạo trong Console.
3. App học sinh: `http://localhost:5180`, khổ 375×812 (Chrome DevTools → Mobile). Console: `http://localhost:5181`. Hai app ở máy dev dùng chung cookie nên mở ở **hai trình duyệt khác nhau**.
4. Điện thoại: mở địa chỉ `Network:` mà Vite in ra. Qua `http://` thì micro không chạy; bài có Type vẫn làm được.
5. Việc chạy theo giờ (gửi tin, xóa ghi âm) gọi tay bằng `curl http://localhost:8791/__scheduled`.

**Cái gì đang là giả lập:** chuyển giọng nói thành chữ luôn trả trống (tự gõ câu vừa nói); điểm phát âm là số đặt sẵn, mỗi lần đọc lại cộng 12; AI xét bài bằng từ khóa; Zalo chỉ ghi nhật ký. Vì vậy **chưa đánh giá được chấm đúng hay sai** ở bài nói và bài mở, chỉ duyệt luồng, chữ và giao diện.

## A. Đăng nhập và màn chat

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| A1 | 1 | Đăng nhập học sinh bằng mật khẩu tạm | Buộc đổi mật khẩu; ngắn hơn 8 ký tự, trùng mật khẩu tạm, nhập lại khác đều báo rõ |
| A2 | 2 | Nhập sai mật khẩu 5 lần | Lần thứ 6, kể cả đúng, báo "Too many tries…" kèm số phút |
| A3 | 1 | Màn chat lúc mới mở | Coach chào theo tên, có dòng tiếng Việt nhỏ; nút keypad và nút ☰ cùng cỡ ở góc phải |
| A4 | 1 | Gõ `60113`, `113`, `999`, `1234`, `99999`, một câu chữ bất kỳ | Mở bài; mở bài theo 3 số cuối; "No task ends in 999"; nhắc mã 5 số ở hai trường hợp kế; câu trả lời cố định của Coach |
| A5 | 1 | Keypad: gõ 3 số cuối, gõ đủ 5 số, bấm chip Lesson | Hiện tên bài, nút Open sáng; bài đã xong có dấu ✓ |
| A6 | 1 | Đang làm dở, gõ mã khác; rồi gõ lại chính mã đang làm | Hỏi Keep going / Switch, và Keep going / Start again; bài cũ thu thành dòng "· not finished" |
| A7 | 1 | Mép dưới của tin và card ở mọi bước | Luôn cách ô nhập một khoảng cố định; cuộn lên đọc thì không bị kéo xuống |
| A8 | 1 | **Điện thoại thật** (một iPhone Safari, một Android Chrome): 60131, 60163, 60175, 60165 bằng Type | Bàn phím ảo không che ô đang gõ; sang câu kế thì bàn phím giữ nguyên, card không nhảy |
| A9 | 2 | Mạng chậm (DevTools → 3G): gửi câu 1 của 60115 bằng Type rồi gõ ngay câu 2 | Chữ gõ trong lúc chờ còn lại khi sang câu 2; câu 1 không bị mang theo |
| A10 | 2 | Menu ☰: chạm ra ngoài, phím Escape | Đóng menu; có Lớp học, Báo lỗi, Đăng xuất, số phiên bản |
| A11 | 2 | Màn đổi mật khẩu: nhập sai mật khẩu tạm 5 lần, rồi nhập đúng | Lần thứ 6 báo "Too many tries…" kèm số phút (Console: "Nhập sai mật khẩu tạm nhiều lần…") |
| A12 | 2 | Bật trình đọc màn hình (VoiceOver hoặc TalkBack), gõ `999` rồi mở `60113` | Câu trả lời của Coach được đọc lên; dòng tiếng Việt đọc bằng giọng Việt; chọn đáp án trong card không bị đọc lại cả card |
| A13 | 1 | 60113: nộp lượt đầu có câu sai, tải lại trang; bấm Keep going | Coach hỏi có dòng tiếng Việt; vào lại đúng câu đang sửa, First try và lựa chọn đã khóa còn nguyên |
| A14 | 1 | Lặp lại A13 với 60133 (đang ở câu 2), 60145, 60154, 60116; và bấm Start again ở một bài | Các câu đã xong còn xem lại được, "You said" là câu gần nhất; Start again thì làm từ đầu |
| A15 | 2 | Mở một bài mà chưa nộp gì rồi tải lại; có bài dở nhưng gõ mã khác | Không hỏi; mở mã khác luôn, lần tải lại sau không hỏi bài cũ nữa |
| A16 | 1 | Mở App trên máy tính, phóng to và thu nhỏ cửa sổ; mở Lớp học, Báo lỗi, keypad | App nằm trong khung bo góc, giữa màn hình; mọi màn phủ nằm gọn trong khung; trang không có thanh cuộn thừa |
| A17 | 1 | Mở 60111, làm xong, mở mã khác | Đầu trang hiện "60111 · A special day" lúc làm, xong thì về "Ready · enter a code"; Submit nền tím, bấm khi thiếu câu thì chuyển cam |
| A18 | 1 | Trên điện thoại nhỏ: mở 60113, trả lời sai vài câu | Góc card đếm "3/6 answered"; bấm chỗ nào trong ô cũng chọn được; bước sửa thấy cả gợi ý và hàng đang sửa |
| A19 | 1 | Làm xong một bài; bật "giảm chuyển động" trên máy rồi làm lại | Coach vui, dấu ✓ phóng nhẹ một lần; bật giảm chuyển động thì đứng yên |

## B. Làm bài: khóa đáp án

Quy tắc chung ở mọi bài: không có nút Show answer; đáp án đầy đủ chỉ hiện ở card kết thúc.

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| B1 | 1 | 60113: bấm Submit khi chưa chọn hết | Nút đổi nền cam "Answer all 6 items first" khoảng 2,6 giây; ô trống viền cam; card không đổi chiều cao |
| B2 | 1 | 60113: sai hai câu rồi sửa | First try có ✓/✗ và câu trả lời của em; Try again chạm là nộp; lựa chọn sai bị khóa; từ lần sửa 2 có "Tiếng Việt", từ lần 3 có dòng nhắc mở sách |
| B3 | 1 | 60113: card kết thúc, See details, Reset | "x of y on the first try" hoặc "Perfect — first try!"; nhãn từng câu; Reset làm lại ngay, không hỏi; Coach mời mã kế tiếp |
| B4 | 1 | 60112, 60121 (ngân hàng) | Chữ đã dùng nền xám nhưng vẫn bấm được để chuyển ô; số ×n giảm khi dùng |
| B5 | 1 | 60111 (bài nghe tổng) | Lượt 1 không kéo được, Stop về 0, nghe hết mới hiện bảng; lượt 2 kéo được, có mốc đoạn; card kết thúc có Script |
| B6 | 2 | 60123, 60161, 60162, 60182, 60183 | Như B5 |
| B7 | 1 | 60164, 60144 (sắp xếp) | Câu cố định là ô xám; nhãn đã dùng chuyển ô được; 60144 tách kết quả theo hai hội thoại |
| B8 | 1 | 60131 (điền chỗ trống) | Câu 7, 8 có hai ô; Enter sang ô kế, không nộp |
| B9 | 1 | 60163, 60133 bằng Type | Một card cho cả bài; sai thì gợi ý hiện trong chính card đó, chữ vừa gõ còn để sửa; chạm số để xem lại câu cũ |
| B10 | 1 | 60133 bằng Speak | Bấm mic, dừng, "Converting…", ô You said trống để gõ, bấm That's right mới chấm |
| B11 | 2 | Viết cách khác vẫn đúng: 60133 câu 1 "Usually, I do my homework after dinner"; 60134 dùng "Minh" thay "He"; 60174 "7:15" thay "7.15" | Đều được chấm đúng. Câu nào đúng mà App báo sai thì ghi nguyên văn |
| B12 | 1 | 60186 (Think & Act) | Chọn một ý hoặc "Other idea…"; "Saved!", không có điểm |

## C. Làm bài: nói và mở

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| C1 | 1 | 60163 Speak: bấm mic lần đầu; nghe lại bản vừa thu; Again | Trình duyệt chỉ xin quyền lúc bấm mic; nghe đúng tiếng vừa thu; dừng thì biểu tượng micro tắt |
| C2 | 2 | Chặn quyền micro; đang thu mà đổi mã hoặc chuyển sang app khác | Báo rõ, đổi sang Type làm tiếp được; lần thu bị bỏ |
| C3 | 1 | 60125 (đọc câu) | Card không in câu luyện đọc trước; điểm theo từng câu; Move on có từ lần chưa đạt thứ ba |
| C4 | 2 | 60124 (đọc từ, 8 đơn vị) và 60126 (chant) | Thanh ô hai hàng ở 60124; điểm đạt của chant là 65 |
| C5 | 1 | 60145: trả lời "Nam", rồi "His name is Nam." | Lần đầu nhắc dùng câu đầy đủ; lần sau đạt, cặp Coach/You ở phía trên card |
| C6 | 1 | 60146: hỏi "What's your friend's name?" | Coach trả lời bằng chữ, nhắc ghi vào sách; Next question |
| C7 | 1 | 60115: câu 1 gõ "Big school"; giữ hoặc sửa | Một góp ý; "Keep my sentence" có ngay lần đầu; nhãn "Improved ✓" hoặc "Kept, with a note" |
| C8 | 2 | 60115: một câu gửi bốn lần không đạt | Lần sau chỉ còn "Keep my sentence" |
| C9 | 1 | 60165: gõ "I like my school." rồi viết đủ ý | Dải tiêu chí sáng dần; dòng đếm từ chỉ nhắc, không tính sai |
| C10 | 1 | 60154, 60175 (biểu mẫu): thiếu dòng, sai dòng, Keep it | Nhắc điền đủ; chỉ ra đúng dòng cần xem; giữ được ý của mình |
| C11 | 1 | 60175 vừa mở ở khổ 375×812 | Card 7 dòng cao hơn khung chat, Submit **bị che một phần**. Ghi ý kiến: để vậy hay thu gọn |
| C12 | 1 | Card kết thúc của bài mở | Chỉ có nhãn, **không có con số điểm nào** |
| C13 | 1 | Làm 60115 rồi 60116; mở 60136 khi chưa làm 60135 | "Saved by you" và đúng câu vừa viết; "Demo notes" kèm lời nhắc của Coach |
| C14 | 2 | Bốn cặp còn lại: 60154→60155, 60165→60166, 60175→60176, 60184→60185; Reset ở mã nguồn | Đúng bài vừa lưu; sau Reset thì về "Demo notes" |
| C15 | 1 | 60116: trả lời hai câu hỏi bằng mic; rồi chặn micro và làm lại | Bình thường không gõ thay được; micro bị chặn thì có ô gõ, tiêu chí phát âm ghi "Not checked" |

## D. Dịch vụ bị lỗi hoặc hết hạn mức

Đổi ở Console → **Cấu hình**. Xong nhớ trả lại Giả lập và hạn mức 30 / 100 / 900.

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| D1 | 1 | Tắt "AI xét bài mở"; gửi một câu 60115 và nộp 60154 | Báo AI đang lỗi, chữ không mất; giữ được bài với nhãn "Not checked"; biểu mẫu có "Save without a check" |
| D2 | 2 | Tắt "Chấm phát âm"; đọc một câu ở 60125 | Move on có ngay; câu bỏ qua không kéo điểm trung bình xuống |
| D3 | 2 | Tắt "Chuyển giọng nói thành chữ"; nói ở 60163 | Báo rõ, đổi sang Type làm tiếp được |
| D4 | 2 | Giây ghi âm = 5, thu quá 5 giây; Lượt AI một mã = 1, gửi hai lần ở 60115 | Báo hết phần của hôm nay; không tính là một lần làm sai |

## E. Lớp học và báo cáo của học sinh

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| E1 | 1 | Chưa ở lớp nào, mở App | Coach nhắc đúng một câu, không chặn làm bài |
| E2 | 1 | ☰ → Lớp học: nhập mã lớp (chữ thường, hoặc dán cả mã) | Thẻ xem trước ghi lớp, giáo viên, sĩ số và **giáo viên sẽ xem gì**; chưa chấp nhận thì chưa vào lớp |
| E3 | 1 | Có lời mời đang chờ, mở lại App | Nút ☰ có chấm; chip "Xem lời mời"; chấp nhận, từ chối được |
| E4 | 2 | Nhập sai mã lớp 5 lần | Báo số lần còn lại, rồi khóa 15 phút; lời mời vẫn nhận được |
| E5 | 1 | Mở Lớp học khi đang làm dở, quay lại; rời lớp | Bài đang làm còn nguyên; rời lớp có hỏi, giáo viên không còn thấy em |
| E6 | 1 | Gõ `60110`, `60100` | Card báo cáo: số mã đã xong, lời khích lệ; không so sánh với bạn; bài mở chỉ có nhãn |
| E7 | 1 | Xong mã cuối của một Lesson, rồi làm lại mã đó | Lần đầu có lời mừng và chip "See report" ở hàng riêng; lần sau không mừng lại |
| E8 | 2 | Huy hiệu, chuỗi ngày, mã nên làm lại | Đủ rõ, không gây áp lực |
| E9 | 1 | ☰ → **Báo lỗi** khi đang mở một bài: gõ, gửi, quay lại | Ghi đúng mã đang mở; "còn gửi được 4 lần"; bài đang làm còn nguyên |
| E10 | 2 | Gửi báo lỗi lần thứ 6 trong ngày | Báo đã đủ 5 lần, chữ vẫn còn trong ô |

## F. Trang Giáo viên

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| F1 | 1 | Đăng nhập, tạo lớp Khối 6, sao chép mã và tin nhắn mẫu | Vào thẳng Lớp của tôi, không thấy công cụ Admin; tin mẫu đủ rõ để gửi |
| F2 | 1 | Mời một tên đúng và một tên không có thật | Hai lần báo giống hệt nhau; hủy được |
| F3 | 1 | Tiến độ sau khi học sinh làm vài mã | "4/5 đúng ngay", "83 điểm", bài mở **chỉ có nhãn**; bảng cuộn ngang, cột tên đứng yên |
| F4 | 1 | Câu sai nhiều | Tỉ lệ hợp lý; đọc chữ là biết câu nào |
| F5 | 1 | Bấm tên học sinh → Xem bài; tab Báo cáo | Từng lần trả lời, gợi ý đã dùng; không sửa được kết quả; "Cần ôn" hợp lý |
| F6 | 1 | Bật đồng ý lưu ghi âm cho một em, em nói ở 60133; giáo viên bấm Nghe | Chỉ câu đã nói có nút Nghe, nghe đúng bản thu cuối; em chưa có đồng ý thì không có nút |
| F7 | 2 | Bỏ đồng ý ghi âm, giáo viên tải lại; gọi việc chạy theo giờ; bật đồng ý lại | Mất nút Nghe ngay; bản cũ không còn |
| F8 | 2 | Xuất CSV, mở bằng Excel | Tiếng Việt đúng dấu; "4/5" không thành ngày tháng |
| F9 | 2 | Đổi khối của lớp sang 7 rồi đổi lại 6 | Có hỏi; kết quả còn nguyên |

## G. Admin: tài khoản và Kho Task

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| G1 | 1 | Tạo giáo viên, hai học sinh (một em có số phụ huynh và hai ô đồng ý); sửa hồ sơ; đặt lại mật khẩu; khóa, mở khóa | Số phụ huynh chỉ hiện 3 số cuối; mật khẩu tạm hiện một lần trong hộp riêng, chép được, Esc không làm mất; khóa có hỏi |
| G2 | 2 | Tìm "nguyen" khi có em họ Nguyễn; lọc theo vai trò | Tìm không cần dấu |
| G3 | 1 | Kho Task: lọc, tìm, sửa tên một Lesson | Đúng thứ tự Task ID; tên mới hiện ngay |
| G4 | 1 | Soạn 60113, 60121, 60186: đọc biểu mẫu, chạy thử ở panel xem trước | Dễ hiểu, đủ ô; xem trước đổi theo sau khoảng nửa giây, chạy được tới card kết thúc |
| G5 | 1 | Đổi tên và một đáp án của 60113 → Lưu nháp; mở bằng học sinh; Xuất bản | Trước khi xuất bản học sinh thấy bản cũ, sau đó thấy bản mới |
| G6 | 2 | Lướt các dạng còn lại: 60164, 60163, 60131, 60133, 60124, 60115, 60116, 60154, 60165, 60145, 60146 | Ô nào khó hiểu, thiếu hoặc thừa |
| G7 | 1 | "+ Task": tạo một bài ở Khối 9 Unit 98 | Danh sách việc cần sửa rõ; thoát giữa chừng không để lại bài rỗng |
| G8 | 2 | 60165: Thử câu, sửa một lời sửa, Duyệt tất cả | Thấy cụm nào khớp; trạng thái lời sửa đúng |
| G9 | 2 | Xuất bản bản mới của 60115, mở 60116 | 60116 có "Cần rà lại"; bấm "Đã rà lại" thì hết |
| G10 | 1 | 60111: tải một tệp MP3, lấy mốc cho vài đoạn, xuất bản, nghe trên máy học sinh (cả iPhone) | Tiếng thật; mốc đoạn và Script đúng |
| G11 | 2 | Đổi Task ID; Ẩn, Khôi phục; Xóa hẳn bài đã có người làm và bài chưa ai làm | Hộp hỏi nêu đủ ảnh hưởng; bài đã có người làm thì không xóa được; Xóa hẳn phải gõ lại mã |
| G12 | 1 | Trình soạn 60113: xóa một ô bắt buộc, bấm lỗi trong danh sách; cuộn xuống cuối rồi Ctrl/Cmd + S; Bài sau, Bài trước | Tới đúng ô, thanh trên không che ô; lưu được không phải cuộn; đi đúng thứ tự đang lọc |
| G13 | 1 | Đang sửa dở thì bấm Back của trình duyệt; tải lại trang khi đang mở một bài | Có hỏi, chọn Ở lại thì chữ còn nguyên; tải lại vẫn ở bài đó |
| G14 | 2 | Kho Task: lọc "Cần xử lý", chọn vài bài, gỡ rồi xuất bản lại cùng lúc | Hỏi một lần, nêu đúng số bài; bài lỗi được báo riêng |
| G15 | 2 | Mở trang Admin trên điện thoại: tìm và khóa một tài khoản, gỡ một bài | Không tràn ngang; menu và thẻ dễ bấm |

## H. Admin: Task Form, Cấu hình, Giám sát

| # | Đợt | Việc | Cần quan sát |
|---|---|---|---|
| H1 | 1 | Task Form: mở vài dạng, tìm chữ, đọc ghi chú "hiện ở đâu" | Đủ rõ để biết chữ đó nằm chỗ nào trong App |
| H2 | 1 | Sửa chữ nút Submit của "Chọn · ma trận", xem trước, Lưu nháp, mở 60113 bằng học sinh, rồi Xuất bản | Xem trước đổi ngay; học sinh chỉ thấy sau khi xuất bản; 60121 không đổi. Xong bấm "Về mặc định" rồi xuất bản lại |
| H3 | 1 | Xóa `{n}` trong một câu | Báo ngay dưới ô, không lưu được |
| H4 | 2 | Tham số: đổi "Lần thử bắt đầu có nút Tiếng Việt" thành 1, xuất bản, làm sai một câu ở 60113 | Nút Tiếng Việt có từ gợi ý đầu. Xong trả về mặc định |
| H5 | 2 | Cấu trúc; Mã đang dùng → Soạn | Cấu trúc chỉ xem; mở đúng bài trong Kho Task |
| H6 | 1 | Cấu hình → Câu Coach chung: mở nhóm Chào, sửa lời chào, mở lại App học sinh | Học sinh thấy lời chào mới. Xong trả về mặc định |
| H7 | 2 | Cấu hình → Tin Zalo: sửa một ô, đọc tin mẫu | Tin mẫu đọc trôi chảy; không có điểm |
| H8 | 1 | Nội dung phụ: tìm một từ, bấm Soạn | Đúng bài; chỉ xem, không sửa ở đây |
| H9 | 1 | Giám sát → Báo lỗi: đọc báo lỗi ở E9, bấm mã bài, quay lại, bấm Đánh dấu đã xử lý | Mở đúng bài; có tên đăng nhập, mã bài, bản App; xử lý xong thì rời danh sách, xem lại được |
| H10 | 1 | Em có số và đồng ý Zalo xong một Lesson, gọi việc chạy theo giờ; Giám sát → Tin Zalo | Một dòng "Đã gửi (Giả lập)"; không có tin thật nào |
| H11 | 2 | Giám sát → AI và giọng nói sau khi làm D1; Nhật ký thao tác sau khi sửa vài thứ | Thấy lần lỗi; nhật ký ghi ai làm gì, lúc nào, bằng tiếng Việt |

## I. Nội dung và quyết định

| # | Đợt | Việc |
|---|---|---|
| I1 | 1 | Đọc `Nội dung đợt 1.md` tới `Nội dung đợt 4.md`, so với sách: đáp án, gợi ý 3 bậc, lời sửa nháp của 60115, 60135, 60154, 60165, 60175, 60184; các mục **GIẢ ĐỊNH** |
| I2 | 1 | Các mục **[Đề xuất, chờ duyệt]** ở Spec v2 mục 18.3 (GĐ3, 4A, 4B, 4C, 4D) và ADR 0006: ghi duyệt hay đổi từng mục |
| I3 | 1 | Hai câu phải chốt trước khi nối Zalo thật: tin có tên học sinh hay không; giờ được phép gửi |

## Kết quả máy thử 2026-12-23 (bản 0.5.12)

Máy bấm thật trên bản build với Chromium và dịch vụ giả lập. Đây **không thay** cho người thử: máy chỉ xác nhận App chạy đúng, không đánh giá được dễ hiểu, dễ dùng hay cảm giác trên điện thoại thật.

| Kết quả | Mục |
|---|---|
| Đạt, đi riêng trong lần này | A11, A16, A19 (chỉ phần giảm chuyển động); B11; C8, C14; D1–D3; D4 (chỉ hạn mức AI); E4, E10; F2 (chỉ phần mời), F7, F9; G1 (tạo, khóa, mở khóa), G2, G3, G7, G9, G11 (trừ xóa bài chưa ai làm), G12, G15; H3, H4, H7–H11 |
| Đã có ca e2e chạy qua, chưa ai xem bằng mắt theo danh sách | A1, A2, A4–A7, A9, A13; B1–B10, B12; C1–C7, C9, C10, C12, C15; E1–E3, E5–E7, E9; F1, F3–F6; G4, G5, G8, G10 (trừ nghe trên iPhone), G13, G14; H1, H2, H5, H6 |
| Chưa thử theo danh sách | A3, A10, A14 (các mã ngoài 60113), A15, A17, A18; D4 (giây ghi âm); G1 (đặt lại mật khẩu đã có ca bàn phím); G11 (xóa bài chưa ai làm) |
| Còn cần người | A8 (iPhone, Android thật), A12 (trình đọc màn hình), C11, E8, F8 bằng Excel, G6, G10 trên iPhone, toàn bộ mục I; và mọi mục ở trên khi xét "có dễ hiểu không" |

Ghi chú khi thử:

- Lúc hết hạn mức của riêng một mã (D4), App báo "all your AI checks for today", nghe như hết cho mọi mã.
- Tắt dịch vụ trong Cấu hình thì Giám sát ghi "Không kết nối được", chưa phân biệt với dịch vụ hỏng thật.
- Hai App chưa có biểu tượng trên tab trình duyệt.

## Số cũ còn được nhắc tới

| Số cũ | Nay là |
|---|---|
| G1.15, G2.15, G3.29 | A8 |
| G1.x còn lại | A, B, G |
| G2.x còn lại | B |
| G3.1–G3.31 | C, D, I (G3.19 là C11, G3.31 là I2) |
| G4.1–G4.21 | E, F, G |
| G4.22–G4.32 | E, F, H, I |
| G4.33–G4.43 | G, I |
