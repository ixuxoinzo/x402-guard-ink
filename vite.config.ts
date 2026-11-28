import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site at https://<user>.github.io/x402-guard-ink/
  base: '/x402-guard-ink/',
  plugins: [react()],
})
