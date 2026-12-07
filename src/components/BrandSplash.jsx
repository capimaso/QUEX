import React, { useEffect, useRef, useState } from 'react'
import SwimmingFish from '@/components/SwimmingFish'

/*
  Abertura do QUÉX.

  Toca toda vez que o site abre (e de novo ao entrar com e-mail e senha):
  - Enquanto o app carrega: o peixe nada sozinho no centro da tela (branca,
    ou escura no modo escuro, com "Qué" na versão branca).
  - Depois: o peixe nada até o lugar dele no logotipo e "Qué" sai de trás
    da cauda. A tela então some num fade lento e mostra a página.
  - Toca inteira mesmo com redução de movimento do sistema (decisão de
    produto: é curta e só acontece ao abrir o site).

  Medidas tiradas da arte original (2140 x 587 px, recorte do logotipo):
  "Qué" ocupa 65% da largura; o peixe começa em 65,14%, com 34,86% de
  largura, 20,78% do topo e 68,82% de altura.
*/

const PENDING_KEY = 'quex:splash-pendente'
const listeners = new Set()

const REVEAL_MS = 1270 // 120 ms de respiro + 1150 ms de nado
const HOLD_MS = 700
const FADE_MS = 1000 // igual à transição de .quex-splash em src/modulo9.css

function clearPending() {
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
    /* sessionStorage indisponível: nada a limpar */
  }
}

// Login com Google sai do site e volta: a abertura já toca em toda carga,
// então só limpamos a marca quando ela toca.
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

export default function BrandSplash({ loading }) {
  const [phase, setPhase] = useState('loading')
  const timers = useRef([])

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

    // A revelação usa keyframes: parte sempre do peixe no centro.
    setPhase('reveal')
    schedule(() => setPhase('fade'), REVEAL_MS + HOLD_MS)
    schedule(() => setPhase('done'), REVEAL_MS + HOLD_MS + FADE_MS)
  }

  // Fim do carregamento inicial: toda entrada no site toca a abertura.
  // A limpeza cancela os timers; se o efeito rodar de novo (StrictMode),
  // a abertura recomeça em vez de travar no logotipo.
  useEffect(() => {
    if (loading) return undefined
    runReveal()
    return clearTimers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  // Login com e-mail e senha, já com o app carregado.
  useEffect(() => {
    const listener = () => runReveal()
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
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
          <span className="quex-splash-que-inner">
            <picture className="quex-splash-que-light">
              <source srcSet="/assets/images/brand/logo-que.webp" type="image/webp" />
              <img src="/assets/images/brand/logo-que.png" alt="" width="711" height="300" draggable="false" />
            </picture>
            <picture className="quex-splash-que-dark">
              <source srcSet="/assets/images/brand/logo-que-branca.webp" type="image/webp" />
              <img src="/assets/images/brand/logo-que-branca.png" alt="" width="711" height="300" draggable="false" />
            </picture>
          </span>
        </div>

        <div className="quex-splash-fish">
          <SwimmingFish className="h-full w-full" filled />
        </div>
      </div>
    </div>
  )
}
