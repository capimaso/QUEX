import React from 'react'
import { useParams } from 'react-router-dom'
import ProductQuestions from '@/components/ProductQuestions'
import ProductDetailModule11 from '@/pages/ProductDetailModule11'

// Produto + perguntas. O cabeçalho (com Entrar / Criar conta para visitantes)
// e o rodapé vêm do AppLayout, como nas outras telas abertas.
export default function ProductDetailModule12() {
  const { id } = useParams()

  return (
    <div className="pb-12">
      <ProductDetailModule11 />
      <ProductQuestions productId={id} />
    </div>
  )
}
