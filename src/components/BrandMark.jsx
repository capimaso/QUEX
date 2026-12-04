import React from 'react'
import { Link } from 'react-router-dom'

// Marca QUÉX: logotipo oficial (public/assets/images/brand).
// A versão branca vale para fundos escuros e para o modo escuro.
const LOGO = '/assets/images/brand/logo-quex'
const LOGO_WHITE = '/assets/images/brand/logo-quex-branca'

function LogoImage({ base, className }) {
  return (
    <picture className={className}>
      <source srcSet={`${base}.webp`} type="image/webp" />
      <img
        src={`${base}.png`}
        alt=""
        aria-hidden="true"
        width="640"
        height="202"
        decoding="async"
        className="block h-full w-auto"
      />
    </picture>
  )
}

export default function BrandMark({
  to = '/',
  size = 'md',
  inverted = false,
  onClick,
  className = '',
}) {
  const height = size === 'lg' ? 'h-11' : 'h-9'

  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label="QUÉX — página inicial"
      className={`group inline-flex min-h-11 items-center rounded-lg ${className}`}
    >
      {inverted ? (
        <LogoImage base={LOGO_WHITE} className={`block ${height}`} />
      ) : (
        <>
          <LogoImage base={LOGO} className={`quex-logo-light block ${height}`} />
          <LogoImage base={LOGO_WHITE} className={`quex-logo-dark hidden ${height}`} />
        </>
      )}
    </Link>
  )
}
