import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    poolOptions: { threads: { singleThread: true }, forks: { singleFork: true } },
    fileParallelism: false,
    setupFiles: ['./tests/setup.ts'],
  }
});