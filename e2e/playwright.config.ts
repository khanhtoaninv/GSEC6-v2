// E2E và phép đo giao diện (Kế hoạch v2 bước 1.10). Chạy: pnpm e2e
// Cổng riêng 8890/5280/5281 để không đụng `pnpm dev`; app chạy bản build (vite preview). Dùng Chrome cài sẵn trên máy (không tải trình duyệt).
import { defineConfig, devices } from '@playwright/test';
import { PORTS } from './accounts';

const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const api = `http://127.0.0.1:${PORTS.api}`;

export default defineConfig({
  testDir: '.',
  testMatch: ['**/*.spec.ts'],
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    channel: process.env.E2E_CHANNEL ?? 'chrome',
    trace: 'retain-on-failure',
    // Micro giả của Chrome (tiếng bíp): chạy đúng bộ ghi âm thật, không cần thiết bị.
    launchOptions: { args: ['--use-fake-device-for-media-stream'] },
    permissions: ['microphone'],
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 }, channel: process.env.E2E_CHANNEL ?? 'chrome' }, testIgnore: ['console.spec.ts', 'classes.spec.ts', 'config.spec.ts', 'admin-keyboard.spec.ts', 'reports.spec.ts', 'tasks.spec.ts'] },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } }, testMatch: ['console.spec.ts', 'classes.spec.ts', 'config.spec.ts', 'admin-keyboard.spec.ts', 'reports.spec.ts', 'student-desktop.spec.ts', 'tasks.spec.ts'] },
  ],
  webServer: [
    { command: `${pnpm} exec tsx e2e/serve-api.ts`, cwd: '..', url: `${api}/api/health`, timeout: 180_000, reuseExistingServer: false },
    {
      command: `${pnpm} --filter @gsec/student run build && ${pnpm} --filter @gsec/student exec vite preview`,
      cwd: '..',
      url: `http://localhost:${PORTS.student}`,
      env: { GSEC_PORT: String(PORTS.student), GSEC_API: api },
      reuseExistingServer: false,
    },
    {
      command: `${pnpm} --filter @gsec/console run build && ${pnpm} --filter @gsec/console exec vite preview`,
      cwd: '..',
      url: `http://localhost:${PORTS.console}`,
      env: { GSEC_PORT: String(PORTS.console), GSEC_API: api },
      reuseExistingServer: false,
    },
  ],
});
