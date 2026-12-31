import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Two pages: the portfolio, and the trading game served at /pit/.
  build: { rolldownOptions: { input: ['index.html', 'pit/index.html'] } },
})
