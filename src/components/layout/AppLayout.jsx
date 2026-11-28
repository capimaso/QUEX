import React, { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import NavBar from './NavBar'
import Footer from './Footer'
import LoadingFish from '@/components/LoadingFish'
import { cartCount } from '@/api/data'
import { useAuth } from '@/lib/AuthContext'

export default function AppLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [count, setCount] = useState(0)

  useEffect(() => {
    const tipo = String(user?.tipo || '').toLowerCase()
    const isBuyer =
      tipo === 'comprador' ||
      (user?.role === 'buyer' && !['ceo', 'adm'].includes(tipo))

    if (!user || !isBuyer) {
      setCount(0)
      return
    }

    cartCount()
      .then(setCount)
      .catch(() => setCount(0))
  }, [user])

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <NavBar user={user} cartCount={count} />

      <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
        <Suspense
          fallback={
            <div className="flex justify-center py-32">
              <LoadingFish size="lg" label="Carregando página…" />
            </div>
          }
        >
          <div key={pathname} className="quex-page-in">
            <Outlet
              context={{
                user,
                cartCount: count,
                setCartCount: setCount,
              }}
            />
          </div>
        </Suspense>
      </main>

      <Footer />
    </div>
  )
}
