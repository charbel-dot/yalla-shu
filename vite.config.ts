import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [preact()],
  build: { target: 'es2022' },
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
