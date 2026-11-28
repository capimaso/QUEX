import React, { useEffect, useState } from 'react'
import { Truck } from 'lucide-react'
import { useParams } from 'react-router-dom'
import {
  getPerson,
  getProduct,
} from '@/api/data'
import ProductDetail from '@/pages/ProductDetail'
import { formatBRL } from '@/lib/format'

export default function ProductDetailModule11() {
  const { id } = useParams()
  const [seller, setSeller] = useState(null)

  useEffect(() => {
    let active = true

    getProduct(id)
      .then(product => {
        if (!product?.seller_id) return null
        return getPerson(product.seller_id)
      })
      .then(person => {
        if (active && person) setSeller(person)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [id])

  // A informação de entrega agora fica dentro do bloco de compra,
  // ao lado do preço, onde a pessoa decide.
  const delivery = seller ? (
    <p className="flex items-start gap-2.5 text-[0.9375rem] text-gray-700">
      <Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
      {seller.delivery_available && seller.value_per_km != null
        ? `Entrega: ${formatBRL(seller.value_per_km)} por km`
        : 'Este vendedor trabalha com retirada em mãos'}
    </p>
  ) : null

  return <ProductDetail aside={delivery} />
}
