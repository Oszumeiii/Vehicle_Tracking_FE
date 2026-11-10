import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_BACKEND_URL || 'http://127.0.0.1:3000'
  // Extra host names the dev/preview server answers to, e.g. ".ts.net" behind Tailscale
  // Funnel or a tunnel; Vite refuses unknown Host headers otherwise.
  const allowedHosts = (env.VITE_ALLOWED_HOSTS || '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean)
  return {
    plugins: [react()],
    server: {
      port: 5173,
      allowedHosts,
      proxy: { '/api': { target, changeOrigin: true }, '/health': { target, changeOrigin: true } },
    },
    preview: { allowedHosts },
  }
})
