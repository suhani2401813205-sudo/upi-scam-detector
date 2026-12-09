// client/vite.config.js
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // react() = React support, tailwindcss() = Tailwind CSS support
  plugins: [react(), tailwindcss()],
})
