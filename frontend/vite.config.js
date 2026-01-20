import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3006, // Definimos a porta 3006 fixa
    host: true  // Permite acesso externo se precisar
  }
})
