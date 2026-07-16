import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/vn30': {
        target: 'https://iboard-query.ssi.com.vn',
        changeOrigin: true,
        rewrite: () => '/stock/group/VN30',
      },
    },
  },
})
