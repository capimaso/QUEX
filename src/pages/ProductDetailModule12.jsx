import React, { useEffect, useState } from 'react'
import { LogIn } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { cartCount } from '@/api/data'
import BrandMark from '@/components/BrandMark'
import ProductQuestions from '@/components/ProductQuestions'
import Footer from '@/components/layout/Footer'
import NavBar from '@/components/layout/NavBar'
import ProductDetailModule11 from '@/pages/ProductDetailModule11'
import { useAuth } from '@/lib/AuthContext'

function GuestHeader() {
  return (
    <header className="quex-navbar sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandMark to="/login" />

        <div className="flex items-center gap-1.5">
          <Link
            to="/register"
            className="quex-press hidden min-h-11 items-center rounded-[10px] px-3 text-[0.9375rem] font-semibold text-brand hover:bg-navy-50 sm:inline-flex"
          >
            Criar conta
          </Link>
          <Link
            to="/login"
            className="quex-press inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#0D1273] px-4 text-[0.9375rem] font-semibold text-white hover:bg-navy-700"
          >
            <LogIn className="h-[18px] w-[18px]" aria-hidden="true" />
            Entrar
          </Link>
        </div>
      </div>
    </header>
  )
}

export default function ProductDetailModule12() {
  const { id } = useParams()
  const { user } = useAuth()
  const [count, setCount] = useState(0)

  useEffect(() => {
    const isBuyer =
      user?.role === 'buyer' ||
      String(user?.tipo || '').toLowerCase() === 'comprador'

    if (!user || !isBuyer) {
      setCount(0)
      return
    }

    cartCount()
      .then(setCount)
      .catch(() => setCount(0))
  }, [user?.id, user?.role, user?.tipo])

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      {user ? (
        <NavBar
          user={user}
          cartCount={count}
        />
      ) : (
        <GuestHeader />
      )}

      <main id="conteudo" tabIndex={-1} className="flex-1 pb-12 outline-none">
        <ProductDetailModule11 />
        <ProductQuestions productId={id} />
      </main>

      <Footer />
    </div>
  )
}
