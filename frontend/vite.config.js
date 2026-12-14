import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    allowedHosts: ["d27e-2405-4803-f445-3fb0-29d0-9f0c-866-9654.ngrok-free.app"]
  }
})

