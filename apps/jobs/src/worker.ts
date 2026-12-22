// Worker hẹn giờ: mỗi giờ nhờ API xóa ghi âm quá hạn và gửi tin phụ huynh (Kế hoạch v2 12.4.3; ADR 0006).

/** Phần của `Jobs` (apps/api/src/worker.ts) dùng ở đây; hai app không import nhau (luật 3). */
export interface Env {
  API: { hourly(): Promise<unknown> };
}

export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const result = await env.API.hourly();
    // Chỉ có số đếm, để xem trong nhật ký Worker.
    console.warn(JSON.stringify({ level: 'info', job: 'hourly', result }));
  },
};
