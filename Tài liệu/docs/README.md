# Mục lục tài liệu

| Tài liệu | Dùng khi |
|---|---|
| [Spec v2](<Spec v2.md>) | Đặc tả chuẩn của sản phẩm |
| [Tiêu chuẩn tương tác và giao diện](<Tiêu chuẩn tương tác và giao diện.md>) | Chỗ Spec chưa chi tiết về giao diện |
| [Bản đồ mã nguồn](<Bản đồ mã nguồn.md>) | Tìm mã theo tính năng (tự sinh bằng `pnpm codemap`) |
| [Danh sách kiểm thử tay](<Danh sách kiểm thử tay.md>) | Danh sách duy nhất để nghiệm thu bằng tay |
| [Danh mục chữ Task Form](<Danh mục chữ Task Form.md>) | Chữ cố định học sinh thấy ở từng Task Form (tự sinh) |
| [Ma trận phủ trường Task Form](<Ma trận phủ trường Task Form.md>) | Mọi trường của 14 dạng có ô trong trình soạn (tự sinh từ lược đồ bằng `pnpm coverage:doc`) |
| [Lịch sử phiên bản](<Lịch sử phiên bản.md>) | Số phiên bản, thay đổi và mức test từng đợt |
| [`security/`](security/mo-hinh-moi-de-doa.md) | Mô hình mối đe dọa và rủi ro dư |
| [`adr/`](adr/) | Quyết định kiến trúc/bảo mật đã chốt và lý do (0001–0006) |
| [`runbooks/`](runbooks/) | Việc vận hành: giám sát hằng ngày, khôi phục D1, sự cố Zalo, xoay khóa, triển khai |
| `archive/` | Tài liệu cũ (Spec v1.1) — **không có trong bản `GSEC6-v2`** |

Ở thư mục gốc: `README.md`, `CLAUDE.md`, `BẮT ĐẦU TỪ ĐÂY.md` (bàn giao), `Kế hoạch dựng app v2.md` (kế hoạch hiện hành và bảng tiến độ), `Kế hoạch dựng app.md` (kế hoạch và nhật ký v1), `SECURITY.md`.

**Quy ước kiểm thử:** hàm thuần đặt cạnh mã (`*.test.ts`); test cần D1 giả của API ở `apps/api/test/`; luồng thật ở `e2e/` (đặt tên theo tính năng, không theo giai đoạn).
