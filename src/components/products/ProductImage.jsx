import React, { useEffect, useRef, useState } from 'react'
import { Fish } from 'lucide-react'
import { fallbackImage } from '@/api/data'

// Retorna a foto real enviada pelo vendedor, se existir.
// A imagem padrão antiga (um mergulhador, sem relação com o produto e sem
// crédito) não é exibida: no lugar dela aparece um aviso honesto.
export function realProductImage(product) {
  const first = product?.images?.[0] || product?.image_url || product?.product_image
  if (!first || first === fallbackImage) return null
  return first
}

/*
  compact: só o ícone (miniaturas pequenas).
  responsive: só o ícone no celular, ícone + texto a partir de 640px.
*/
export function ImagePlaceholder({ compact = false, responsive = false, className = '' }) {
  const label = 'Vendedor ainda não enviou foto'
  const labelClass = compact
    ? 'sr-only'
    : responsive
      ? 'sr-only sm:not-sr-only sm:px-3 sm:text-center sm:text-sm sm:font-medium'
      : 'px-3 text-center text-sm font-medium'

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-navy-50 text-navy-600 ${className}`}
    >
      <Fish
        className={compact || responsive ? 'h-7 w-7 sm:h-9 sm:w-9' : 'h-10 w-10'}
        aria-hidden="true"
        strokeWidth={1.5}
      />
      <span className={labelClass}>{label}</span>
    </div>
  )
}

export default function ProductImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  compact = false,
  responsive = false,
  loading = 'lazy',
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const imgRef = useRef(null)
  const usable = src && src !== fallbackImage && !failed

  useEffect(() => {
    setFailed(false)
    setLoaded(false)
  }, [src])

  // Imagens que já estavam em cache podem terminar antes do onLoad ser ligado.
  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [src, usable])

  return (
    <div
      className={`relative overflow-hidden ${usable && !loaded ? 'quex-skeleton' : 'bg-gray-100'} ${className}`}
    >
      {usable ? (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          data-loaded={loaded}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`quex-img-fade h-full w-full object-cover ${imgClassName}`}
        />
      ) : (
        <ImagePlaceholder compact={compact} responsive={responsive} />
      )}
    </div>
  )
}
