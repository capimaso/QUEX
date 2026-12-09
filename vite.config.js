import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Peças opcionais do jsPDF que o QUÉX não usa (ver src/lib/pdfOptionalStub.js).
const pdfStub = path.resolve(process.cwd(), 'src/lib/pdfOptionalStub.js')

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), 'src'),
      canvg: pdfStub,
      html2canvas: pdfStub,
      dompurify: pdfStub,
    },
  },
})
