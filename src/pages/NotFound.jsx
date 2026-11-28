import React from 'react'
import { Link } from 'react-router-dom'
import { Fish } from 'lucide-react'
import BrandMark from '@/components/BrandMark'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 sm:px-6">
      <BrandMark />
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="max-w-md text-center">
          <Fish className="mx-auto mb-4 h-12 w-12 text-navy-300" aria-hidden="true" strokeWidth={1.5} />
          <p className="text-sm font-semibold text-gray-500">Erro 404</p>
          <h1 className="mt-1 font-heading text-[2rem] font-bold text-brand">
            Página não encontrada
          </h1>
          <p className="mt-2 text-gray-600">
            O endereço pode estar errado ou a página foi removida.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              to="/"
              className="btn-accent inline-flex min-h-12 items-center justify-center rounded-[10px] px-5"
            >
              Voltar para o início
            </Link>
            <Link
              to="/marketplace"
              className="quex-press inline-flex min-h-12 items-center justify-center rounded-[10px] border border-gray-300 bg-white px-5 font-semibold text-brand hover:bg-navy-50"
            >
              Ver produtos
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
