# Ma trận phủ trường Task Form

Tệp sinh tự động bằng `pnpm coverage:doc` từ lược đồ (`packages/content/src/forms/`) và khai báo ô (`forms/<dạng>/editor.ts`). Không sửa tay.

- **Ô trong trình soạn**: kiểu ô sửa trường này; trường không có ô phải ghi lý do đã chốt trong Spec.
- **Có dữ liệu**: số mã trong các tệp nội dung ban đầu đang dùng trường này.

**Tổng: 382 trường, 312 có ô, 70 ngoại lệ đã chốt, 0 thiếu ô.**

## Chọn · ma trận (`choose.matrix`, 16 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 16/16 |
| Tên bài | `title` | Chữ | 16/16 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 16/16 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 16/16 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 16/16 |
| Nhãn kỹ năng | `tag` | Chữ | 16/16 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 16/16 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 16/16 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 16/16 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 16/16 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 16/16 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 16/16 |
| Nhãn cột | `body.labels` | Chip | 16/16 |
| Nhãn phụ cột | `body.labelSub` | Chip | 1/16 |
| Hình thức | `body.display` | Chọn một | 2/16 |
| Đáp án | `body.items[].key` | Chọn từ danh sách của bài | 16/16 |
| Gợi ý 3 bậc | `body.items[].h` | Gợi ý 3 bậc | 16/16 |
| Audio và script | `body.audio.file` | Audio chia đoạn | — |
| Audio và script | `body.audio.segments[].label` | Audio chia đoạn | 6/16 |
| Audio và script | `body.audio.segments[].start` | Audio chia đoạn | 6/16 |
| Audio và script | `body.audio.segments[].end` | Audio chia đoạn | 6/16 |
| Audio và script | `body.audio.segments[].script` | Audio chia đoạn | 6/16 |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |
| Câu đầy đủ | `body.fullLines` | Chữ | 16/16 |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | 1/16 |

## Chọn · ngân hàng (`choose.bank`, 6 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 6/6 |
| Tên bài | `title` | Chữ | 6/6 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 6/6 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 6/6 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 6/6 |
| Nhãn kỹ năng | `tag` | Chữ | 6/6 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 6/6 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 6/6 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 6/6 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 6/6 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 6/6 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 6/6 |
| Ngân hàng lựa chọn | `body.bank` | Chip | 6/6 |
| Số lần mỗi lựa chọn được dùng | `body.reuse` | Số | 6/6 |
| Hình thức | `body.display` | Chọn một | — |
| Đáp án | `body.items[].key` | Chọn từ danh sách của bài | 6/6 |
| Gợi ý 3 bậc | `body.items[].h` | Gợi ý 3 bậc | 6/6 |
| Audio và script | `body.audio.file` | Audio chia đoạn | — |
| Audio và script | `body.audio.segments[].label` | Audio chia đoạn | 1/6 |
| Audio và script | `body.audio.segments[].start` | Audio chia đoạn | 1/6 |
| Audio và script | `body.audio.segments[].end` | Audio chia đoạn | 1/6 |
| Audio và script | `body.audio.segments[].script` | Audio chia đoạn | 1/6 |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |
| Câu đầy đủ | `body.fullLines` | Chữ | 6/6 |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | — |

## Chọn không khóa (`choose.noKey`, 1 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 1/1 |
| Tên bài | `title` | Chữ | 1/1 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 1/1 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 1/1 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 1/1 |
| Nhãn kỹ năng | `tag` | Chữ | 1/1 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 1/1 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 1/1 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 1/1 |
| Lựa chọn | `body.options` | Chip | 1/1 |
| Cho viết ý khác | `body.allowOther` | Bật tắt | 1/1 |

## Sắp xếp · theo nhãn (`order.label`, 2 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 2/2 |
| Tên bài | `title` | Chữ | 2/2 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 2/2 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 2/2 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 2/2 |
| Nhãn kỹ năng | `tag` | Chữ | 2/2 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 2/2 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 2/2 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 2/2 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 2/2 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 2/2 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 2/2 |
| Tên dãy | `body.groups[].name` | Chữ | 1/2 |
| Các câu theo thứ tự đúng | `body.groups[].labels` | Bảng câu theo thứ tự | 2/2 |
| Các câu theo thứ tự đúng | `body.groups[].fixedFirst` | Bảng câu theo thứ tự | 1/2 |
| Các câu theo thứ tự đúng | `body.groups[].key` | Bảng câu theo thứ tự | 2/2 |
| Các câu theo thứ tự đúng | `body.groups[].sentences` | Bảng câu theo thứ tự | 2/2 |
| Gợi ý chung | `body.groups[].h` | Gợi ý 3 bậc | — |
| Các câu theo thứ tự đúng | `body.groups[].placeHints` | Bảng câu theo thứ tự | 2/2 |
| Dữ liệu giả lập | `body.groups[].sim` | Dữ liệu giả lập | — |

## Sắp xếp · mảnh từ (`order.pieces`, 1 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 1/1 |
| Tên bài | `title` | Chữ | 1/1 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 1/1 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 1/1 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 1/1 |
| Nhãn kỹ năng | `tag` | Chữ | 1/1 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 1/1 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 1/1 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 1/1 |
| Tên đơn vị (tiếng Anh) | `body.unit` | Chữ | 1/1 |
| Cách nhập | `body.modes` | Cách nhập | — |
| Cách nhập mở sẵn | `body.defaultMode` | Chọn một | — |
| Câu đúng | `body.items[].key` | Chữ | 1/1 |
| Các mảnh | `body.items[].pieces` | Chip | 1/1 |
| Cách viết khác vẫn đúng | `body.items[].accept` | Chip | 1/1 |
| Giải thích lỗi | `body.items[].why` | Chữ | 1/1 |
| Gợi ý 3 bậc | `body.items[].h` | Gợi ý 3 bậc | 1/1 |
| Dữ liệu giả lập | `body.items[].sim` | Dữ liệu giả lập | — |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |

## Trả lời ngắn · điền chỗ trống (`short.blanks`, 1 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 1/1 |
| Tên bài | `title` | Chữ | 1/1 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 1/1 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 1/1 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 1/1 |
| Nhãn kỹ năng | `tag` | Chữ | 1/1 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 1/1 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 1/1 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 1/1 |
| Đáp án chấp nhận theo chỗ trống | `body.items[].blanks` | Chip theo chỗ trống | 1/1 |
| Đáp án chấp nhận theo chỗ trống | `body.items[].accept` | Chip theo chỗ trống | 1/1 |
| Gợi ý 3 bậc | `body.items[].h` | Gợi ý 3 bậc | 1/1 |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |
| Câu đầy đủ | `body.fullLines` | Chữ | 1/1 |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | — |

## Trả lời ngắn · viết câu (`short.sentence`, 3 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 3/3 |
| Tên bài | `title` | Chữ | 3/3 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 3/3 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 3/3 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 3/3 |
| Nhãn kỹ năng | `tag` | Chữ | 3/3 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 3/3 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 3/3 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 3/3 |
| Tên đơn vị (tiếng Anh) | `body.unit` | Chữ | 3/3 |
| Cách nhập | `body.modes` | Cách nhập | — |
| Cách nhập mở sẵn | `body.defaultMode` | Chọn một | — |
| Đáp án chấp nhận | `body.items[].accept` | Chip | 3/3 |
| Giải thích lỗi | `body.items[].why` | Chữ | 3/3 |
| Gợi ý 3 bậc | `body.items[].h` | Gợi ý 3 bậc | 3/3 |
| Dữ liệu giả lập | `body.items[].sim` | Dữ liệu giả lập | — |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |

## Nói theo mẫu (`repeat`, 3 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 3/3 |
| Tên bài | `title` | Chữ | 3/3 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 3/3 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 3/3 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 3/3 |
| Nhãn kỹ năng | `tag` | Chữ | 3/3 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 3/3 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 3/3 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 3/3 |
| Tên đơn vị | `body.unitName` | Chọn một | 3/3 |
| Trọng tâm âm | `body.focusLabel` | Chữ | 3/3 |
| Chữ để đọc | `body.units[].text` | Chữ | 3/3 |
| Từ trọng tâm | `body.units[].focus` | Chip | 3/3 |
| Dòng tiếng Việt (gợi ý bậc 3) | `body.units[].vi` | Chữ | 3/3 |
| Giả lập · điểm | `body.units[].sim.score` | Số | 3/3 |
| Giả lập · từ đọc yếu | `body.units[].sim.weak` | Chip | 3/3 |
| Giả lập · mẹo | `body.units[].sim.tip` | Chữ | 1/3 |
| Audio và script | `body.audio.file` | Audio chia đoạn | — |
| Audio và script | `body.audio.segments[].label` | Audio chia đoạn | 3/3 |
| Audio và script | `body.audio.segments[].start` | Audio chia đoạn | 3/3 |
| Audio và script | `body.audio.segments[].end` | Audio chia đoạn | 3/3 |
| Nhóm âm | `body.sounds` | Bảng tên và giá trị | 3/3 |
| Mẹo theo từ yếu | `body.tips` | Bảng tên và giá trị | 3/3 |

## Viết theo khung (`open.write`, 3 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 3/3 |
| Tên bài | `title` | Chữ | 3/3 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 3/3 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 3/3 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 3/3 |
| Nhãn kỹ năng | `tag` | Chữ | 3/3 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | 3/3 |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 3/3 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 3/3 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 3/3 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 3/3 |
| Cách nhập | `body.modes` | Cách nhập | — |
| Cách nhập mở sẵn | `body.defaultMode` | Chọn một | — |
| Khung mở đầu | `body.frames[].stem` | Chữ | 3/3 |
| Tên quy tắc | `body.frames[].rules[].label` | Chữ | 3/3 |
| Từ khóa (có một cụm là đạt) | `body.frames[].rules[].phrases` | Chip | 3/3 |
| Câu nhắc | `body.frames[].rules[].message` | Chữ | — |
| Lời sửa | `body.frames[].correction.en` | Lời sửa có trạng thái | 3/3 |
| Lời sửa | `body.frames[].correction.vi` | Lời sửa có trạng thái | 3/3 |
| Lời sửa | `body.frames[].correction.status` | Lời sửa có trạng thái | 3/3 |
| Dữ liệu giả lập | `body.frames[].sim` | Dữ liệu giả lập | — |

## Nói với AI (`open.talk`, 6 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 6/6 |
| Tên bài | `title` | Chữ | 6/6 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 6/6 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 6/6 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 6/6 |
| Nhãn kỹ năng | `tag` | Chữ | 6/6 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | 6/6 |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 6/6 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 6/6 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 6/6 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 6/6 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 6/6 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 6/6 |
| Thời lượng câu chính (ví dụ 30–45 seconds) | `body.time` | Chữ | 6/6 |
| Câu hỏi chính | `body.prompt` | Chữ | 6/6 |
| Câu hỏi thêm | `body.followUp` | Chữ | 6/6 |
| Kiểu card nguồn | `body.sourceStyle` | Chọn một | 6/6 |
| Tiêu đề card nguồn | `body.sourceTitle` | Chữ | — |
| Card nguồn mẫu (khi học sinh chưa làm mã nguồn) | `body.demoNotes` | Bảng dòng | 6/6 |
| Tiêu chí | `body.rubric[].criterion` | Chữ | 6/6 |
| Mức tối đa | `body.rubric[].max` | Số | — |
| Hướng dẫn riêng cho AI | `body.aiInstructions` | Chữ | 6/6 |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | — |

## Biểu mẫu thẻ (`open.form`, 2 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 2/2 |
| Tên bài | `title` | Chữ | 2/2 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 2/2 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 2/2 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 2/2 |
| Nhãn kỹ năng | `tag` | Chữ | 2/2 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | 2/2 |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 2/2 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 2/2 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 2/2 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 2/2 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 2/2 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 2/2 |
| Tiêu đề thẻ | `body.cardTitle` | Chữ | 2/2 |
| Lời hướng dẫn | `body.help` | Chữ | 2/2 |
| Nhãn dòng | `body.fields[].label` | Chữ | 2/2 |
| Loại | `body.fields[].kind` | Chọn một | 2/2 |
| Lựa chọn (loại Chọn một) | `body.fields[].choices` | Chip | 1/2 |
| Số mục yêu cầu | `body.fields[].count` | Số | 1/2 |
| Kiểm theo kho chi tiết | `body.fields[].role` | Chọn một | 1/2 |
| Lời sửa | `body.fields[].correction.en` | Lời sửa có trạng thái | 2/2 |
| Lời sửa | `body.fields[].correction.vi` | Lời sửa có trạng thái | 2/2 |
| Lời sửa | `body.fields[].correction.status` | Lời sửa có trạng thái | 2/2 |
| Dữ liệu giả lập | `body.fields[].sim` | Dữ liệu giả lập | — |
| Ghi chú kiểm tra (chỉ người soạn thấy) | `body.checkNote` | Chữ | 2/2 |
| Tên trường (đúng chữ ở dòng chọn trường) | `body.schools[].name` | Chữ | 1/2 |
| Sự kiện hợp lệ | `body.schools[].facts` | Nhóm chip | 1/2 |
| Hoạt động hợp lệ | `body.schools[].activities` | Nhóm chip | 1/2 |

## Đoạn văn có checklist (`open.para`, 1 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 1/1 |
| Tên bài | `title` | Chữ | 1/1 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 1/1 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 1/1 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 1/1 |
| Nhãn kỹ năng | `tag` | Chữ | 1/1 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | 1/1 |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 1/1 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 1/1 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 1/1 |
| Tiêu đề thẻ | `body.cardTitle` | Chữ | 1/1 |
| Hướng dẫn | `body.help` | Chữ | 1/1 |
| Số từ tối thiểu | `body.words.min` | Số | 1/1 |
| Số từ tối đa | `body.words.max` | Số | 1/1 |
| Cách nhập | `body.modes` | Cách nhập | — |
| Cách nhập mở sẵn | `body.defaultMode` | Chọn một | — |
| Tên ngắn | `body.criteria[].short` | Chữ | 1/1 |
| Nhãn đầy đủ | `body.criteria[].label` | Chữ | 1/1 |
| Từ khóa (phải đạt mọi nhóm) | `body.criteria[].keywords` | Nhóm chip | 1/1 |
| Ví dụ | `body.criteria[].example` | Chữ | 1/1 |
| Câu nhắc | `body.criteria[].message` | Chữ | 1/1 |
| Lời sửa | `body.criteria[].correction.en` | Lời sửa có trạng thái | 1/1 |
| Lời sửa | `body.criteria[].correction.vi` | Lời sửa có trạng thái | 1/1 |
| Lời sửa | `body.criteria[].correction.status` | Lời sửa có trạng thái | 1/1 |
| Dữ liệu giả lập | `body.sim` | Dữ liệu giả lập | — |

## Hỏi–đáp theo thẻ (`open.dialog`, 1 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 1/1 |
| Tên bài | `title` | Chữ | 1/1 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 1/1 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 1/1 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 1/1 |
| Nhãn kỹ năng | `tag` | Chữ | 1/1 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 1/1 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 1/1 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 1/1 |
| Mô tả cách làm | `body.how` | Chữ | 1/1 |
| Cách nhập | `body.modes` | Cách nhập | — |
| Cách nhập mở sẵn | `body.defaultMode` | Chọn một | — |
| Câu hỏi | `body.questions[].q` | Chữ | 1/1 |
| Trường trên thẻ | `body.questions[].field` | Chữ | 1/1 |
| Từ khóa chấp nhận (có một cụm là đạt) | `body.questions[].keywords` | Chip | 1/1 |
| Câu mẫu | `body.questions[].model` | Chữ | 1/1 |
| Gợi ý 3 bậc | `body.questions[].h` | Gợi ý 3 bậc | 1/1 |
| Dữ liệu giả lập | `body.questions[].sim` | Dữ liệu giả lập | — |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |

## Học sinh hỏi AI (`open.ask`, 1 mã)

| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |
|---|---|---|---|
| — | `code` | Không: đổi bằng nút Đổi Task ID | 1/1 |
| Tên bài | `title` | Chữ | 1/1 |
| Không bắt buộc (không tính vào hoàn thành Lesson) | `optional` | Bật tắt | — |
| Lời dẫn · tiêu đề | `intro.heading` | Chữ | 1/1 |
| Lời dẫn · nội dung | `intro.body` | Chữ | 1/1 |
| Lời dẫn tiếng Việt | `introVi` | Chữ | 1/1 |
| Nhãn kỹ năng | `tag` | Chữ | 1/1 |
| Dữ liệu liên kết · lưu cho mã | `link.saveFor` | Phần riêng của trình soạn | — |
| Dữ liệu liên kết · lấy từ mã | `link.from` | Phần riêng của trình soạn | — |
| — | `sourceRef.page` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.task` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| — | `sourceRef.itemCount` | Không: không hiện (Spec 13.3, chốt 2026-12-18) | 1/1 |
| Đánh dấu dữ liệu giả định | `provisional.flag` | Phần riêng của trình soạn | 1/1 |
| Ghi chú giả định | `provisional.notes` | Phần riêng của trình soạn | 1/1 |
| Chữ riêng của bài | `overrides.texts` | Phần riêng của trình soạn | — |
| Tham số riêng của bài | `overrides.params` | Phần riêng của trình soạn | — |
| — | `form` | Không: chọn lúc tạo bài, không đổi được sau đó | 1/1 |
| Cách nhập | `body.modes` | Cách nhập | — |
| Cách nhập mở sẵn | `body.defaultMode` | Chọn một | — |
| Tên trường | `body.fields[].field` | Chữ | 1/1 |
| Từ khóa nhận diện câu hỏi (có một cụm là đạt) | `body.fields[].questionKeywords` | Chip | 1/1 |
| Câu hỏi mẫu | `body.fields[].model` | Chữ | 1/1 |
| Câu trả lời của AI | `body.fields[].answer` | Chữ | 1/1 |
| Câu hỏi chấp nhận nguyên văn | `body.fields[].accept` | Chip | — |
| Gợi ý 3 bậc | `body.fields[].h` | Gợi ý 3 bậc | 1/1 |
| Dữ liệu giả lập | `body.fields[].sim` | Dữ liệu giả lập | — |
| Gợi ý chung | `body.h` | Gợi ý 3 bậc | — |
