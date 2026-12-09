import React from 'react'
import { Link } from 'react-router-dom'
import BrandMark from '@/components/BrandMark'

const link =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-md text-[0.9375rem] text-gray-600 transition-colors duration-fast hover:text-brand hover:underline'

export default function Footer() {
  return (
    <footer className="quex-footer border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pb-8 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-sm space-y-2">
            <BrandMark />
            <p className="text-[0.9375rem] text-gray-500">
              Pescado de vendedores locais, com preço claro e direto de quem vende.
            </p>
          </div>

          <nav aria-label="Rodapé" className="grid grid-cols-2 gap-x-8 sm:flex sm:flex-wrap sm:gap-x-6">
            <Link to="/marketplace" className={link}>Produtos</Link>
            <Link to="/sellers" className={link}>Vendedores</Link>
            <Link to="/privacy" className={link}>Política de Privacidade</Link>
            <Link to="/terms" className={link}>Termos de Uso</Link>
            <Link to="/refund" className={link}>Política de Reembolso</Link>
          </nav>
        </div>

        <p className="mt-6 border-t border-gray-100 pt-5 text-sm text-gray-500">
          © Cerne. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  )
}
