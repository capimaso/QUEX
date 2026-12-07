import React from 'react'

const BASE = '/assets/images/brand'

/*
  Peixe do logotipo nadando, em duas peças (cauda e corpo) recortadas da
  arte original. O corpo sobe e desce girando em torno do meio do corpo, e
  o nariz aponta para onde ele vai: para cima ao subir, para baixo ao
  descer. A cauda abana a partir da junção com o corpo.
  Movimento em src/modulo9.css (.quex-fish*); parado com reduced-motion.
*/
export default function SwimmingFish({ className = '' }) {
  return (
    <span className={`quex-fish ${className}`} aria-hidden="true">
      <span className="quex-fish-heave">
        <span className="quex-fish-pitch">
          <picture className="quex-fish-tail">
            <source srcSet={`${BASE}/peixe-cauda.webp`} type="image/webp" />
            <img src={`${BASE}/peixe-cauda.png`} alt="" width="127" height="240" decoding="async" draggable="false" />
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
