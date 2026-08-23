import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['maplibre-gl'], // 排除 MapLibre GL JS，避免 worker 加载问题
  },
  worker: {
    format: 'es', // 使用 ES 模块格式
  },
})
