// Tài khoản THỬ của e2e (chỉ tồn tại trong D1 cục bộ riêng của e2e, nạp lại mỗi lần chạy).
export const E2E = {
  student: { username: 'e2e-hs', password: 'e2e-hocsinh-1', fullName: 'Học sinh E2E' },
  fresh: { username: 'e2e-moi', password: 'tam-thoi-e2e', next: 'e2e-moi-doi-1' },
  locked: { username: 'e2e-khoa', password: 'e2e-khoa-dung-1' },
  /** Bộ ba của classes.spec: tài khoản riêng vì vào lớp làm đổi khối và lời nhắc của học sinh. */
  teacher: { username: 'e2e-gv', password: 'e2e-giao-vien-2026', fullName: 'Cô E2E' },
  otherTeacher: { username: 'e2e-gv2', password: 'e2e-giao-vien-khac', fullName: 'Thầy Khác' },
  member: { username: 'e2e-lop', password: 'e2e-vao-lop-1', fullName: 'Trần Vào Lớp' },
  /** Của reports.spec: Lesson 1 đã xong hết trừ 60113, phụ huynh đồng ý lưu ghi âm. */
  reporter: { username: 'e2e-baocao', password: 'e2e-bao-cao-1', fullName: 'Lê Báo Cáo' },
  admin: { username: 'e2e-admin', password: 'e2e-quan-tri-2026' },
} as const;

export const PORTS = { api: 8890, student: 5280, console: 5281 } as const;
