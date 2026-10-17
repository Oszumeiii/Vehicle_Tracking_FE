import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      // The NestJS backend (Vehicle_Tracking_BE, `npm start`) listens on 127.0.0.1:3000 by default.
      proxy: { '/api': { target: env.VITE_BACKEND_URL || 'http://127.0.0.1:3000', changeOrigin: true } },
    },
  }
})
