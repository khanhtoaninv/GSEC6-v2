// Lint chặn mọi cảnh báo (`--max-warnings 0`, Kế hoạch v2 mục 6).
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

const HEX_COLOR = '/#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?([0-9a-fA-F]{2})?\\b/';

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.wrangler/**',
      'Tài liệu/**',
      'content/**',
      'apps/api/src/db/migrations/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'max-lines': ['error', { max: 450 }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      eqeqeq: ['error', 'always'],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: [
      'apps/student/**/*.{ts,tsx}',
      'apps/console/**/*.{ts,tsx}',
      'packages/ui/**/*.{ts,tsx}',
      'packages/task-ui/**/*.{ts,tsx}',
    ],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    // Kế hoạch v2 mục 7.1: màu chỉ khai báo trong packages/ui.
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    ignores: ['packages/ui/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=${HEX_COLOR}]`,
          message: 'Màu chỉ khai báo trong packages/ui (token).',
        },
        {
          selector: `TemplateElement[value.raw=${HEX_COLOR}]`,
          message: 'Màu chỉ khai báo trong packages/ui (token).',
        },
      ],
    },
  },
  {
    // Luật 6 và 7 (Kế hoạch v2 mục 2.3): chỉ adapters gọi dịch vụ ngoài; task-ui không gọi mạng.
    files: ['apps/api/src/**/*.ts', 'apps/jobs/src/**/*.ts', 'packages/**/*.{ts,tsx}'],
    ignores: ['packages/adapters/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Chỉ packages/adapters được gọi dịch vụ ngoài.' },
        { name: 'XMLHttpRequest', message: 'Chỉ packages/adapters được gọi dịch vụ ngoài.' },
        { name: 'WebSocket', message: 'Chỉ packages/adapters được gọi dịch vụ ngoài.' },
      ],
    },
  },
  {
    // App giao diện chỉ gọi API cùng nguồn qua một tệp client duy nhất.
    files: ['apps/student/src/**/*.{ts,tsx}', 'apps/console/src/**/*.{ts,tsx}'],
    ignores: ['apps/*/src/app/apiClient.ts', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Gọi API qua src/app/apiClient.ts.' },
        { name: 'XMLHttpRequest', message: 'Gọi API qua src/app/apiClient.ts.' },
      ],
    },
  },
);
