import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' so the built app works from any folder or sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: true }, // reachable from a phone on the same Wi-Fi
})
