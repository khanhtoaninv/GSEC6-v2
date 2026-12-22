// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { appRecorder } from './recorder';

describe('chọn bộ ghi âm', () => {
  it('dev qua mạng LAN không HTTPS dùng bộ giả lập; còn lại là micro thật', async () => {
    const sim = appRecorder(true, false);
    expect(sim.start()).toBeUndefined();
    sim.cancel();
    for (const [dev, secure] of [[true, true], [false, true], [false, false]] as const) {
      await expect(appRecorder(dev, secure).start()).rejects.toMatchObject({ kind: 'noBrowser' });
    }
  });
});
