# Runbook — Giám sát hằng ngày

**Ai làm:** Admin, mỗi ngày một lần khi có lớp đang dùng (khoảng 5 phút). Mở Console → **Giám sát**.

## Đọc số liệu chung

| Thấy | Nghĩa là | Làm gì |
|---|---|---|
| "báo lỗi chưa xử lý" lớn hơn 0 | Học sinh vừa gửi báo lỗi | Tab Báo lỗi: mở đúng mã bài, thử lại. Sai nội dung thì sửa ở Kho Task và xuất bản; lỗi App thì chuyển kỹ thuật kèm mã bài và bản App. Xong bấm **Đã xử lý** |
| "tin Zalo gửi lỗi" lớn hơn 0 | Tin đã thử 5 lần không được | `su-co-zalo.md` |
| "lần dịch vụ lỗi" tăng | AI hoặc giọng nói đang lỗi | Xem mục "Dịch vụ lỗi" bên dưới |
| Dòng đỏ "Việc chạy theo giờ có thể đang dừng" | Tin chờ quá 2 giờ, hoặc ghi âm quá hạn chưa xóa | Xem mục "Việc chạy theo giờ dừng" bên dưới |
| "bản ghi âm hết hạn trong 30 ngày" | Sắp tự xóa theo quy định 1 năm | Không cần làm gì |

## Dịch vụ lỗi

1. Tab **AI và giọng nói**: xem dịch vụ nào, loại lỗi gì. Vài lỗi lẻ là bình thường, App đã tự thử lại và không tính sai cho học sinh.
2. Lỗi liên tục quá 15 phút: Cấu hình → Nguồn dịch vụ → chuyển dịch vụ đó sang **Tắt**. Học sinh thấy lời báo rõ và làm tiếp bằng Type hoặc Move on. Khi dịch vụ chạy lại thì bật lại. Có hiệu lực ngay, không cần triển khai.
3. Nghi bị lạm dụng (số lần gọi tăng bất thường): hạ **Hạn mức** ở Cấu hình trước, rồi mới tìm nguyên nhân.

## Việc chạy theo giờ dừng

1. Cloudflare → Worker `gsec-jobs-<môi trường>`: xem lịch Cron phút 7 và nhật ký. Dòng `hourly` là chạy xong; dòng `level: error` ghi tên việc bị lỗi.
2. Hay gặp: `gsec-jobs` triển khai trước API, hoặc thiếu `DATA_KEY`. Sửa xong thì lượt kế tiếp tự làm bù, không mất tin.
3. Ở máy dev, việc này không tự chạy: gọi `curl http://localhost:8791/__scheduled`.

## Nhật ký thao tác

Dùng khi cần biết ai đổi gì: ai xuất bản bài, ai đổi Cấu hình, ai nghe ghi âm. Người làm ghi "Hệ thống" là việc tự chạy, đăng nhập sai, hoặc tài khoản đã xóa. Thấy "Đăng nhập sai" dồn dập vào một tài khoản thì hỏi người đó và đặt lại mật khẩu.

## Quyền riêng tư

- Báo lỗi là chữ tự do của học sinh. Có thông tin riêng tư (số điện thoại, chuyện gia đình) thì không chép ra ngoài hệ thống.
- Báo lỗi có nội dung đáng lo về an toàn của học sinh thì báo ngay cho giáo viên và người phụ trách của trường.
