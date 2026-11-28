import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import ErrorBoundary from '@/components/ErrorBoundary'
import './index.css'
import './modulo9.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>

      <Toaster
        position="top-center"
        containerStyle={{ top: 76 }}
        toastOptions={{
          duration: 3600,
          style: {
            background: 'rgb(var(--surface))',
            color: 'rgb(var(--ink))',
            border: '1px solid rgb(var(--line))',
            borderRadius: '12px',
            boxShadow: '0 12px 28px -8px rgb(13 18 115 / 0.18)',
            padding: '12px 14px',
            fontSize: '0.9375rem',
            fontWeight: 500,
            maxWidth: '420px',
          },
          success: { iconTheme: { primary: '#15803d', secondary: '#fff' } },
          error: { duration: 5000, iconTheme: { primary: '#b91c1c', secondary: '#fff' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
