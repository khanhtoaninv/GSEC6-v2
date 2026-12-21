# ADR 0001 — Pages và Worker dùng cùng một hostname ở production

**Trạng thái:** chốt (2026-12-17). **Bối cảnh:** App học sinh và Console là hai dự án Cloudflare Pages; API là một Worker. Cookie phiên là `SameSite=Lax`, `HttpOnly`, `Secure`.

**Quyết định:** mỗi app có hostname riêng (`hs.<miền>`, `gv.<miền>`); Worker nhận route `hs.<miền>/api/*` và `gv.<miền>/api/*` trên cùng hostname. Trình duyệt luôn gọi `/api/...` cùng nguồn.

**Lý do:** cookie là cookie của chính hostname (không cần `Domain=`, không cần `SameSite=None`), CSP chỉ cần `connect-src 'self'`, không cần CORS, và kiểm `Origin` chỉ so với chính nguồn. Phương án tên miền con riêng cho API buộc phải mở CORS có credentials và hạ SameSite, làm tăng bề mặt CSRF.

**Hệ quả:** `ALLOWED_ORIGINS` để trống. Thêm route Worker khi tạo miền. Dev: Vite proxy `/api` nên cũng cùng nguồn.
