import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// 单元测试配置：只测 store 与 2D 界面，不测 WebGL 场景（场景用 Playwright 实测）
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
