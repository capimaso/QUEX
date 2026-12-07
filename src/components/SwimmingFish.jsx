import React from 'react'

const BASE = '/assets/images/brand'

/*
  Peixe do logotipo nadando, em duas peças (cauda e corpo) recortadas da
  arte original. O corpo sobe e desce girando em torno do meio do corpo, e
  o nariz aponta para onde ele vai: para cima ao subir, para baixo ao
  descer. A cauda abana em torno do cruzamento do "X" e passa por baixo do corpo,
  então a junção fica sempre preenchida.
  Movimento em src/modulo9.css (.quex-fish*). É indicador de carregamento,
  então continua nadando mesmo com reduced-motion.
*/
export default function SwimmingFish({ className = '' }) {
  return (
    <span className={`quex-fish ${className}`} aria-hidden="true">
      <span className="quex-fish-heave">
        <span className="quex-fish-pitch">
          <picture className="quex-fish-tail">
            <source srcSet={`${BASE}/peixe-cauda-junta.webp`} type="image/webp" />
            <img src={`${BASE}/peixe-cauda-junta.png`} alt="" width="145" height="240" decoding="async" draggable="false" />
          </picture>
          <picture className="quex-fish-body">
            <source srcSet={`${BASE}/peixe-corpo.webp`} type="image/webp" />
            <img src={`${BASE}/peixe-corpo.png`} alt="" width="316" height="240" decoding="async" draggable="false" />
          </picture>
        </span>
      </span>
    </span>
  )
}
