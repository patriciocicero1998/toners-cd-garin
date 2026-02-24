import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/toners-cd-garin/',
  plugins: [react()],
})