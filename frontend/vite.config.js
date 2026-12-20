import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Development:  npm run dev     -> http://localhost:5173, every /api call is forwarded to the Spring Boot backend.
// Build:        npm run build   -> finished app in frontend/dist (can be hosted anywhere).
//               npm run build:backend -> same, but copied into the backend's static folder,
//                                        so Spring Boot itself serves the UI on http://localhost:8080.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.API_TARGET || process.env.API_TARGET || 'http://localhost:8080'
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { '/api': { target, changeOrigin: true } },
    },
  }
})
