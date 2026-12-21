# ADR 0002 — Chấm điểm và giữ đáp án ở máy chủ

**Trạng thái:** chốt (Kế hoạch 2.2a, Spec v2). **Quyết định:** đáp án chỉ tồn tại ở `packages/content/private` và `packages/grading`; App chỉ nhận bản công khai (`toPublic()`). Luật dependency-cruiser cấm `apps/student` và `packages/task-ui` import chúng. Học sinh gửi câu trả lời, máy chủ trả nhãn.

**Lý do:** App là bổ trợ cho sách; đáp án rò ra giao diện sẽ phá giá trị sư phạm. **Hệ quả:** mọi lần làm cần mạng; xem trước của Admin gọi `/admin/preview/submit`.
