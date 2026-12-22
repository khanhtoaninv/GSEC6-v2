# GSEC6 — Bàn giao sang phiên dựng app (v2)

**Cập nhật:** 2026-12-21 · **Trạng thái:** **bản v2**, dựng mới theo `Kế hoạch dựng app v2.md` ở thư mục `GSEC6-v2\`. GĐ0 Nền móng đã commit (`eb78850`, v0.1.0). **GĐ1 Khung học sinh + Chọn đã có mã** (v0.2.0, chưa commit; kết quả ở Kế hoạch v2 mục 12.1.7): đăng nhập, đổi mật khẩu bắt buộc, TOTP cho Admin, chat + keypad + card, 23 mã Chọn chạy trọn (kể cả 7 bài nghe với audio giả lập), Console tối thiểu (tài khoản, xuất bản). **Chờ chủ dự án duyệt tay**: ảnh màn đăng nhập và đổi mật khẩu ở `docs/Ảnh GĐ1/` (Q6), nội dung đợt 2 ở `docs/Nội dung đợt 2.md`, danh sách kiểm thử tay mục "GĐ1" (gồm thử trên điện thoại thật). Mã ở gốc `GSEC6-v2\` (`apps/`, `packages/`, `tools/`, `content/`, `e2e/`), cách chạy ở `README.md`. Bản v1 (v0.10.3 ở `GSEC6\`) chỉ là tham chiếu. `Tài liệu/Bài mẫu HTML/` (45 trang mẫu + `GSEC6-U1.pdf`) **chỉ tham khảo**. Nguồn nội dung (C1a): soạn mới 47 tệp từ sách theo 4 đợt (Kế hoạch v2 mục 9.2); đã có đợt 1 (14) và đợt 2 (20).

## 1. Sản phẩm trong một đoạn

GSEC6 (Global Success English Coach; bản đầu là lớp 6, Unit 1 "My New School", nay App tổ chức theo Khối 6–9 → Unit → Lesson → Task và Admin tự tạo Task mới, Spec 3.2a, D10) gồm sách in `GSEC6-U1.pdf`, 47 mã bài 5 chữ số (`G UU L T`, từ 60111 đến 60186) và App AI đi kèm. Học sinh mở App, bấm keypad, nhập mã in trên sách, mở đúng bài. Nguyên tắc: **App không thay sách, chỉ bổ trợ**. Ba mặt: App học sinh (điện thoại, kiểu chat + card), trang Giáo viên và công cụ Admin (máy tính, chung app `console`).

## 2. Thứ tự đọc (cái nào là chuẩn)

Khi các nguồn khác nhau, ưu tiên theo thứ tự:

0. `Kế hoạch dựng app v2.md` — cách dựng: kiến trúc, cây thư mục, giai đoạn, ngưỡng chất lượng, bảo mật vận hành, tiến độ.
1. `docs/Spec v2.md` — **đặc tả chuẩn** về hành vi sản phẩm (18 mục; 13.1c là Kho Task và Task Form). Đọc mục 0–10 trước, rồi 13–17.
2. `docs/Tiêu chuẩn tương tác và giao diện.md` — chi tiết giao diện; từ sau Phần D ghi theo thời gian, **mục sau thay mục trước**.
3. `docs/adr/` (0001–0005), `docs/security/`, `docs/runbooks/` — quyết định kiến trúc, bảo mật, vận hành.
4. `Kế hoạch dựng app.md` — kế hoạch và nhật ký bản v1; mục 2.1, 2.3–2.7, 3, 5, 6 vẫn áp dụng trừ chỗ v2 ghi khác.
5. `GSEC6-U1.pdf` (trong `Tài liệu/Bài mẫu HTML/`) — nguồn nội dung của 47 mã. Trang mẫu HTML và bản phác thảo chỉ là mẫu tham khảo; khác Spec v2 thì theo Spec v2.

## 3. Bản đồ thư mục

| Thư mục / tệp | Là gì |
|---|---|
| `CLAUDE.md` (gốc) | Quy tắc làm việc (đã chuyển ra gốc ở GĐ0; `Tài liệu/CLAUDE.md` chỉ còn dòng trỏ) |
| `Tài liệu/Kế hoạch dựng app v2.md` | Kế hoạch hiện hành |
| `Tài liệu/Kế hoạch dựng app.md` | Kế hoạch và nhật ký v1 |
| `Tài liệu/README.md`, `SECURITY.md` | Cách chạy và các lớp bảo vệ (bản v2, cập nhật ở GĐ0) |
| `Tài liệu/Bài mẫu HTML/` | 45 trang mẫu đời đầu (trước Spec v1.1) + `GSEC6-U1.pdf`. **Chỉ tham khảo**: không chép mã, không để mã sản phẩm đọc; nằm trong kho git **riêng tư** (không được chuyển kho sang công khai: có sách có bản quyền). Kết quả đối chiếu: Kế hoạch v2 mục 9.1 |
| `Tài liệu/docs/` | Spec v2, Bộ tiêu chuẩn, kiểm thử tay, danh mục chữ Task Form, ma trận phủ trường, lịch sử phiên bản, ADR, runbook, mô hình đe dọa |

**Nội dung 47 mã:** không dùng `Phác thảo ban đầu/` hay JSON của v1 (không có trong bản này); soạn mới từ sách theo Kế hoạch v2 mục 9.2. `docs/Bản đồ mã nguồn.md` đã sinh lại từ mã v2 (GĐ0). Thư mục `docs/archive/` (Spec v1.1) không có trong bản này.

## 4. Đã chốt (rút gọn; chi tiết trong Spec v2)

- **Nội dung:** 5 dạng gốc (Chọn 23 mã, Sắp xếp 3, Trả lời ngắn 4, Nói theo mẫu 3, Sản phẩm mở 14), 14 Task Form. Hai khuôn luồng: Cả bài và Từng đơn vị. Bốn kiểu chấm; bậc thang sửa lỗi 3 bậc. **Không có nút Show answer ở bất kỳ bài nào**; đáp án chỉ ở card kết thúc. Bài mở chỉ hiện nhãn, không điểm. Hoàn thành Lesson = tới card kết thúc mọi mã không tùy chọn. **Bỏ hẳn Review.**
- **Giao diện học sinh:** nút 3 bậc 44/32/64; mép dưới card đứng yên (cách ô nhập 26px); nhắc "chưa điền đủ" trên nút Submit 2,6 giây; nút ghi âm tròn; nút nghe tròn 32px.
- **Giao diện máy tính (Admin, Giáo viên):** nút 36/28, nút chính tím #8B0450, nút nguy hiểm chữ đỏ có xác nhận.
- **Tài khoản và lớp:** học sinh có tài khoản riêng (Admin tạo, chỉ Admin đặt lại mật khẩu). Giáo viên tạo lớp (khối 6–9) → mã 6 ký tự hoặc lời mời theo username → học sinh **chấp nhận** mới vào lớp. Rời lớp thì kết quả vẫn giữ. Nhập sai mã lớp 5 lần khóa 15 phút.
- **Admin:** Kho Task (xếp theo Task ID), trang "+ Task" riêng (thao tác bên trái, xem trước chạy thử bên phải), Task Form 3 lớp có nháp/xuất bản, đổi Task ID cho mọi mã, lưu trữ/xóa Task, lời sửa AI nháp phải duyệt, kiểm tra trước xuất bản (Spec 13.3); không còn đối chiếu sách in.
- **Kỹ thuật (v2):** Task có id nội bộ, mã 5 số chỉ là thuộc tính (ADR 0005); mô hình dữ liệu, chữ Task Form và bảo mật nền có từ GĐ0; ngưỡng chất lượng chặn ở CI.
- **Ngoài phạm vi bản đầu:** trang phụ huynh, kho ứng dụng, ngoại tuyến, thanh toán (Spec 17.1).

## 5. Lộ trình

Theo `Kế hoạch dựng app v2.md` mục 4: **Chuẩn bị → GĐ0 Nền móng → GĐ1 Khung học sinh + Chọn → GĐ2 Sắp xếp, Trả lời ngắn, audio → GĐ3 Nói và Mở → GĐ4 Admin, Giáo viên, Vào lớp → GĐ5 Dữ liệu thật và pilot.**

## 6. Việc phải xử lý (không chặn dựng, nhưng cần người phụ trách)

| # | Việc | Chặn gì | Gợi ý |
|---|---|---|---|
| 1 | **Duyệt nội dung theo đợt** (C1a đã chốt 2026-12-21: soạn mới từ sách, gắn `provisional`; Kế hoạch v2 mục 9.2): duyệt đề, đáp án, gợi ý bậc 3 và lời sửa nháp của từng đợt | Xuất bản từng đợt | Chủ dự án |
| 2 | **Dữ liệu thật của sách**: audio thu thật, tranh, đáp án in (Spec 16.2: khoảng 12 mã dữ liệu giả; các mã đáp án suy từ PDF cần đối chiếu). Đợt 2 có giả định rõ: tranh 60112, 60172, 60181; script tự viết 60161, 60162, 60183; 8 từ của 60112 và 60123 | Xuất bản production | Academic Team / người soạn |
| 3 | **Gợi ý 3 bậc do Claude viết** cho 20 mã Chọn đợt 2 (2026-12-21) và các mã đợt 1; còn thiếu ở 60144, 60163 (một phần) và các mã đợt 3–4 | Xuất bản production | Chủ dự án duyệt `docs/Nội dung đợt 2.md`; người soạn sửa qua Admin (GĐ4) |
| 4 | **6 mã còn lời sửa AI nháp**: 60115, 60135, 60154, 60165, 60175, 60184 | Xuất bản các mã đó | Người soạn duyệt |
| 5 | **Trọng số và ngưỡng mastery** (O3) | Mastery chính thức | Academic Team; lưu dữ liệu thô để chỉnh sau |
| 6 | **Coach trò chuyện ngoài bài** (O2): phạm vi, giới hạn lượt/ngày, nhật ký | Tính năng Coach tự do | Chủ dự án chốt |
| 7 | **Pháp lý** (O9): phụ huynh đồng ý ghi âm và nhận Zalo | Lưu ghi âm thật, bật Zalo | Chủ dự án / tư vấn pháp lý |
| 8 | **Tài khoản dịch vụ ngoài**: Cloudflare, Claude, Azure Speech, Zalo OA/ZNS (cần pháp nhân) | Chạy thật (trước đó dùng Giả lập) | Chủ dự án |
| 9 | **Màn chưa phác thảo**: đăng nhập và đổi mật khẩu (đã thiết kế ở GĐ1, ảnh `docs/Ảnh GĐ1/`, chờ duyệt); Admin Tài khoản và lớp (GĐ1 có bản tối thiểu); Cấu hình; Giám sát | Dựng đủ Admin | Thiết kế trong phiên dựng theo Spec 13, 15 |
| 10 | Điểm mở nhỏ: O1, O4, O5, O6, O8, O11, O12 | Không chặn | Dùng "đề xuất tạm" ở Spec 16.1 |

## 7. Cách làm việc

- Trả lời bằng **tiếng Việt**; giao diện học sinh dùng tiếng Anh theo sách, phần giải thích cho giáo viên và Admin bằng tiếng Việt.
- Mỗi tính năng theo vòng ở Kế hoạch v2 mục 10: kế hoạch con → chủ dự án duyệt → mã (khi được lệnh) → dừng → test (khi có lệnh riêng) → duyệt tay → ghi Spec, Lịch sử phiên bản.
- Mọi quyết định chốt ghi vào Spec v2 với nhãn **[Chốt ngày]**; điểm chưa chốt ghi **[Mở]**.
- Không tự thêm tính năng ngoài Spec; hỏi trước khi đổi kích thước nút hoặc quy chuẩn.
- Phác thảo và mã v1 là mẫu để học theo, không sao chép nguyên vào sản phẩm.

## 8. Câu mở đầu gợi ý cho phiên mới

> Đọc `BẮT ĐẦU TỪ ĐÂY.md`, `Kế hoạch dựng app v2.md` và `docs/Spec v2.md`. Tiếp tục từ bảng tiến độ ở mục 11 của Kế hoạch v2.

## 9. Các số liệu cần nhớ để kiểm nhanh sau khi dựng

- 47 mã trong 8 Lesson (L5 có 5 mã, còn lại 6 mã).
- Cặp mã liên kết dữ liệu: 60115→60116, 60135→60136, 60154→60155, 60165→60166, 60175→60176, 60184→60185.
- Mã báo cáo: `601L0` (Lesson), `60100` (Unit).
- Nghiệm thu: Spec mục 17.3 và `docs/Danh sách kiểm thử tay.md` (viết lại đầy đủ ở GĐ4).
