// Cấu hình drizzle-kit: sinh migration SQL từ lược đồ (pnpm --filter @gsec/api db:generate).
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema/index.ts',
  out: './src/db/migrations',
});
