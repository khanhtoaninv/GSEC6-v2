import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// App học sinh: gọi API cùng nguồn qua /api (ADR 0001); khi dev, Vite chuyển /api sang wrangler dev.
export default defineConfig({
  plugins: [react()],
  server: { port: 5180, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8790' } },
  build: { sourcemap: false, target: 'es2022' },
});
