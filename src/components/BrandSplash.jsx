import React, { useEffect, useRef, useState } from 'react'
import SwimmingFish from '@/components/SwimmingFish'

/*
  Abertura do QUÉX.

  - Enquanto o app carrega: o peixe nada sozinho no centro da tela.
  - Depois de entrar (e-mail e senha ou Google): o peixe nada até o lugar
    dele no logotipo e "Qué" aparece logo atrás da cauda. A tela então
    some num fade e mostra a página inicial.
  - Sem login pendente: o peixe só some num fade curto.

  Medidas tiradas da arte original (2140 x 587 px, recorte do logotipo):
  "Qué" ocupa 65% da largura; o peixe começa em 65,14%, com 34,86% de
  largura, 20,78% do topo e 68,82% de altura.
*/

const PENDING_KEY = 'quex:splash-pendente'
const listeners = new Set()

const REVEAL_MS = 1150
const HOLD_MS = 520
const FADE_MS = 620
const QUICK_FADE_MS = 320

function reducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

function readPending() {
  try {
    return window.sessionStorage.getItem(PENDING_KEY) === '1'
  } catch {
    return false
  }
}

function clearPending() {
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
    /* sessionStorage indisponível: nada a limpar */
  }
}

// Marca que a próxima carga do app deve tocar a abertura (login com Google,
// que sai do site e volta).
export function markLoginSplashPending() {
  try {
    window.sessionStorage.setItem(PENDING_KEY, '1')
  } catch {
    /* sem sessionStorage, a abertura simplesmente não toca */
  }
}

// Toca a abertura agora (login com e-mail e senha, sem recarregar a página).
export function playLoginSplash() {
  markLoginSplashPending()
  listeners.forEach(listener => listener())
}

export default function BrandSplash({ loading, signedIn }) {
  const [phase, setPhase] = useState(() => (loading ? 'loading' : 'done'))
  const timers = useRef([])
  const wasLoading = useRef(loading)

  const schedule = (fn, ms) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const clearTimers = () => {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
  }

  const runReveal = () => {
    clearTimers()
    clearPending()

    if (reducedMotion()) {
      setPhase('static')
      schedule(() => setPhase('fade'), HOLD_MS)
      schedule(() => setPhase('done'), HOLD_MS + FADE_MS)
      return
    }

    // A revelação usa keyframes: parte sempre do peixe no centro.
    setPhase('reveal')
    schedule(() => setPhase('fade'), REVEAL_MS + HOLD_MS)
    schedule(() => setPhase('done'), REVEAL_MS + HOLD_MS + FADE_MS)
  }

  // Fim do carregamento inicial.
  useEffect(() => {
    if (wasLoading.current && !loading) {
      if (signedIn && readPending()) {
        runReveal()
      } else {
        setPhase('quick-fade')
        schedule(() => setPhase('done'), QUICK_FADE_MS)
      }
    }
    wasLoading.current = loading
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, signedIn])

  // Login com e-mail e senha, já com o app carregado.
  useEffect(() => {
    const listener = () => runReveal()
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      clearTimers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'done') return null

  const busy = phase === 'loading'

  return (
    <div
      className="quex-splash"
      data-phase={phase}
      role={busy ? 'status' : undefined}
      aria-live={busy ? 'polite' : undefined}
      aria-hidden={busy ? undefined : 'true'}
    >
      {busy && <span className="sr-only">Preparando o QUÉX…</span>}

      <div className="quex-splash-logo">
        <div className="quex-splash-que">
          <picture className="quex-splash-que-light">
            <source srcSet="/assets/images/brand/logo-que.webp" type="image/webp" />
            <img src="/assets/images/brand/logo-que.png" alt="" width="711" height="300" draggable="false" />
          </picture>
          <picture className="quex-splash-que-dark">
            <source srcSet="/assets/images/brand/logo-que-branca.webp" type="image/webp" />
            <img src="/assets/images/brand/logo-que-branca.png" alt="" width="711" height="300" draggable="false" />
          </picture>
          <span className="quex-splash-cover" />
        </div>

        <div className="quex-splash-fish">
          <SwimmingFish className="h-full w-full" />
        </div>
      </div>
    </div>
  )
}
