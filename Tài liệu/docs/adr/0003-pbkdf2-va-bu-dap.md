# ADR 0003 — PBKDF2 100.000 vòng và các biện pháp bù

**Trạng thái:** chấp nhận rủi ro (2026-12-17). **Bối cảnh:** WebCrypto trên Cloudflare Workers giới hạn PBKDF2 ở 100.000 vòng; OWASP khuyến nghị cao hơn nhiều. Argon2/scrypt cần WASM và vượt giới hạn CPU của Worker.

**Quyết định:** giữ PBKDF2-SHA256 100.000 vòng, bù bằng: mật khẩu Giáo viên/Admin ≥ 12 ký tự và chặn mật khẩu phổ biến; khóa đăng nhập sai; TOTP (bắt buộc với Admin ở production); đăng nhập sai được ghi nhật ký; mã hóa các trường nhạy cảm khác.

**Xem lại khi:** Cloudflare nâng trần vòng lặp hoặc hỗ trợ Argon2 gốc; khi đó băm lại khi đăng nhập (định dạng lưu đã mang số vòng).
