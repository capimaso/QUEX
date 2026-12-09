/*
  Ambiente de visualização de design (npm run dev:design).

  - Troca o AuthContext por um usuário de demonstração (ver AuthContext.preview.jsx).
    Use ?guest=1 na URL para ver as telas de visitante.
  - Encaminha somente requisições GET de /api para a API pública publicada,
    para exibir produtos reais. Qualquer outro método é bloqueado localmente
    com 405: este ambiente nunca escreve em dados reais.
*/
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

const root = process.cwd()
const target = process.env.QUEX_PREVIEW_API || 'https://quexpescados.com.br'

function readOnlyApi() {
  return {
    name: 'quex-read-only-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/api') && req.method !== 'GET') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Ambiente de visualização: escrita desativada.' }))
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  root,
  plugins: [readOnlyApi(), react()],
  resolve: {
    alias: [
      {
        find: /^@\/lib\/AuthContext$/,
        replacement: path.resolve(root, 'scripts/design-preview/AuthContext.preview.jsx'),
      },
      { find: '@', replacement: path.resolve(root, 'src') },
      { find: /^(canvg|html2canvas|dompurify)$/, replacement: path.resolve(root, 'src/lib/pdfOptionalStub.js') },
    ],
  },
  server: {
    port: 5180,
    strictPort: true,
    proxy: {
      '/api': { target, changeOrigin: true, secure: true },
    },
  },
  // Build de produção do ambiente de visualização (medições de performance):
  // npx vite build --config scripts/design-preview/vite.config.js
  // npx vite preview --config scripts/design-preview/vite.config.js
  build: {
    outDir: 'dist-design',
    emptyOutDir: true,
  },
  preview: {
    port: Number(process.env.QUEX_PREVIEW_PORT || 5190),
    strictPort: true,
    proxy: {
      '/api': { target, changeOrigin: true, secure: true },
    },
  },
})
