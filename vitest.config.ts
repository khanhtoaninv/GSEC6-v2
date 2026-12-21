import { defineConfig } from 'vitest/config';

// Ngưỡng độ phủ (Kế hoạch v2 mục 6, chốt 2026-12-21).
const CORE = { lines: 90, branches: 85, functions: 90, statements: 90 };

export default defineConfig({
  test: {
    include: [
      'packages/*/src/**/*.test.{ts,tsx}',
      'apps/*/src/**/*.test.{ts,tsx}',
      'apps/api/test/**/*.test.ts',
      'tools/**/*.test.ts',
    ],
    environment: 'node',
    testTimeout: 20_000,
    // Khởi động D1 cục bộ (workerd) có thể chậm khi chạy song song với đo độ phủ.
    hookTimeout: 120_000,
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.{ts,tsx}', 'apps/*/src/**/*.{ts,tsx}'],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/index.ts',
        '**/main.tsx',
        '**/*.d.ts',
        'apps/api/src/db/migrations/**',
        'apps/api/src/worker.ts',
        'apps/*/src/app/apiClient.ts',
      ],
      reporter: ['text-summary', 'json-summary'],
      thresholds: {
        lines: 80,
        branches: 75,
        'packages/codes/src/**': CORE,
        'packages/content/src/**': CORE,
        'packages/grading/src/**': CORE,
      },
    },
  },
});
