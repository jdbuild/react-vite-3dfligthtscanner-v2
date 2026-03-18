import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const openSkyTarget = env.VITE_OPENSKY_PROXY_TARGET || 'https://opensky-network.org'

  return {
    plugins: [react()],
    build: {
      chunkSizeWarningLimit: 750,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing']
          }
        }
      }
    },
    server: {
      proxy: {
        '/api/opensky': {
          target: openSkyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/opensky/, '/api')
        }
      }
    }
  }
})
