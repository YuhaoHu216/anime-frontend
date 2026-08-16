import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { HttpsProxyAgent } from 'https-proxy-agent'

// Clash 代理地址
const proxyAgent = new HttpsProxyAgent('http://127.0.0.1:7890')

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8081',
        // target: 'http://8.156.66.24:8081',
        changeOrigin: true,
      },
      '/bgm-api': {
        target: 'https://api.bgm.tv',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/bgm-api/, ''),
        agent: proxyAgent,
      },
      '/bgm-image': {
        target: 'https://lain.bgm.tv',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/bgm-image/, ''),
        agent: proxyAgent,
      },
    },
  },
})
