import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative asset paths, so the build loads from app:// and from a plain file alike.
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5174, open: false },
})
