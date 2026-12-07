import React, { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/AuthContext'

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  )
}

// ID público do cliente OAuth do Google (não é segredo).
const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '1069622419109-gke2la316oishg0mc78j35nbeujiequo.apps.googleusercontent.com'

const GIS_SRC = 'https://accounts.google.com/gsi/client'
let gisPromise = null

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve()

  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = GIS_SRC
      script.async = true
      script.onload = () =>
        window.google?.accounts?.id ? resolve() : reject(new Error('gis'))
      script.onerror = () => reject(new Error('gis'))
      document.head.appendChild(script)
      setTimeout(() => reject(new Error('gis timeout')), 8000)
    }).catch(error => {
      gisPromise = null
      throw error
    })
  }

  return gisPromise
}

// Nonce novo a cada tentativa: o Google recebe o hash, o Supabase o original.
async function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const raw = btoa(String.fromCharCode(...bytes))
    .replace(/[+/=]/g, '')
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(raw)
  )
  const hashed = Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
  return { raw, hashed }
}

// Botão antigo: leva ao Google pelo Supabase. Só aparece se o script do
// Google não carregar (bloqueador, rede), para o login nunca sumir.
function RedirectGoogleButton({ label, onError }) {
  const { loginWithGoogle } = useAuth()
  const [loading, setLoading] = useState(false)
  const click = async () => {
    setLoading(true)
    try { await loginWithGoogle() } catch (e) { setLoading(false); onError?.(e.message) }
  }
  return (
    <button type="button" onClick={click} disabled={loading} className="quex-press inline-flex h-12 w-full items-center justify-center gap-3 rounded-[10px] border border-gray-300 bg-white text-[0.9375rem] font-semibold text-gray-700 hover:border-gray-400 hover:bg-gray-50 disabled:opacity-60">
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <GoogleLogo />}
      {label}
    </button>
  )
}

// Botão oficial do Google, aberto na janela do próprio site: a tela do Google
// mostra "Prosseguir para quexpescados.com.br".
export default function GoogleButton({ label = 'Continuar com Google', onError }) {
  const { loginWithGoogleIdToken } = useAuth()
  const holder = useRef(null)
  const [mode, setMode] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const signup = /cadastr/i.test(label)

  useEffect(() => {
    let active = true

    const setup = async () => {
      try {
        await loadGoogleIdentity()
        const nonce = await createNonce()
        if (!active || !holder.current) return

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          context: signup ? 'signup' : 'signin',
          ux_mode: 'popup',
          itp_support: true,
          callback: async response => {
            setBusy(true)
            try {
              await loginWithGoogleIdToken(response.credential, nonce.raw)
            } catch (error) {
              onError?.(error.message)
              setBusy(false)
              setAttempt(value => value + 1)
            }
          },
        })

        holder.current.innerHTML = ''
        window.google.accounts.id.renderButton(holder.current, {
          type: 'standard',
          // Botão branco nos dois temas: o preto some no cartão escuro.
          theme: 'outline',
          size: 'large',
          text: signup ? 'signup_with' : 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          locale: 'pt-BR',
          width: Math.min(400, Math.max(200, holder.current.offsetWidth)),
        })
        setMode('gis')
      } catch {
        if (active) setMode('fallback')
      }
    }

    setup()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  if (mode === 'fallback') {
    return <RedirectGoogleButton label={label} onError={onError} />
  }

  return (
    <div className="relative flex min-h-12 w-full items-center justify-center">
      {/* color-scheme claro: com o site no modo escuro, o navegador pinta um
          fundo branco atrás do quadro do Google se os esquemas não baterem. */}
      <div
        ref={holder}
        style={{ colorScheme: 'light' }}
        className={`flex w-full justify-center ${busy ? 'invisible' : ''}`}
      />
      {(mode === 'loading' || busy) && (
        <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {busy ? 'Entrando...' : 'Carregando Google...'}
        </div>
      )}
    </div>
  )
}

export function OrDivider() {
  return <div className="my-5 flex items-center gap-3 text-sm text-gray-500"><span className="flex-1 h-px bg-gray-200" />ou<span className="flex-1 h-px bg-gray-200" /></div>
}
