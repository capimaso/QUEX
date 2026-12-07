import React, {
  useEffect,
  useState,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Fish,
  Search,
} from 'lucide-react'
import ProductCard, { ProductCardSkeleton } from '@/components/products/ProductCard'
import ParallaxHero from '@/components/ParallaxHero'
import { listProducts } from '@/api/data'
import { useAuth } from '@/lib/AuthContext'

const STEPS = [
  {
    title: 'Escolha o pescado',
    desc: 'Veja a foto, o preço por kg, unidade ou dúzia e quem está vendendo.',
  },
  {
    title: 'Coloque no carrinho',
    desc: 'Escolha a quantidade e confira o valor total antes de pagar.',
  },
  {
    title: 'Pague e receba',
    desc: 'Pague com Pix ou cartão. Receba em casa ou retire com o vendedor.',
  },
]

export default function Home() {
  const navigate = useNavigate()
  const { capabilities } = useAuth()
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let active = true

    listProducts()
      .then(products => {
        if (active) setFeatured(products)
      })
      .catch(error => {
        console.error('[QUÉX] Não foi possível carregar os destaques:', error)
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const submitSearch = event => {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/marketplace?busca=${encodeURIComponent(term)}` : '/marketplace')
  }

  return (
    <div>
      <ParallaxHero>
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-9 sm:px-6 md:pb-20 md:pt-16 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="font-heading text-[2rem] font-bold leading-[1.08] tracking-[-0.01em] sm:text-5xl md:text-[3.5rem]">
              Compre pescado fresco
              <span className="block text-quex-orange">direto do pescador</span>
            </h1>

            <p className="mt-3 max-w-lg text-base leading-relaxed text-white/90 sm:mt-4 md:text-lg">
              O QUÉX conecta você a pescadores artesanais locais.
              <span className="hidden sm:inline">
                {' '}Encontre peixes e iguarias frescas com preços transparentes e
                sem intermediários desnecessários.
              </span>
            </p>

            <form onSubmit={submitSearch} role="search" className="mt-6 max-w-xl sm:mt-7">
              <label htmlFor="home-busca" className="mb-2 block text-[0.9375rem] font-medium text-white">
                O que você procura?
              </label>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500"
                  />
                  <input
                    id="home-busca"
                    type="search"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    name="busca"
                    autoComplete="off"
                    placeholder="Ex.: tilápia, camarão…"
                    enterKeyHint="search"
                    className="h-12 w-full rounded-[10px] border-0 bg-surface pl-11 pr-4 text-base text-ink shadow-md outline-none placeholder:text-ink-subtle focus:ring-4 focus:ring-quex-orange/60"
                  />
                </div>
                <button type="submit" className="btn-accent inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-base sm:px-6">
                  Buscar
                </button>
              </div>
            </form>

            <Link
              to="/marketplace"
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-md text-[0.9375rem] font-semibold text-white underline-offset-4 hover:underline sm:mt-5"
            >
              Ver todos os produtos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </ParallaxHero>

      <section aria-labelledby="destaques" className="py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div>
              <h2 id="destaques" className="font-heading text-2xl font-bold text-brand md:text-[2rem]">
                Pescado fresco hoje
              </h2>
              <p className="mt-1 text-gray-500">
                Confira os anúncios dos vendedores.
              </p>
            </div>

            <Link
              to="/marketplace"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-[0.9375rem] font-semibold text-brand hover:underline"
            >
              Ver todos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3" aria-busy="true" aria-label="Carregando pescados">
              {Array.from({ length: 3 }, (_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
              <Fish className="mx-auto mb-3 h-10 w-10 text-navy-300" aria-hidden="true" />
              <p className="text-lg font-semibold text-brand">
                {failed ? 'Não conseguimos carregar os produtos agora' : 'Nenhum produto anunciado ainda'}
              </p>
              <p className="mt-1 text-gray-500">
                {failed
                  ? 'Confira sua internet e recarregue a página.'
                  : capabilities?.canSell
                    ? 'Que tal anunciar o primeiro? Use o Painel do vendedor.'
                    : 'Volte mais tarde para ver as novidades.'}
              </p>
              {capabilities?.canSell && !failed && (
                <Link
                  to="/seller/dashboard"
                  className="mt-5 inline-flex min-h-11 items-center rounded-[10px] bg-[#0D1273] px-4 font-semibold text-white hover:bg-navy-700"
                >
                  Abrir Painel do vendedor
                </Link>
              )}
            </div>
          ) : (
            <div className="quex-stagger grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {(() => {
                const shown = featured.slice(0, 6)
                const n = shown.length
                // Quantos cabem em linhas completas em cada grade.
                const fitSm = n >= 2 ? n - (n % 2) : n
                const fitLg = n >= 3 ? n - (n % 3) : n
                return shown.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    className={`${index >= fitSm ? 'sm:max-lg:hidden' : ''} ${index >= fitLg ? 'lg:hidden' : ''}`}
                  />
                ))
              })()}
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="como-comprar" className="border-t border-gray-200 bg-white py-12 md:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="como-comprar" className="font-heading text-2xl font-bold text-brand md:text-[1.75rem]">
            Como comprar no QUÉX
          </h2>

          <ol className="mt-6 grid gap-6 lg:grid-cols-3 lg:gap-0 lg:divide-x lg:divide-gray-200">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 lg:px-8 lg:first:pl-0 lg:last:pr-0">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-base font-bold tabular-nums text-brand"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-brand">
                    <span className="sr-only">Passo {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-1 text-gray-600">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-8 text-gray-600">
            Ficou com alguma dúvida? Toque no botão{' '}
            <strong className="font-semibold text-brand">Ajuda</strong>, no canto da
            tela, e fale com a equipe QUÉX.
          </p>
        </div>
      </section>
    </div>
  )
}
