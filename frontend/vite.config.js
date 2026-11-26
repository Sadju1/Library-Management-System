import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward every /api request to the Kigali Clinic Spring Boot backend.
    // The browser only talks to Vite (port 5173), so no CORS setup is needed.
    proxy: {
      '/api': 'http://localhost:8082',
    },
  },
})
