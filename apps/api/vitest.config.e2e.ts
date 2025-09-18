import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.e2e.{test,spec}.ts'],
    setupFiles: ['reflect-metadata'],
    // Environment variables will be loaded from .env.test via dotenv command
    // No need to hardcode them here as they override the .env.test file
  },
  esbuild: {
    target: 'node14',
    keepNames: true,
  },
  define: {
    'import.meta.vitest': false,
  },
});
