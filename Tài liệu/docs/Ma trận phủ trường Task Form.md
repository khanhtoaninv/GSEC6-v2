# Ma trận phủ trường Task Form

Tệp sinh tự động bằng `pnpm coverage:doc` từ kết quả e2e B7 (Kế hoạch 9.10). Không sửa tay.

- **Hiện ở mã thật**: số mã (trong 47 mã) có dữ liệu ở trường này và trình soạn hiện đúng giá trị (B7.3).
- **Sửa được**: sửa ô trong trình soạn thì trường đổi theo, thử trên tệp mẫu đầy đủ của form (B7.4).
- Ngoại lệ đã duyệt (9.10.3) ghi lý do thay cho ✓.

**Tổng: 315/357 trường đạt** (sửa được hoặc là ngoại lệ đã duyệt).

## Chọn · ma trận (`choose.matrix`, 16 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Nhãn cột | `body.labels` | Chip | 16/16 | ✓ |
| Nhãn phụ cột | `body.labelSub` | Chip | 1/16 | ✓ |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | 1/16 | ✓ |
| Số câu | `body.items[].n` | Số | — | — (tự đánh số theo thứ tự dòng) |
| Gợi ý 3 bậc từng câu | `body.items[].h` | Gợi ý 3 bậc | 3/16 | ✓ |
| Đáp án | `body.items[].key` | Chọn một | 16/16 | ✓ |
| Audio bài nghe (script chia đoạn, tệp) | `body.audio` | Audio chia đoạn | 6/16 | ✓ |
| Câu đầy đủ (bước xem lại) | `body.fullLines` | Bảng dòng | 16/16 | ✓ |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | 16/16 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 16/16 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 16/16 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 16/16 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 16/16 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 16/16 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | 13/16 | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Chọn · ngân hàng (`choose.bank`, 6 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Ngân hàng lựa chọn | `body.bank` | Chip | 6/6 | ✓ |
| Số lần dùng mỗi lựa chọn | `body.reuse` | Số | 6/6 | ✓ |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | 5/6 | ✓ |
| Số câu | `body.items[].n` | Số | — | — (tự đánh số theo thứ tự dòng) |
| Gợi ý 3 bậc từng câu | `body.items[].h` | Gợi ý 3 bậc | 1/6 | ✓ |
| Đáp án | `body.items[].key` | Chọn một | 6/6 | ✓ |
| Audio bài nghe (script chia đoạn, tệp) | `body.audio` | Audio chia đoạn | 1/6 | ✓ |
| Câu đầy đủ (bước xem lại) | `body.fullLines` | Bảng dòng | 6/6 | ✓ |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | 6/6 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 6/6 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 6/6 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 6/6 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 6/6 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 6/6 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | 4/6 | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Chọn không khóa (`choose.noKey`, 1 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Danh sách lựa chọn | `body.options` | Chip | 1/1 | ✓ |
| Cho viết ý khác | `body.allowOther` | Cờ | — | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 1/1 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 1/1 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 1/1 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 1/1 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 1/1 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Sắp xếp · theo nhãn (`order.label`, 2 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Tên dãy | `body.groups[].name` | Chữ | 1/2 | ✓ |
| Nhãn | `body.groups[].labels` | Chip | 2/2 | ✓ |
| Câu đầu cố định | `body.groups[].fixedFirst` | Cờ | — | ✓ |
| Nhãn câu cố định (tự điền khi gửi App) | `body.groups[].fixedLabel` | Chữ | — | — (tự điền khi gửi App) |
| Gợi ý theo vị trí | `body.groups[].h` | Gợi ý 3 bậc | 2/2 | ✓ |
| Thứ tự đúng | `body.groups[].key` | Chip | 2/2 | ✓ |
| Nội dung câu theo nhãn | `body.groups[].sentences` | Bảng ánh xạ | 2/2 | ✓ |
| Dữ liệu giả lập | `body.groups[].sim` | Dữ liệu giả lập | 2/2 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 2/2 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 2/2 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 2/2 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 2/2 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 2/2 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | 1/2 | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Sắp xếp · mảnh từ (`order.pieces`, 1 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Tên đơn vị | `body.unit` | Chữ | 1/1 | ✓ |
| Cách nhập được phép (trống = theo Task Form) | `body.modes` | Cách nhập | — | ✓ |
| Cách nhập mặc định (trống = theo Task Form) | `body.defaultMode` | Cách nhập | — | ✓ |
| Số câu | `body.items[].n` | Số | — | — (tự đánh số theo thứ tự dòng) |
| Gợi ý 3 bậc từng câu | `body.items[].h` | Gợi ý 3 bậc | 1/1 | ✓ |
| Câu đúng | `body.items[].key` | Chữ | 1/1 | ✓ |
| Các mảnh | `body.items[].pieces` | Chip | 1/1 | ✓ |
| Cách sắp xếp khác vẫn đúng | `body.items[].accept` | Chip | — | ✓ |
| Giải thích lỗi | `body.items[].why` | Chữ có <b> | 1/1 | ✓ |
| Dữ liệu giả lập | `body.items[].sim` | Dữ liệu giả lập | 1/1 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 1/1 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 1/1 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 1/1 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 1/1 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 1/1 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Trả lời ngắn · điền chỗ trống (`short.blanks`, 1 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | 1/1 | ✓ |
| Số câu | `body.items[].n` | Số | — | — (tự đánh số theo thứ tự dòng) |
| Số chỗ trống | `body.items[].blanks` | Số | 1/1 | ✓ |
| Gợi ý 3 bậc từng câu | `body.items[].h` | Gợi ý 3 bậc | — | ✓ |
| Đáp án chấp nhận | `body.items[].accept` | Bảng dòng | 1/1 | ✓ |
| Câu đầy đủ | `body.fullLines` | Bảng dòng | 1/1 | ✓ |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | 1/1 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 1/1 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 1/1 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 1/1 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 1/1 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 1/1 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Trả lời ngắn · viết câu (`short.sentence`, 3 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Tên đơn vị | `body.unit` | Chữ | 3/3 | ✓ |
| Cách nhập được phép (trống = theo Task Form) | `body.modes` | Cách nhập | — | ✓ |
| Cách nhập mặc định (trống = theo Task Form) | `body.defaultMode` | Cách nhập | — | ✓ |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | 2/3 | ✓ |
| Số câu | `body.items[].n` | Số | — | — (tự đánh số theo thứ tự dòng) |
| Gợi ý 3 bậc từng câu | `body.items[].h` | Gợi ý 3 bậc | 3/3 | ✓ |
| Đáp án chấp nhận | `body.items[].accept` | Chip | 3/3 | ✓ |
| Giải thích lỗi | `body.items[].why` | Chữ có <b> | 1/3 | ✓ |
| Dữ liệu giả lập | `body.items[].sim` | Dữ liệu giả lập | 3/3 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 3/3 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 3/3 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 3/3 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 3/3 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 3/3 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | 1/3 | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Nói theo mẫu (`repeat`, 3 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Tên đơn vị (Word / Sentence / Line) | `body.unitName` | Chữ | 3/3 | ✓ |
| Trọng tâm âm | `body.focusLabel` | Chữ | 3/3 | ✓ |
| Số đơn vị | `body.units[].n` | Số | — | — (tự đánh số theo thứ tự dòng) |
| Dòng tiếng Việt (gợi ý bậc 3) | `body.units[].vi` | Chữ | — | ✓ |
| Văn bản đọc | `body.units[].text` | Chữ | 3/3 | ✓ |
| Từ trọng tâm | `body.units[].focus` | Chip | 3/3 | ✓ |
| Dữ liệu giả lập | `body.units[].sim` | Dữ liệu giả lập | 3/3 | ✓ |
| Giọng mẫu từng đơn vị | `body.audio` | Audio chia đoạn | — | ✓ |
| Nhóm âm (âm → từ) | `body.sounds` | Bảng ánh xạ | 3/3 | ✓ |
| Mẹo theo từ yếu | `body.tips` | Bảng ánh xạ | 3/3 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 3/3 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 3/3 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 3/3 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 3/3 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 3/3 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Viết theo khung (`open.write`, 3 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Cách nhập được phép (trống = theo Task Form) | `body.modes` | Cách nhập | — | ✓ |
| Cách nhập mặc định (trống = theo Task Form) | `body.defaultMode` | Cách nhập | — | ✓ |
| Khung mở đầu | `body.frames[].stem` | Chữ | 3/3 | ✓ |
| Lời sửa EN / VI | `body.frames[].correction` | Lời sửa có trạng thái | 3/3 | ✓ |
| Quy tắc kiểm tra (từ khóa, lời nhắc) | `body.frames[].rules` | Nhóm cụm từ | — | ✓ |
| Dữ liệu giả lập | `body.frames[].sim` | Dữ liệu giả lập | 3/3 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 3/3 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 3/3 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 3/3 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 3/3 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | 3/3 | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 3/3 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Nói với AI (`open.talk`, 6 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Thời lượng câu 1 | `body.time` | Chữ | 6/6 | ✓ |
| Câu hỏi chính | `body.prompt` | Chữ | 6/6 | ✓ |
| Câu nối tiếp | `body.followUp` | Chữ | 6/6 | ✓ |
| Rubric (tiêu chí, điểm tối đa) | `body.rubric` | Bảng dòng | 6/6 | ✓ |
| Kiểu card nguồn | `body.sourceStyle` | Chọn một | 6/6 | ✓ |
| Tiêu đề card nguồn | `body.sourceTitle` | Chữ | 3/6 | ✓ |
| Hướng dẫn riêng cho AI | `body.aiInstructions` | Chữ | — | ✓ |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | 6/6 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 6/6 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 6/6 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 6/6 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 6/6 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | 6/6 | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 6/6 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Biểu mẫu thẻ (`open.form`, 2 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Tiêu đề thẻ | `body.cardTitle` | Chữ | 2/2 | ✓ |
| Lời hướng dẫn | `body.help` | Chữ | 2/2 | ✓ |
| Ghi chú kiểm tra | `body.checkNote` | Chữ | 2/2 | ✓ |
| Nhãn dòng | `body.fields[].label` | Chữ | 2/2 | ✓ |
| Loại dòng | `body.fields[].kind` | Chọn một | 2/2 | ✓ |
| Lựa chọn | `body.fields[].choices` | Chip | 1/2 | ✓ |
| Số mục yêu cầu | `body.fields[].count` | Số | 1/2 | ✓ |
| Vai trò dòng (kiểm 60154) | `body.fields[].role` | Chọn một | 1/2 | ✓ |
| Lời sửa EN / VI | `body.fields[].correction` | Lời sửa có trạng thái | 2/2 | ✓ |
| Dữ liệu giả lập | `body.fields[].sim` | Dữ liệu giả lập | 2/2 | ✓ |
| Kho chi tiết theo trường | `body.schools` | Nhóm cụm từ | 1/2 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 2/2 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 2/2 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 2/2 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 2/2 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | 2/2 | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 2/2 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Đoạn văn có checklist (`open.para`, 1 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Tiêu đề thẻ | `body.cardTitle` | Chữ | 1/1 | ✓ |
| Lời hướng dẫn | `body.help` | Chữ | 1/1 | ✓ |
| Số từ tối thiểu – tối đa | `body.words` | Cặp số | 1/1 | ✓ |
| Cách nhập được phép (trống = theo Task Form) | `body.modes` | Cách nhập | — | ✓ |
| Cách nhập mặc định (trống = theo Task Form) | `body.defaultMode` | Cách nhập | — | ✓ |
| Tên ngắn tiêu chí | `body.criteria[].short` | Chữ | 1/1 | ✓ |
| Nhãn tiêu chí | `body.criteria[].label` | Chữ | 1/1 | ✓ |
| Từ khóa | `body.criteria[].keywords` | Nhóm cụm từ | 1/1 | ✓ |
| Ví dụ | `body.criteria[].example` | Chữ | 1/1 | ✓ |
| Lời nhắc khi thiếu | `body.criteria[].message` | Chữ có <b> | 1/1 | ✓ |
| Lời sửa EN / VI | `body.criteria[].correction` | Lời sửa có trạng thái | 1/1 | ✓ |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | 1/1 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 1/1 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 1/1 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 1/1 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 1/1 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | 1/1 | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 1/1 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | — | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Hỏi–đáp theo thẻ (`open.dialog`, 1 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Mô tả cách làm | `body.how` | Chữ | 1/1 | ✓ |
| Cách nhập được phép (trống = theo Task Form) | `body.modes` | Cách nhập | — | ✓ |
| Cách nhập mặc định (trống = theo Task Form) | `body.defaultMode` | Cách nhập | — | ✓ |
| Câu hỏi | `body.questions[].q` | Chữ | 1/1 | ✓ |
| Trường trên thẻ | `body.questions[].field` | Chữ | 1/1 | ✓ |
| Gợi ý 3 bậc từng câu | `body.questions[].h` | Gợi ý 3 bậc | 1/1 | ✓ |
| Từ khóa chấp nhận | `body.questions[].keywords` | Nhóm cụm từ | 1/1 | ✓ |
| Câu mẫu | `body.questions[].model` | Chữ | 1/1 | ✓ |
| Dữ liệu giả lập | `body.questions[].sim` | Dữ liệu giả lập | 1/1 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 1/1 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 1/1 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 1/1 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 1/1 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 1/1 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | 1/1 | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |

## Học sinh hỏi AI (`open.ask`, 1 mã)

| Trường | Đường dẫn | Kiểu ô | Hiện ở mã thật | Sửa được |
|---|---|---|---|---|
| Cách nhập được phép (trống = theo Task Form) | `body.modes` | Cách nhập | — | ✓ |
| Cách nhập mặc định (trống = theo Task Form) | `body.defaultMode` | Cách nhập | — | ✓ |
| Trường | `body.fields[].field` | Chữ | 1/1 | ✓ |
| Gợi ý 3 bậc từng câu | `body.fields[].h` | Gợi ý 3 bậc | 1/1 | ✓ |
| Từ khóa nhận diện câu hỏi | `body.fields[].questionKeywords` | Nhóm cụm từ | 1/1 | ✓ |
| Câu hỏi mẫu | `body.fields[].model` | Chữ | 1/1 | ✓ |
| Câu trả lời của AI | `body.fields[].answer` | Chữ | 1/1 | ✓ |
| Đáp án chấp nhận | `body.fields[].accept` | Chip | 1/1 | ✓ |
| Dữ liệu giả lập | `body.fields[].sim` | Dữ liệu giả lập | 1/1 | ✓ |
| Task ID (mã 5 số) | `code` | Chữ | — | — (đổi bằng nút Đổi Task ID) |
| Tên bài | `title` | Chữ | 1/1 | ✓ |
| Lesson (tách từ Task ID) | `lesson` | Số | — | — (tự tách từ Task ID) |
| Số Task (tách từ Task ID) | `taskNo` | Số | — | — (tự tách từ Task ID) |
| Lời dẫn Coach · tiêu đề | `intro.heading` | Chữ | 1/1 | ✓ |
| Lời dẫn Coach · nội dung | `intro.body` | Chữ có <b> | 1/1 | ✓ |
| Dòng tiếng Việt khi mở bài | `introVi` | Chữ | 1/1 | ✓ |
| Lưu sản phẩm cho mã | `link.saveFor` | Chọn một | — | ✓ |
| Lấy sản phẩm từ mã | `link.from` | Chọn một | — | ✓ |
| Nhãn kỹ năng (báo cáo) | `tag` | Chữ | 1/1 | ✓ |
| Truy nguồn · trang sách | `sourceRef.page` | Số | — | ✗ thiếu ô |
| Truy nguồn · số bài trên sách | `sourceRef.task` | Chữ | — | ✗ thiếu ô |
| Truy nguồn · số câu | `sourceRef.itemCount` | Số | — | ✗ thiếu ô |
| Dữ liệu giả định | `provisional.flag` | Cờ | — | ✓ |
| Ghi chú giả định | `provisional.notes` | Chip | 1/1 | ✓ |
| Mã không bắt buộc | `optional` | Cờ | — | ✓ (lưu ngay qua API) |
| Ghi đè Task Form (chữ và tham số) | `overrides` | Ghi đè Task Form | — | ✓ |
