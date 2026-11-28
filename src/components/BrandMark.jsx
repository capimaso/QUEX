import React from 'react'
import { Link } from 'react-router-dom'
import { Fish } from 'lucide-react'

// Marca QUÉX: selo azul-marinho com peixe + nome em Playfair Display.
// Mesmo desenho do logotipo original, centralizado aqui para não divergir.
export default function BrandMark({
  to = '/',
  size = 'md',
  inverted = false,
  onClick,
  className = '',
}) {
  const tile = size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-[10px]'
  const icon = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'
  const word = size === 'lg' ? 'text-[1.625rem]' : 'text-xl'

  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label="QUÉX — página inicial"
      className={`group inline-flex min-h-11 items-center gap-2.5 rounded-lg ${className}`}
    >
      <span
        className={`flex shrink-0 items-center justify-center ${tile} ${
          inverted ? 'bg-white text-[#0D1273]' : 'bg-[#0D1273] text-white'
        }`}
      >
        <Fish className={icon} aria-hidden="true" />
      </span>
      <span
        translate="no"
        className={`font-heading font-bold leading-none tracking-tight ${word} ${
          inverted ? 'text-white' : 'text-brand'
        }`}
      >
        QUÉX
      </span>
    </Link>
  )
}
