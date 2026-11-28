import React, { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ProductImage from '@/components/products/ProductImage'

// Foto grande + miniaturas. Sem fotos, mostra um aviso honesto
// (nenhuma imagem genérica no lugar da foto do vendedor).
export default function ProductGallery({ images, alt }) {
  const list = images?.length ? images : []
  const key = list.join('|')
  const [index, setIndex] = useState(0)
  useEffect(() => { setIndex(0) }, [key])
  const current = Math.min(index, Math.max(0, list.length - 1))
  const go = delta => setIndex(i => (i + delta + list.length) % list.length)

  const arrow =
    'quex-press absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-brand shadow-md hover:bg-white'

  return (
    <div>
      <div className="relative">
        <ProductImage
          key={list[current] || 'vazio'}
          src={list[current]}
          alt={list.length > 1 ? `${alt} — foto ${current + 1} de ${list.length}` : alt}
          loading="eager"
          className="aspect-[4/3] rounded-2xl"
        />
        {list.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className={`${arrow} left-3`}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className={`${arrow} right-3`}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span aria-hidden="true" className="absolute bottom-3 right-3 rounded-md bg-gray-900/70 px-2.5 py-1 text-sm font-medium tabular-nums text-white">
              {current + 1}/{list.length}
            </span>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {list.map((src, i) => (
            <button
              key={`${i}-${src}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ver foto ${i + 1} de ${list.length}`}
              aria-current={i === current}
              className={`h-16 w-20 flex-shrink-0 overflow-hidden rounded-lg border-2 transition-[border-color,opacity] duration-fast ${
                i === current ? 'border-[#0D1273]' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
