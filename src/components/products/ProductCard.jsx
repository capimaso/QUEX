import React from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Store } from 'lucide-react'
import { Skeleton } from '@/components/ui'
import ProductImage, { realProductImage } from '@/components/products/ProductImage'
import { formatBRL, unitPhrase } from '@/lib/format'
import { caughtPhrase } from '@/lib/catches'

/*
  Card de produto.
  Celular: linha horizontal (foto à esquerda), mais produtos por tela.
  A partir de 640px: card vertical com foto em 4:3.
  Hierarquia: foto → nome → preço + unidade → vendedor e cidade.
*/
export default function ProductCard({
  product,
  className = '',
}) {
  const currentPrice = Number(product.effective_price ?? product.price)
  const outOfStock = Number(product.quantity) <= 0
  const traits = [
    product.has_bones ? 'Com espinha' : 'Sem espinha',
    product.water_type === 'salgada' ? 'Água salgada' : 'Água doce',
    product.for_sushi && 'Para sushi',
  ].filter(Boolean)

  return (
    <Link
      to={`/product/${product.id}`}
      className={`quex-product-card group flex gap-3.5 overflow-hidden rounded-2xl bg-white p-3 sm:flex-col sm:gap-0 sm:p-0 ${className}`}
    >
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl sm:aspect-[4/3] sm:h-auto sm:w-full sm:rounded-none">
        <ProductImage
          src={realProductImage(product)}
          alt={product.name}
          responsive
          className="h-full w-full"
          imgClassName="quex-card-image"
        />

        {outOfStock && (
          <div className="quex-stock-overlay absolute inset-0 flex items-center justify-center">
            <span className="quex-stock-badge rounded-md px-2.5 py-1 text-sm font-semibold">
              Sem estoque
            </span>
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5 sm:left-3 sm:top-3">
          {product.species && (
            <span className="hidden rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-[#0D1273] shadow-sm sm:inline-flex">
              {product.species}
            </span>
          )}

          {product.promotion_active && (
            <span className="inline-flex rounded-md bg-coral-700 px-1.5 py-0.5 text-xs font-bold text-white sm:px-2 sm:py-1">
              -{product.discount_percent}%
            </span>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col sm:p-4">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-brand transition-colors duration-fast group-hover:text-navy-600">
          {product.name}
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          {product.species && (
            <span className="sm:hidden">{product.species} · </span>
          )}
          {traits.join(' · ')}
        </p>

        <div className="mt-2 sm:mt-3">
          {product.promotion_active && (
            <p className="text-sm text-gray-500">
              <span className="sr-only">De </span>
              <span className="line-through">{formatBRL(product.price)}</span>
              <span className="sr-only"> por</span>
            </p>
          )}

          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span
              className={`text-xl font-bold tabular-nums tracking-tight ${
                product.promotion_active ? 'text-coral-700' : 'text-brand'
              }`}
            >
              {formatBRL(currentPrice)}
            </span>
            <span className="text-sm text-gray-500">
              {unitPhrase(product.unit)}
            </span>
          </p>
          {!outOfStock && product.freshest_catch && (
            <p className="mt-1 text-sm font-medium text-green-700">
              {caughtPhrase(product.freshest_catch)}
            </p>
          )}
        </div>

        <div className="mt-auto pt-2.5 sm:mt-3 sm:border-t sm:border-gray-100 sm:pt-3">
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-gray-600">
            <Store className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
            <span className="truncate">{product.seller_name}</span>
          </p>
          {product.seller_location && (
            <p className="mt-0.5 hidden min-w-0 items-center gap-1.5 text-sm text-gray-500 sm:flex">
              <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              <span className="truncate">
                {product.seller_location}
                {product.distance_km != null && ` · até ${product.distance_km} km`}
              </span>
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex gap-3.5 rounded-2xl border border-gray-200 bg-white p-3 sm:flex-col sm:gap-0 sm:p-0">
      <Skeleton className="h-28 w-28 shrink-0 rounded-xl sm:aspect-[4/3] sm:h-auto sm:w-full sm:rounded-none" />
      <div className="flex-1 space-y-2.5 sm:p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-6 w-2/5" />
        <Skeleton className="h-3.5 w-3/5" />
      </div>
    </div>
  )
}
