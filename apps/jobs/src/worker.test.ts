import { describe, expect, it, vi } from 'vitest';
import worker from './worker';

describe('Worker hẹn giờ', () => {
  it('gọi API đúng một lần và ghi số đếm; API lỗi thì lượt chạy hỏng', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const hourly = vi.fn().mockResolvedValueOnce({ purged: 2 }).mockRejectedValueOnce(new Error('hourly_failed'));
    await worker.scheduled({}, { API: { hourly } });
    expect(hourly).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0]?.[0])).toContain('"purged":2');
    await expect(worker.scheduled({}, { API: { hourly } })).rejects.toThrow('hourly_failed');
    log.mockRestore();
  });
});
