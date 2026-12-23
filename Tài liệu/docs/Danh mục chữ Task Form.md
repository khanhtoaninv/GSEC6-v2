# Danh mục chữ Task Form

Tệp sinh tự động bằng `pnpm texts:doc` từ `packages/content/src/public/texts/`. Không sửa tay.

Chữ mặc định lấy từ danh mục của v1, rà theo Spec v2 ngày 2026-12-21. Admin sửa ở Task Form (lớp 2) hoặc ghi đè
theo bài (lớp 3); câu Coach chung sửa ở Cấu hình (lớp 1). Chữ sửa phải giữ đủ biến `{…}` và chỉ dùng thẻ `<b>`.

Tổng: 238 khóa chữ dạng bài, 66 câu Coach chung.

## Task Form dùng nhóm chữ nào

| Task Form | Mã dạng | Khuôn · chấm | Nhóm chữ | Số khóa | Tham số |
|---|---|---|---|---|---|
| Chọn · ma trận | `choose.matrix` | batch · key | common, finish, tag, listen, script, choose | 63 | stepMs = 650; nudgeMs = 2600; viFromTry = 2; display = table |
| Chọn · ngân hàng | `choose.bank` | batch · key | common, finish, tag, listen, script, choose | 63 | stepMs = 650; nudgeMs = 2600; viFromTry = 2; display = box |
| Chọn không khóa | `choose.noKey` | batch · none | common, finish, tag, noKey | 50 | — |
| Sắp xếp · theo nhãn | `order.label` | batch · key | common, finish, tag, order | 55 | stepMs = 650; nudgeMs = 2600; viFromTry = 2 |
| Sắp xếp · mảnh từ | `order.pieces` | sequence · key | common, finish, tag, rec, input, seq | 70 | stepMs = 700; viFromTry = 2; modes = ["speak","type"]; defaultMode = speak |
| Trả lời ngắn · điền chỗ trống | `short.blanks` | batch · key | common, finish, tag, blanks | 52 | stepMs = 650; nudgeMs = 2600; viFromTry = 2 |
| Trả lời ngắn · viết câu | `short.sentence` | sequence · key | common, finish, tag, rec, input, seq | 70 | stepMs = 700; viFromTry = 2; modes = ["speak","type"]; defaultMode = speak |
| Nói theo mẫu | `repeat` | sequence · scale | common, finish, tag, listen, rec, repeat | 79 | stepMs = 900; viFromTry = 2; pass = {"Word":70,"Sentence":70,"Line":65,"default":70} |
| Viết theo khung | `open.write` | sequence · rubric | common, finish, tag, rec, input, open, write | 86 | stepMs = 800; viFromTry = 2; modes = ["speak","type"]; defaultMode = speak |
| Nói với AI | `open.talk` | sequence · rubric | common, finish, tag, rec, input, open, talk | 99 | stepMs = 800; viFromTry = 2; q2Sec = [5,15] |
| Biểu mẫu thẻ | `open.form` | batch · rubric | common, finish, tag, rec, input, open, form | 103 | stepMs = 650; nudgeMs = 2600; viFromTry = 2 |
| Đoạn văn có checklist | `open.para` | sequence · rubric | common, finish, tag, rec, input, open, para | 84 | stepMs = 800; viFromTry = 2; modes = ["speak","type"]; defaultMode = speak |
| Hỏi–đáp theo thẻ | `open.dialog` | sequence · softKey | common, finish, tag, rec, input, open, soft, dialog | 82 | stepMs = 800; viFromTry = 2; modes = ["speak","type"]; defaultMode = speak; minWords = 4 |
| Học sinh hỏi AI | `open.ask` | sequence · softKey | common, finish, tag, rec, input, open, soft, ask | 86 | stepMs = 800; viFromTry = 2; modes = ["speak","type"]; defaultMode = speak; minWords = 4 |

## Chữ dạng bài (lớp 2, Task Form)

### Nhóm `common` · Chung mọi dạng

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `common.submit` | Submit | — | Nút gửi bài (nút chính dưới card làm bài). |
| `common.tryAgain` | Try again | — | Nút gửi lại sau khi sửa câu sai. |
| `common.firstTry` | First try | — | Tiêu đề phần kết quả lần làm đầu. |
| `common.correct` | ✓ Correct | — | Dòng báo đúng sau khi gửi một câu hoặc một đơn vị. |
| `common.notYet` | Not yet. | — | Dòng báo chưa đúng sau khi gửi. |
| `common.correctSub` | Correct | — | Nhãn nhỏ cạnh câu đã đúng trong card sửa. |
| `common.needsRepair` | Needs repair | — | Nhãn nhỏ cạnh câu cần sửa trong card sửa. |
| `common.yourAnswers` | Your answers | — | Tiêu đề card xem lại câu trả lời. |
| `common.items` | {n} items | `{n}` | Dòng phụ đếm số câu của bài ({n} = số câu). |
| `common.answered` | {done}/{n} answered | `{done}`, `{n}` | Góc phải card làm bài: số câu đã trả lời trên tổng số câu ({done}/{n}). |
| `common.oneItem` | 1 item | — | Dòng phụ khi bài chỉ có một câu. |
| `common.item` | Item {n} | `{n}` | Nhãn từng câu ({n} = số câu). |
| `common.of` | {index} of {total} | `{index}`, `{total}` | Bộ đếm tiến độ trong khuôn Từng đơn vị ({index}/{total}). |
| `common.coachFix` | Nice try! Let's fix the marked ones. | — | Lời Coach khi có câu sai, mời sửa các câu được đánh dấu. |
| `common.vi` | Tiếng Việt | — | Nút Tiếng Việt trong ô gợi ý (hiện từ lần sửa đặt ở tham số viFromTry). |
| `common.book` | Open your book and read this part again. | — | Lời nhắc mở sách ở lần sửa thứ 3. |
| `common.bookVi` | Mở sách, đọc lại phần này rồi thử lại. | — | Dòng tiếng Việt của lời nhắc mở sách. |
| `common.lookBack` | Tap a number to look back at your answers. | — | Gợi ý chạm số để xem lại câu đã làm. |
| `common.sendFail` | Could not send. Try again. | — | Báo lỗi gửi chung. |
| `common.sendFailConn` | Could not send. Check your connection and try again. | — | Báo lỗi gửi do mất kết nối. |
| `common.sendAnswersFail` | Could not send your answers. Check your connection and try again. | — | Báo lỗi gửi cả bài (khuôn Cả bài). |

### Nhóm `finish` · Card kết thúc

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `finish.title` | {code} complete ✓ | `{code}` | Tiêu đề card kết thúc ({code} = mã bài). |
| `finish.congrats` | Congratulations! | — | Lời chúc mừng ở card kết thúc. |
| `finish.saved` | Saved! | — | Dòng chính ở card kết thúc bài không chấm hoặc bài lưu sản phẩm. |
| `finish.noneLine` | Your choice is saved | — | Dòng phụ ở card kết thúc bài Chọn không khóa. |
| `finish.average` | Average score {average}/100 | `{average}` | Điểm trung bình ở card kết thúc bài Nói theo mẫu. |
| `finish.perfect` | Perfect — first try! | — | Dòng khen khi đúng hết ngay lần đầu. |
| `finish.firstOf` | {first} of {total} on the first try | `{first}`, `{total}` | Dòng kết quả số câu đúng lần đầu ({first}/{total}). |
| `finish.details` | See details | — | Nút mở See details ở card kết thúc. |
| `finish.yourChoice` | Your choice | — | Tiêu đề phần lựa chọn của học sinh ở card kết thúc. |
| `finish.simulated` | simulated | — | Chữ nhỏ cạnh điểm khi chấm bằng giả lập. |
| `finish.score` | {score}/100 | `{score}` | Điểm một đơn vị ở See details. |
| `finish.scoreLow` | {score}/100 · practise | `{score}` | Điểm đơn vị chưa đạt (Move on) ở See details. |
| `finish.example` | Example | — | Nhãn câu mẫu ở See details của câu đã Move on. |
| `finish.script` | Script | — | Nút hoặc tiêu đề Script ở card kết thúc bài nghe. |

### Nhóm `tag` · Nhãn See details

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `tag.first` | 1st try ✓ | — | Nhãn See details: đúng ở lần 1. |
| `tag.second` | 2nd try ✓ | — | Nhãn See details: đúng ở lần 2. |
| `tag.third` | 3rd try ✓ | — | Nhãn See details: đúng ở lần 3. |
| `tag.fourthPlus` | 4th try+ | — | Nhãn See details: từ lần 4 trở đi. |
| `tag.ready` | Ready ✓ | — | Nhãn See details: sản phẩm đạt ngay. |
| `tag.improved` | Improved ✓ | — | Nhãn See details: sản phẩm đạt sau khi sửa. |
| `tag.kept` | Kept, with a note | — | Nhãn See details: học sinh giữ bản của mình kèm góp ý. |
| `tag.practise` | Practise later | — | Nhãn See details: chọn Move on, luyện sau. |
| `tag.notChecked` | Not checked | — | Nhãn See details: chưa chấm được vì dịch vụ lỗi hoặc máy không có micro; không tính là sai. |

### Nhóm `listen` · Bài nghe

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `listen.title` | Listen | — | Tiêu đề card nghe. |
| `listen.simulated` | Simulated audio | — | Nhãn khi audio là giọng giả lập. |
| `listen.loadFail` | Could not load the audio. | — | Báo lỗi tải audio. |
| `listen.retry` | Try again | — | Nút thử tải lại audio. |
| `listen.help` | Press play and listen to the whole recording. Then answer. | — | Hướng dẫn lượt nghe 1 (nghe hết rồi trả lời). |
| `listen.again` | Tap play to listen again, or tap a number to hear one part. | — | Hướng dẫn nghe lại sau lượt 1. |
| `listen.pass2` | Now choose your answers. You can listen again: drag the bar or tap a number to hear one part. | — | Hướng dẫn lượt 2: chọn đáp án, nghe lại theo mốc. |
| `listen.playFail` | Could not play the audio. Tap play again. | — | Báo lỗi không phát được audio. |
| `listen.stopped` | Stopped. Press play to listen from the start. | — | Báo khi bấm dừng giữa chừng ở lượt 1. |
| `listen.listening` | Listening… listen to the whole recording. | — | Dòng trạng thái trong khi nghe lượt 1. |

### Nhóm `script` · Script

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `script.tapWord` | Tap any word to listen from there. | — | Hướng dẫn trên Script: chạm một từ để nghe từ đó. |

### Nhóm `rec` · Ghi âm

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `rec.noBrowser` | This browser cannot record sound. Try another browser. | — | Báo trình duyệt không ghi âm được. |
| `rec.blocked` | The microphone is blocked. Allow it in your browser, then tap the mic again. | — | Báo micro bị chặn quyền. |
| `rec.noMic` | No microphone found. Plug one in, then tap the mic again. | — | Báo không tìm thấy micro. |
| `rec.busy` | The microphone is busy. Close other apps that use it, then try again. | — | Báo micro đang bận. |
| `rec.fail` | Could not start recording. Try again. | — | Báo lỗi bắt đầu ghi âm. |
| `rec.stopped` | Recording stopped. Tap the mic to start again. | — | Báo lần ghi bị ngắt (chuyển app, micro bị rút hoặc bị app khác chiếm). |

### Nhóm `input` · Cách nhập Speak / Type

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `input.speak` | Speak | — | Nhãn nút chuyển sang cách Nói. |
| `input.type` | Type | — | Nhãn nút chuyển sang cách Gõ. |
| `input.youSaid` | You said | — | Tiêu đề ô You said sau khi chuyển giọng nói thành chữ. |
| `input.fixHint` | fix it if it is wrong | — | Chữ nhỏ cạnh You said: sửa nếu sai. |
| `input.simHint` | speech-to-text is simulated: type what you said | — | Chữ nhỏ cạnh You said khi chuyển giọng nói là giả lập. |
| `input.confirm` | ✓ That's right | — | Nút xác nhận chữ You said trước khi chấm. |
| `input.tapRecord` | Tap to record | — | Chữ dưới nút micro trước khi ghi. |
| `input.sec` | {sec} sec | `{sec}` | Bộ đếm giây khi đang ghi ({sec}). |
| `input.secStop` | {sec} sec · tap to stop | `{sec}` | Bộ đếm giây kèm nhắc chạm để dừng. |
| `input.converting` | Converting… | — | Trạng thái đang chuyển giọng nói thành chữ. |
| `input.noSpeech` | I could not hear you. Tap the mic and say it again. | — | Báo không nghe thấy tiếng. |
| `input.sttDown` | Speech-to-text is not working right now. Try again, or switch to Type. | — | Báo dịch vụ chuyển giọng nói đang lỗi. |
| `input.limit` | You have used all your recording time for today. Switch to Type, or come back tomorrow. | — | Báo đã dùng hết thời lượng ghi âm trong ngày. |
| `input.sendFail` | Could not send your recording. Try again, or switch to Type. | — | Báo lỗi gửi bản ghi âm. |

### Nhóm `choose` · Chọn

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `choose.nudge` | Answer all {n} items first | `{n}` | Nhắc trên nút Submit khi còn câu chưa chọn ({n} = số câu). |
| `choose.nudgeOne` | Answer the item first | — | Nhắc trên nút Submit khi bài chỉ có một câu mà chưa chọn. |
| `choose.score` | {ok}/{total} correct | `{ok}`, `{total}` | Kết quả số câu đúng sau khi gửi. |
| `choose.cue` | Look at <b>item {n}</b> in your book. | `{n}` | Lời nhắc ở card sửa: xem câu số {n} trong sách. |
| `choose.cueAudio` | Look at <b>item {n}</b> in your book · play the audio again. | `{n}` | Lời nhắc ở card sửa bài nghe: xem câu {n} và nghe lại. |
| `choose.hint1` | Read the item again and find the key word. | — | Gợi ý chung bậc 1 khi bài không có gợi ý riêng. |
| `choose.hint2` | Find the sentence in the text that gives the answer. | — | Gợi ý chung bậc 2 khi bài không có gợi ý riêng. |
| `choose.hint3` | Đọc lại câu hỏi và tìm từ khóa trong bài. | — | Gợi ý chung bậc 3 (tiếng Việt) khi bài không có gợi ý riêng. |

### Nhóm `noKey` · Chọn không khóa

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `noKey.title` | Your choice | — | Tiêu đề card Chọn không khóa. |
| `noKey.sub` | Not scored | — | Dòng phụ: bài không chấm điểm. |
| `noKey.other` | Other idea… | — | Lựa chọn viết ý khác. |
| `noKey.placeholder` | Write your idea | — | Chữ mờ trong ô viết ý khác. |
| `noKey.save` | Save my choice | — | Nút lưu lựa chọn. |
| `noKey.saveFail` | Could not save. Check your connection and try again. | — | Báo lỗi lưu lựa chọn. |

### Nhóm `order` · Sắp xếp theo nhãn

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `order.title` | Your order | — | Tiêu đề card sắp xếp. |
| `order.nudge` | Fill all places first | — | Nhắc trên nút Submit khi còn vị trí trống. |
| `order.score` | {ok}/{total} correct | `{ok}`, `{total}` | Kết quả số vị trí đúng ở card First try. |
| `order.coachFix` | Almost! Let's fix the order. | — | Lời Coach khi thứ tự còn sai. |
| `order.place` | Place {place} | `{place}` | Nhãn vị trí ({place}). |
| `order.cue` | Look at the sentences in your book around <b>place {place}</b>. | `{place}` | Lời nhắc ở card sửa: xem các câu quanh vị trí {place}. |
| `order.cueGroup` | Look at <b>{group}</b> in your book around <b>place {place}</b>. | `{group}`, `{place}` | Lời nhắc ở card sửa bài nhiều dãy ({group}, {place}). |
| `order.hint1` | Which sentence follows the one before it? | — | Gợi ý chung bậc 1 khi vị trí không có gợi ý riêng. |
| `order.hint2` | Look for a word that answers or refers back (It, There, This…). | — | Gợi ý chung bậc 2. |
| `order.hint3` | Tìm câu trả lời hoặc nối tiếp câu trước. | — | Gợi ý chung bậc 3 (tiếng Việt). |
| `order.answer` | Order {key} | `{key}` | Dòng thứ tự đúng ở card kết thúc ({key}). |

### Nhóm `seq` · Câu từng đơn vị

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `seq.helpSpeak` | Read your sentence from your book. | — | Hướng dẫn dưới câu khi cách nhập là Nói. |
| `seq.helpType` | Type your sentence from your book. | — | Hướng dẫn dưới câu khi cách nhập là Gõ. |
| `seq.placeholder` | Type the sentence | — | Chữ mờ trong ô gõ câu. |
| `seq.hint1` | Check the word order. | — | Gợi ý chung bậc 1 khi câu không có gợi ý riêng. |
| `seq.hint2` | Check the verb form. | — | Gợi ý chung bậc 2. |
| `seq.hint3` | Kiểm tra trật tự từ và dạng động từ. | — | Gợi ý chung bậc 3 (tiếng Việt). |

### Nhóm `blanks` · Điền chỗ trống

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `blanks.nudge` | Fill in every blank first | — | Nhắc trên nút Submit khi còn chỗ trống. |
| `blanks.score` | {ok}/{total} correct | `{ok}`, `{total}` | Kết quả số câu đúng ở card First try. |
| `blanks.blank` | blank {k} | `{k}` | Nhãn từng chỗ trống ({k}). |
| `blanks.answer` | answer | — | Chữ mờ trong ô điền. |
| `blanks.cue` | Look at <b>item {n}</b> in your book. | `{n}` | Lời nhắc ở card sửa: xem câu {n} trong sách. |
| `blanks.hint1` | Look at the sentence again. Which form of the verb do you need? | — | Gợi ý chung bậc 1 khi bài và câu không có gợi ý riêng. |
| `blanks.hint2` | Check the subject and the sentence type (positive, negative or question). | — | Gợi ý chung bậc 2. |
| `blanks.hint3` | Xem lại chủ ngữ và loại câu (khẳng định, phủ định, nghi vấn). | — | Gợi ý chung bậc 3 (tiếng Việt). |

### Nhóm `repeat` · Nói theo mẫu

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `repeat.listenTitle` | Listen to the model | — | Tiêu đề card nghe mẫu. |
| `repeat.listenHelp` | Tap play to hear the model for every {noun}, or tap a number to hear one {noun}. | `{noun}` | Hướng dẫn card nghe mẫu ({noun} = tên đơn vị). |
| `repeat.read` | Read {noun} {n} from your book. | `{n}`, `{noun}` | Yêu cầu đọc đơn vị {n} trong sách. |
| `repeat.focus` | Focus on {focus}. | `{focus}` | Dòng trọng tâm âm ({focus}). |
| `repeat.passed` | ✓ Passed | — | Dòng báo đạt sau khi chấm một đơn vị. |
| `repeat.passedTag` | Passed ✓ | — | Nhãn đạt ở bảng điểm. |
| `repeat.score` | Score {score}/100 | `{score}` | Điểm một lần đọc ({score}). |
| `repeat.lookBack` | Tap a number to look back at your scores. | — | Gợi ý chạm số để xem lại điểm. |
| `repeat.secStop` | {sec} sec · tap to stop | `{sec}` | Bộ đếm giây kèm nhắc chạm để dừng khi đang đọc. |
| `repeat.scoring` | Scoring… | — | Trạng thái đang chấm phát âm. |
| `repeat.tapMic` | Tap the mic, then read aloud | — | Chữ dưới nút micro trước khi đọc. |
| `repeat.moveOn` | Move on · practise later | — | Nút Move on (hiện từ lần đọc thứ 3). |
| `repeat.noSpeech` | I could not hear you. Tap the mic and read again. | — | Báo không nghe thấy tiếng khi đọc. |
| `repeat.scoreDown` | Scoring is not working right now. Wait a moment, then read again. | — | Báo dịch vụ chấm phát âm đang lỗi. |
| `repeat.limit` | You have used all your recording time for today. Move on, or come back tomorrow. | — | Báo đã dùng hết thời lượng ghi âm trong ngày. |
| `repeat.convert` | This browser cannot send your recording. Try another browser. | — | Báo trình duyệt không gửi được bản ghi. |
| `repeat.hint1` | Listen again and copy the sounds in <b>{focus}</b>. | `{focus}` | Gợi ý bậc 1 sau lần đọc chưa đạt ({focus}). |
| `repeat.hint2` | Say it slowly, word by word. Look at the {noun} in your book. | `{noun}` | Gợi ý bậc 2 ({noun}). |
| `repeat.hint3` | Nghe lại mẫu, nói chậm từng từ và chú ý các âm cần luyện. | — | Gợi ý bậc 3 tiếng Việt khi đơn vị không có dòng tiếng Việt riêng. |

### Nhóm `open` · Sản phẩm mở (chung)

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `open.aiSim` | AI is simulated | — | Nhãn khi AI chấm là giả lập. |
| `open.aiDown` | The AI checker is not working right now. Your answer was not counted. Try again in a moment. | — | Báo Giám khảo AI đang lỗi, bài chưa được tính. |
| `open.aiLimit` | You have used all your AI checks for today. Come back tomorrow, or ask your teacher. | — | Báo đã dùng hết lượt AI trong ngày. |
| `open.ai` | AI | — | Nhãn nhỏ AI cạnh góp ý. |
| `open.next` | Next | — | Nút sang câu kế. |
| `open.finish` | Finish | — | Nút kết thúc ở câu cuối. |
| `open.writeIt` | Write it in your book, then tap {btn}. | `{btn}` | Nhắc viết vào sách rồi bấm nút ({btn} = tên nút). |
| `open.hint1` | Look at the card in your book. | — | Gợi ý chung bậc 1 khi câu không có gợi ý riêng. |
| `open.hint2` | Answer in a full sentence. | — | Gợi ý chung bậc 2. |
| `open.hint3` | Trả lời bằng một câu đầy đủ. | — | Gợi ý chung bậc 3 (tiếng Việt). |

### Nhóm `soft` · Khóa mềm

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `soft.exit` | Move on · practise later | — | Nút Move on của bài Khóa mềm (hiện từ lần 3). |

### Nhóm `write` · Viết theo khung

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `write.title` | Sentence {n} | `{n}` | Tiêu đề card từng câu ({n}). |
| `write.cue` | Fix it in your book if you agree. Then send it again, or keep it. | — | Lời nhắc sau góp ý: sửa trong sách rồi gửi lại hoặc giữ. |
| `write.helpSpeak` | Read your sentence from your book. | — | Hướng dẫn khi cách nhập là Nói. |
| `write.helpType` | Type your sentence from your book. | — | Hướng dẫn khi cách nhập là Gõ. |
| `write.placeholder` | Type your sentence | — | Chữ mờ trong ô gõ câu. |
| `write.ok` | ✓ Good sentence | — | Dòng báo câu đạt. |
| `write.bad` | One thing to check. | — | Dòng báo có một điểm cần xem lại. |
| `write.exit` | Keep my sentence | — | Nút giữ câu của mình. |
| `write.l2` | Read your sentence slowly and check each word. | — | Gợi ý dự phòng bậc 2 khi khung không có lời sửa riêng. |
| `write.l3` | Đọc chậm lại câu của em và kiểm tra từng từ. | — | Gợi ý dự phòng bậc 3 (tiếng Việt). |
| `write.caption` | {n} sentences saved | `{n}` | Dòng ở card kết thúc: số câu đã lưu ({n}). |
| `write.captionFor` | {n} sentences saved for {code} | `{code}`, `{n}` | Dòng ở card kết thúc khi câu lưu cho mã khác ({n}, {code}). |

### Nhóm `talk` · Nói với AI

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `talk.title` | Question {n} | `{n}` | Tiêu đề card từng câu hỏi ({n}). |
| `talk.start` | Start speaking · {time} | `{time}` | Nút bắt đầu nói kèm thời lượng ({time}). |
| `talk.cue` | {good} Now talk again with the tip, or keep your talk. | `{good}` | Lời nhắc sau góp ý: nói lại theo mẹo hoặc giữ ({good}). |
| `talk.goodStart` | Good start. | — | Lời khen mở đầu góp ý. |
| `talk.help1` | Talk for {time}. | `{time}` | Hướng dẫn thời lượng câu 1 ({time}). |
| `talk.help2` | Answer in {min}–{max} seconds. | `{max}`, `{min}` | Hướng dẫn thời lượng câu 2 ({min}, {max} theo tham số q2Sec). |
| `talk.placeholder` | Type what you said | — | Chữ mờ trong ô gõ lại điều đã nói. |
| `talk.ok` | ✓ {good} | `{good}` | Dòng báo đạt ({good}). |
| `talk.good` | Good | — | Chữ khen mặc định khi AI không trả lời khen riêng. |
| `talk.bad` | Good start. One thing to improve. | — | Dòng báo cần cải thiện một điểm. |
| `talk.exit` | Keep my talk | — | Nút giữ bài nói. |
| `talk.sound1` | Good ideas. Now say it again, clearly. | — | Gợi ý bậc 1 khi chỉ còn phát âm chưa rõ. |
| `talk.sound2` | Speak slowly, word by word. | — | Gợi ý bậc 2 khi chỉ còn phát âm chưa rõ. |
| `talk.sound3` | Nói chậm lại và đọc rõ từng từ. | — | Gợi ý bậc 3 (tiếng Việt) khi chỉ còn phát âm chưa rõ. |
| `talk.typeIt` | Or type what you said here. | — | Hướng dẫn trên ô gõ thay thế khi micro hoặc dịch vụ giọng nói không dùng được. |
| `talk.srcTitle` | Your sentences | — | Tiêu đề card nguồn ý (câu đã lưu từ mã trước). |
| `talk.srcCard` | Your card | — | Tiêu đề card nguồn khi mã trước là biểu mẫu. |
| `talk.srcPara` | Your paragraph | — | Tiêu đề card nguồn khi mã trước là đoạn văn. |
| `talk.srcDemo` | Demo notes | — | Nhãn khi card nguồn là ghi chú mẫu. |
| `talk.srcSaved` | Saved by you | — | Nhãn khi card nguồn là câu học sinh đã lưu. |
| `talk.srcNote` | Use these ideas. You don't need the same words. | — | Lời nhắc dưới card nguồn. |
| `talk.goodAnswer` | Good answer | — | Lời khen mặc định ở card kết thúc. |
| `talk.aiFix` | Add one more idea from your notes. | — | Góp ý dự phòng khi AI không trả góp ý. |
| `talk.l2` | Look at your notes in your book and add the missing idea. | — | Gợi ý dự phòng bậc 2. |
| `talk.l3` | Xem lại ghi chú trong sách và nói thêm ý còn thiếu. | — | Gợi ý dự phòng bậc 3 (tiếng Việt). |

### Nhóm `para` · Đoạn văn

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `para.cue` | Fix it in your book if you agree. Then send it again, or keep it. | — | Lời nhắc sau góp ý: sửa trong sách rồi gửi lại hoặc giữ. |
| `para.placeholder` | Type your paragraph | — | Chữ mờ trong ô gõ đoạn văn. |
| `para.ok` | ✓ Good paragraph | — | Dòng báo đoạn văn đạt. |
| `para.bad` | One thing to check. | — | Dòng báo có một điểm cần xem lại. |
| `para.exit` | Keep my paragraph | — | Nút giữ đoạn văn. |
| `para.words` | {n} words (the book asks for {min}–{max}) | `{max}`, `{min}`, `{n}` | Bộ đếm từ ({n}, {min}, {max}); chỉ nhắc, không chấm. |
| `para.l2` | Look at your paragraph in your book and add this idea. | — | Gợi ý dự phòng bậc 2 khi tiêu chí không có lời sửa riêng. |
| `para.l3` | Xem lại đoạn văn trong sách và thêm ý này. | — | Gợi ý dự phòng bậc 3 (tiếng Việt). |
| `para.caption` | Paragraph saved | — | Dòng ở card kết thúc: đã lưu đoạn văn. |
| `para.captionFor` | Paragraph saved for {code} | `{code}` | Dòng ở card kết thúc khi đoạn văn lưu cho mã khác ({code}). |

### Nhóm `dialog` · Hỏi–đáp theo thẻ

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `dialog.title` | Your answer {n} | `{n}` | Tiêu đề card từng câu trả lời ({n}). |
| `dialog.cue` | Look at <b>{field}</b> on the card in your book. | `{field}` | Lời nhắc ở card sửa: xem trường {field} trên thẻ. |
| `dialog.help` | Answer in a full sentence. | — | Hướng dẫn dưới câu hỏi. |
| `dialog.placeholder` | Type your answer | — | Chữ mờ trong ô gõ câu trả lời. |
| `dialog.ok` | ✓ Good answer | — | Dòng báo câu trả lời đạt. |
| `dialog.badShort` | Use a full sentence. | — | Nhắc khi câu trả lời quá ngắn. |
| `dialog.example` | Example answer | — | Nhãn câu mẫu (hiện khi Move on). |

### Nhóm `ask` · Học sinh hỏi AI

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `ask.title` | Question {n} | `{n}` | Tiêu đề card từng câu hỏi ({n}). |
| `ask.prompt` | Ask the AI about <b>{field}</b>. | `{field}` | Yêu cầu hỏi AI về trường {field}. |
| `ask.cue` | Ask about <b>{field}</b>. | `{field}` | Lời nhắc ở card sửa ({field}). |
| `ask.help` | Ask your question in a full sentence. | — | Hướng dẫn dưới yêu cầu. |
| `ask.placeholder` | Type your question | — | Chữ mờ trong ô gõ câu hỏi. |
| `ask.ok` | ✓ Good question | — | Dòng báo câu hỏi đạt. |
| `ask.example` | Example question | — | Nhãn câu hỏi mẫu (hiện khi Move on). |
| `ask.next` | Next question | — | Nút sang câu hỏi kế. |
| `ask.hint1` | Start with a question word. | — | Gợi ý chung bậc 1 khi trường không có gợi ý riêng. |
| `ask.hint2` | Ask about this part of the profile. | — | Gợi ý chung bậc 2. |
| `ask.hint3` | Dùng từ để hỏi và hỏi đúng thông tin. | — | Gợi ý chung bậc 3 (tiếng Việt). |

### Nhóm `form` · Biểu mẫu thẻ

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `form.title` | Your notes | — | Tiêu đề card ghi chú. |
| `form.lines` | {n} lines | `{n}` | Dòng phụ đếm số dòng ({n}). |
| `form.typeIt` | Type it | — | Nút gõ một dòng. |
| `form.nudge` | Fill in every line first | — | Nhắc trên nút Submit khi còn dòng trống. |
| `form.sendFail` | Could not send your card. Check your connection and try again. | — | Báo lỗi gửi thẻ. |
| `form.toCheck` | {n} to check | `{n}` | Số dòng cần xem lại ({n}). |
| `form.looksGood` | Looks good | — | Dòng báo thẻ đạt. |
| `form.aiSim` | AI is simulated | — | Nhãn khi AI chấm là giả lập. |
| `form.coachNote` | Good work! The AI has a note on the marked line. | — | Lời Coach khi AI có góp ý ở dòng được đánh dấu. |
| `form.cue` | Look at this line in your book. Fix it if you agree, or keep it. | — | Lời nhắc ở card sửa dòng: sửa hoặc giữ. |
| `form.micDown` | The mic is not working right now. Type this line. | — | Báo dưới biểu mẫu khi không chuyển được giọng nói thành chữ. |
| `form.micLimit` | You have used all your recording time for today. Type this line. | — | Báo dưới biểu mẫu khi hết thời lượng ghi âm trong ngày. |
| `form.unchecked` | Save without a check | — | Nút nộp thẻ mà không chờ AI, chỉ hiện khi AI lỗi hoặc hết lượt. |
| `form.bad` | One thing to check. | — | Dòng báo ở card sửa khi dòng vẫn còn điểm cần xem lại. |
| `form.good` | ✓ Good | — | Nhãn dòng đạt. |
| `form.retype` | Type the line again | — | Nút gõ lại dòng. |
| `form.keep` | Keep it | — | Nút giữ dòng của mình. |
| `form.hint1` | Check this line. | — | Gợi ý dự phòng bậc 1 khi dòng không có lời sửa riêng. |
| `form.hint2` | Read the line again. | — | Gợi ý dự phòng bậc 2. |
| `form.hint3` | Đọc lại dòng này. | — | Gợi ý dự phòng bậc 3 (tiếng Việt). |
| `form.count1` | This line needs {count} items. | `{count}` | Nhắc khi dòng chưa đủ số mục ({count}). |
| `form.fact1` | Check the text: this is not a fact about <b>{school}</b>. | `{school}` | Bậc 1 khi dòng sự kiện không đúng trường đã chọn ({school}, 60154). |
| `form.fact2` | Find one fact about {school} in Task 1: classes, rooms, clubs, lessons or the school day. | `{school}` | Bậc 2 cho dòng sự kiện ({school}). |
| `form.fact3` | Tìm một chi tiết có trong bài đọc về {school}. | `{school}` | Bậc 3 tiếng Việt cho dòng sự kiện ({school}). |
| `form.act1` | Check the text: can students do this at <b>{school}</b>? | `{school}` | Bậc 1 khi dòng hoạt động không có ở trường đã chọn ({school}). |
| `form.act2` | Choose an activity from the profile of {school}, or keep your idea if you are sure. | `{school}` | Bậc 2 cho dòng hoạt động ({school}). |
| `form.act3` | Chọn hoạt động có ở {school}, hoặc giữ ý của em nếu chắc chắn. | `{school}` | Bậc 3 tiếng Việt cho dòng hoạt động ({school}). |
| `form.caption` | Your card is saved | — | Dòng ở card kết thúc: đã lưu thẻ. |
| `form.captionFor` | Saved for {code} | `{code}` | Dòng ở card kết thúc khi thẻ lưu cho mã khác ({code}). |

## Câu Coach chung (lớp 1, Cấu hình)

| Khóa | Chữ mặc định | Biến | Hiện ở đâu |
|---|---|---|---|
| `chat.ready` | Ready · enter a code | — | Dòng dưới tên Coach ở đầu màn chat khi không có bài đang làm (đang làm thì hiện mã và tên bài). |
| `chat.hello` | Hi {name}! I'm your Coach. | `{name}` | Lời chào khi mở App ({name} = tên học sinh). |
| `chat.helloNoName` | Hi! I'm your Coach. | — | Lời chào khi hồ sơ chưa có tên. |
| `chat.intro` | Do the task in your book. Then enter its 5-digit code. | — | Lời hướng dẫn, cùng bong bóng với lời chào. |
| `chat.introVi` | Làm bài trong sách, rồi nhập mã 5 số của bài. | — | Dòng tiếng Việt của lời hướng dẫn. |
| `chat.enterCode` | Enter code | — | Nút và chip mở keypad. |
| `chat.offline` | I can't reach the server right now. Try again in a moment. | — | Báo không kết nối được máy chủ. |
| `chat.offlineVi` | Chưa kết nối được máy chủ. Em thử lại sau ít phút nhé. | — | Dòng tiếng Việt của báo mất kết nối. |
| `chat.notFound` | I can't find <b>{code}</b>. | `{code}` | Báo không có mã vừa nhập ({code}). |
| `chat.notFoundVi` | Kiểm tra lại mã 5 số cạnh bài tập trong sách. | — | Dòng tiếng Việt khi không có mã bài. |
| `chat.reportNotFoundVi` | Kiểm tra lại mã báo cáo: mã Lesson tận cùng bằng 0, mã Unit tận cùng bằng 00. | — | Dòng tiếng Việt khi không có mã báo cáo. |
| `chat.later` | This task opens in a later version of the App. | — | Báo dạng bài chưa mở được ở bản App này. |
| `chat.laterVi` | Dạng bài này sẽ có ở bản sau của App. | — | Dòng tiếng Việt của báo dạng bài chưa mở được. |
| `chat.sourceMissing` | You haven't done <b>{code}</b> yet, so I'm showing demo notes. Do {code} first to use your own ideas. | `{code}` | Nhắc khi mở bài nói với AI mà chưa làm mã nguồn ({code}). |
| `chat.sourceMissingVi` | Em chưa làm {code} nên Coach hiện ghi chú mẫu. Làm {code} trước để dùng ý của em. | `{code}` | Dòng tiếng Việt của lời nhắc chưa làm mã nguồn. |
| `chat.restart` | Start <b>{code}</b> again? Your progress on this task will be lost. | `{code}` | Hỏi trước khi làm lại chính mã đang làm dở ({code}). |
| `chat.switch` | Leave <b>{cur}</b> and open <b>{code}</b>? Your progress on {cur} will be lost. | `{code}`, `{cur}` | Hỏi trước khi bỏ mã đang làm ({cur}) để mở mã khác ({code}). |
| `chat.keepGoing` | Keep going | — | Chip ở lại bài đang làm, hoặc làm tiếp bài dở khi mở lại App. |
| `chat.startAgain` | Start again | — | Chip làm lại từ đầu. |
| `chat.switchBtn` | Switch | — | Chip chuyển sang mã khác. |
| `chat.resume` | You didn't finish <b>{code}</b> last time. Keep going or start again? | `{code}` | Hỏi khi mở lại App mà còn bài làm dở ({code}). |
| `chat.resumeVi` | Lần trước em làm dở {code}. Em làm tiếp hay làm lại từ đầu? | `{code}` | Dòng tiếng Việt của câu hỏi làm tiếp bài dở. |
| `chat.lessonDone` | Lesson {lesson} complete! | `{lesson}` | Lời mừng xong Lesson ({lesson}). |
| `chat.wellDone` | Well done. | — | Câu khen ngay sau lời mừng xong Lesson. |
| `chat.lessonDoneVi` | Em đã hoàn thành Lesson {lesson}. Xem báo cáo bằng mã {rc}. | `{lesson}`, `{rc}` | Dòng tiếng Việt của lời mừng ({lesson}, {rc} = mã báo cáo). |
| `chat.seeReport` | See report {rc} | `{rc}` | Chip mở báo cáo sau khi xong Lesson ({rc}). |
| `chat.reportLesson` | Lesson {lesson} report | `{lesson}` | Tiêu đề card báo cáo Lesson ({lesson}). |
| `chat.reportUnit` | Unit {unit} report | `{unit}` | Tiêu đề card báo cáo Unit ({unit}). |
| `chat.reportProgress` | {done} of {total} tasks done | `{done}`, `{total}` | Số mã đã xong ở báo cáo ({done}/{total}). |
| `chat.reportComplete` | All done. Great work! | — | Lời khen ở báo cáo khi đã làm hết. |
| `chat.reportCompleteVi` | Em đã làm hết các bài. Giỏi lắm! | — | Dòng tiếng Việt của lời khen làm hết. |
| `chat.reportGoing` | You're on your way. Keep going! | — | Lời động viên ở báo cáo khi đang làm. |
| `chat.reportGoingVi` | Em đang tiến bộ. Làm tiếp nhé! | — | Dòng tiếng Việt của lời động viên. |
| `chat.reportNone` | Nothing here yet. Do a task in your book and enter its code. | — | Lời nhắc ở báo cáo khi chưa làm mã nào. |
| `chat.reportNoneVi` | Chưa có bài nào. Em làm bài trong sách rồi nhập mã nhé. | — | Dòng tiếng Việt khi chưa làm mã nào. |
| `chat.reportGood` | You do well at | — | Tiêu đề phần làm tốt ở báo cáo. |
| `chat.reportReview` | Good to do again | — | Tiêu đề phần mã nên làm lại. |
| `chat.reportResults` | See results | — | Nút mở kết quả từng mã ở báo cáo. |
| `chat.reportNotDone` | Not done yet | — | Chữ cạnh mã chưa làm ở báo cáo. |
| `chat.reportAgain` | Do {code} again | `{code}` | Chip làm lại một mã dưới báo cáo ({code}). |
| `chat.reportBadges` | Badges | — | Tiêu đề phần huy hiệu. |
| `chat.badgeLesson` | Lesson {lesson} | `{lesson}` | Huy hiệu xong một Lesson ({lesson}). |
| `chat.badgeFirst` | First task | — | Huy hiệu mã đầu tiên. |
| `chat.badgeTasks` | {n} tasks | `{n}` | Huy hiệu mốc số mã đã xong ({n}). |
| `chat.streak` | Days in a row: {n} | `{n}` | Chuỗi ngày học liên tiếp ({n}). |
| `chat.next` | Ready for the next one? <b>{code}</b> | `{code}` | Lời mời mã kế tiếp sau khi xong bài ({code}). |
| `chat.unitDone` | You finished Unit {unit}! | `{unit}` | Câu khi đã hết mã của Unit ({unit}). |
| `chat.invited` | Your teacher invited you to a class. | — | Báo có lời mời vào lớp. |
| `chat.invitedVi` | Giáo viên đã mời em vào lớp {class}. | `{class}` | Dòng tiếng Việt của báo lời mời ({class} = tên lớp). |
| `chat.seeInvite` | Xem lời mời | — | Chip mở màn Lớp học khi có lời mời. |
| `chat.classNudge` | Got a class code from your teacher? Open ☰ → Lớp học. | — | Lời nhắc nhập mã lớp khi chưa ở lớp nào. |
| `chat.classNudgeVi` | Có mã lớp thì mở ☰ → Lớp học. Chưa có, em cứ học bình thường. | — | Dòng tiếng Việt của lời nhắc nhập mã lớp. |
| `chat.which` | {n} tasks end in <b>{digits}</b>. Which one? | `{digits}`, `{n}` | Hỏi khi 3 số cuối khớp nhiều mã ({n}, {digits}). |
| `chat.whichChip` | {code} · Unit {unit} | `{code}`, `{unit}` | Chip chọn một trong các mã khớp ({code}, {unit}). |
| `chat.noEnd` | No task ends in <b>{digits}</b>. | `{digits}` | Báo không có mã nào có 3 số cuối này ({digits}). |
| `chat.noEndVi` | Không có bài nào có 3 số cuối này. Kiểm tra lại mã trong sách. | — | Dòng tiếng Việt khi 3 số cuối không khớp. |
| `chat.digits` | Task codes have 5 digits. You can also type just the last 3. | — | Nhắc khi gõ số không đủ dạng mã. |
| `chat.digitsVi` | Mã bài có 5 số. Em cũng có thể gõ 3 số cuối. | — | Dòng tiếng Việt nhắc dạng mã. |
| `chat.fixed` | Right now I can open tasks by their code. Type the 5-digit code next to the task in your book. | — | Câu trả lời khi học sinh gõ chữ, không phải mã. |
| `chat.fixedVi` | Hiện Coach mở bài theo mã. Em gõ mã 5 số cạnh bài tập trong sách. | — | Dòng tiếng Việt của câu trả lời khi gõ chữ. |
| `chat.limit` | You have asked a lot of questions today. Let's keep going with your book, and ask me again tomorrow. | — | Báo hết lượt hỏi Coach trong ngày (chưa dùng ở bản này). |
| `chat.limitVi` | Hôm nay em đã hỏi nhiều rồi. Mình tiếp tục làm bài trong sách nhé, mai em hỏi tiếp. | — | Dòng tiếng Việt báo hết lượt hỏi (chưa dùng ở bản này). |
| `chat.doneLine` | ✓ {code} complete | `{code}` | Dòng thu gọn của bài đã xong ({code}). |
| `chat.notFinished` | {code} · not finished | `{code}` | Dòng thu gọn của bài làm dở ({code}). |
| `chat.again` | Do this task again | — | Câu mời làm lại mã này (chưa dùng ở bản này). |
| `chat.placeholder` | Ask your Coach… | — | Chữ mờ trong ô nhập cuối màn chat. |
