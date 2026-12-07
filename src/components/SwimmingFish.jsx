import React from 'react'

const BASE = '/assets/images/brand'

/*
  Peixe do logotipo nadando, em duas peças (cauda e corpo) recortadas da
  arte original. O corpo sobe e desce girando em torno do meio do corpo, e
  o nariz aponta para onde ele vai: para cima ao subir, para baixo ao
  descer. A cauda abana em torno do cruzamento do "X": ela leva junto um
  círculo do cruzamento, que fica igual ao girar no próprio centro e passa
  por baixo do corpo, então a junção não abre vão nem cria pontas.
  Movimento em src/modulo9.css (.quex-fish*). É indicador de carregamento,
  então continua nadando mesmo com reduced-motion.

  filled: preenche o interior do peixe com --fish-fill (a cor do fundo),
  para o que estiver atrás dele ficar escondido (abertura: "Qué" sai de
  trás da cauda).
*/
export default function SwimmingFish({ className = '', filled = false }) {
  return (
    <span className={`quex-fish ${className}`} aria-hidden="true">
      <span className="quex-fish-heave">
        <span className="quex-fish-pitch">
          <span className="quex-fish-tail">
            {filled && <span className="quex-fish-fill quex-fish-fill-tail" />}
            <picture>
              <source srcSet={`${BASE}/peixe-cauda-encaixe.webp`} type="image/webp" />
              <img src={`${BASE}/peixe-cauda-encaixe.png`} alt="" width="148" height="240" decoding="async" draggable="false" />
            </picture>
          </span>
          <span className="quex-fish-body">
            {filled && <span className="quex-fish-fill quex-fish-fill-body" />}
            <picture>
              <source srcSet={`${BASE}/peixe-corpo.webp`} type="image/webp" />
              <img src={`${BASE}/peixe-corpo.png`} alt="" width="316" height="240" decoding="async" draggable="false" />
            </picture>
          </span>
        </span>
      </span>
    </span>
  )
}
