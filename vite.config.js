import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' keeps asset paths relative so the build works on Vercel
// (and any static host / sub-path) without extra configuration.
export default defineConfig({
  base: './',
  plugins: [react()],
})
