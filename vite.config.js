//
// Created by Saadat Baig, 09.12.2026
//

import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')
    const target = env.CAAS_BACKEND || 'http://127.0.0.1:8080'
    const proxy = { '/admin': { target }, '/functions': { target } }

    return {
        base: '/ui/',
        plugins: [vue(), tailwindcss()],
        resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
        server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
        preview: { host: '127.0.0.1', proxy }
    }
})
