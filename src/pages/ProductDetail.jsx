import React, {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  ArrowLeft,
  Fish,
  Flag,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Store,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  addToCart,
  getProduct,
} from '@/api/data'
import LoadingFish from '@/components/LoadingFish'
import ProductGallery from '@/components/products/ProductGallery'
import { realProductImage } from '@/components/products/ProductImage'
import ReportModal from '@/components/ReportModal'
import { Button } from '@/components/ui'
import { useAuth } from '@/lib/AuthContext'
import { amountWithUnit, formatBRL, quantityLabel, unitPhrase } from '@/lib/format'
import { catchTitle, goodUntilPhrase, todayISO } from '@/lib/catches'

export default function ProductDetail({ aside = null }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(1)
  const [lotId, setLotId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const buyPanelRef = useRef(null)

  // No celular, o botão flutuante "Ajuda" sai da frente enquanto o bloco
  // de compra está visível, para nunca cobrir "Adicionar ao carrinho".
  useEffect(() => {
    const panel = buyPanelRef.current
    const root = document.documentElement
    if (!panel || typeof IntersectionObserver === 'undefined') return undefined

    // Observa só a faixa de 96px no pé da tela, onde o botão "Ajuda" fica:
    // ele só sai quando o bloco de compra passa por baixo dele.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) root.dataset.helpLauncher = 'hidden'
      else delete root.dataset.helpLauncher
    }, {
      rootMargin: `-${Math.max(0, window.innerHeight - 96)}px 0px 0px 0px`,
    })
    observer.observe(panel)

    return () => {
      observer.disconnect()
      delete root.dataset.helpLauncher
    }
  }, [product])

  useEffect(() => {
    setLoading(true)

    getProduct(id)
      .then(found => {
        setProduct(found)
        // Começa na pesca mais recente; o comprador pode trocar.
        const freshest = (found?.catches || []).find(item => item.available)
        setLotId(freshest ? freshest.id : null)
        setQty(1)
      })
      .catch(error => toast.error(error.message))
      .finally(() => setLoading(false))
  }, [id])

  const add = async () => {
    // Visitante: vai para o login e volta para este produto depois.
    if (!user) {
      toast('Entre ou crie uma conta para comprar.')
      return navigate('/login', { state: { from: location } })
    }

    if (user?.role !== 'buyer') {
      return toast.error('Somente compradores podem adicionar itens ao carrinho.')
    }

    setAdding(true)

    try {
      await addToCart(user, product, qty, lotId)
      toast.success('Adicionado ao carrinho!')
      navigate('/cart')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setAdding(false)
    }
  }

  const goBack = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/marketplace')
  }

  if (loading) {
    return (
      <div className="flex justify-center py-32">
        <LoadingFish size="lg" label="Carregando anúncio…" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Fish className="mx-auto mb-4 h-12 w-12 text-navy-300" aria-hidden="true" />
        <h1 className="font-heading text-2xl font-bold text-brand">
          Produto não encontrado
        </h1>
        <p className="mt-2 text-gray-500">
          O anúncio pode ter sido removido ou o endereço está incorreto.
        </p>
        <Button variant="outline" onClick={() => navigate('/marketplace')} className="mt-6">
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
          Ver todos os produtos
        </Button>
      </div>
    )
  }

  const today = todayISO()
  const catches = (product.catches || []).filter(item => item.available)
  const selectedCatch = catches.find(item => item.id === lotId) || null
  // Com pescas, o limite é o que resta da pesca escolhida.
  const stock = catches.length
    ? Number(selectedCatch?.quantity || 0)
    : Number(product.quantity)
  const totalStock = Number(product.quantity)
  const inStock = stock > 0
  const isBuyer = user?.role === 'buyer'
  const canReport = user?.id != null && Number(user.id) !== Number(product.seller_id)
  const currentPrice = Number(product.effective_price ?? product.price)
  const total = currentPrice * qty
  const traits = [
    product.has_bones ? 'Com espinha' : 'Sem espinha',
    product.water_type === 'salgada' ? 'Água salgada' : 'Água doce',
    product.for_sushi && 'Para sushi',
  ].filter(Boolean)
  const images = product.images?.length
    ? product.images
    : realProductImage(product)
      ? [realProductImage(product)]
      : []

  const stepper =
    'quex-press flex h-12 w-12 items-center justify-center text-brand hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-35'

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8 lg:px-8">
        <button
          type="button"
          onClick={goBack}
          className="mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-3 text-[0.9375rem] font-medium text-gray-600 hover:text-brand"
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          Voltar
        </button>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          <ProductGallery images={images} alt={product.name} />

          <div>
            <div className="flex items-start justify-between gap-4">
              <h1 className="font-heading text-[1.875rem] font-bold leading-tight text-brand md:text-[2.25rem]">
                {product.name}
              </h1>

              {canReport && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setReportOpen(true)}
                  className="min-h-11 shrink-0 text-red-700 hover:bg-red-50"
                >
                  <Flag className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Denunciar
                </Button>
              )}
            </div>

            <div className="mt-3 space-y-1 text-[0.9375rem] text-gray-600">
              <p className="flex items-center gap-2">
                <Fish className="h-[18px] w-[18px] shrink-0 text-gray-400" aria-hidden="true" />
                <span>
                  {product.species && (
                    <strong className="font-semibold text-brand">{product.species}</strong>
                  )}
                  {product.species && ' · '}
                  {traits.join(' · ')}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Store className="h-[18px] w-[18px] shrink-0 text-gray-400" aria-hidden="true" />
                <span>
                  Vendido por{' '}
                  <Link to={`/sellers/${product.seller_id}`} className="font-semibold text-brand underline-offset-2 hover:underline">
                    {product.seller_name}
                  </Link>
                </span>
              </p>
              {product.seller_location && (
                <p className="flex items-center gap-2">
                  <MapPin className="h-[18px] w-[18px] shrink-0 text-gray-400" aria-hidden="true" />
                  {product.seller_location}
                </p>
              )}
            </div>

            <div ref={buyPanelRef} className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              {product.promotion_active ? (
                <div>
                  <p className="flex items-center gap-2 text-gray-500">
                    <span className="sr-only">Preço normal: </span>
                    <span className="line-through">{formatBRL(product.price)}</span>
                    <span className="rounded-md bg-coral-50 px-2 py-0.5 text-sm font-bold text-coral-700">
                      -{product.discount_percent}%
                    </span>
                  </p>
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                    <span className="sr-only">Preço com desconto: </span>
                    <span className="text-[2.25rem] font-bold leading-none tracking-tight text-coral-700 tabular-nums">
                      {formatBRL(currentPrice)}
                    </span>
                    <span className="text-base text-gray-500">{unitPhrase(product.unit)}</span>
                  </p>
                  {product.promotion_expires_at && (
                    <p className="mt-2 text-sm text-gray-500">
                      Promoção válida até{' '}
                      {new Intl.DateTimeFormat('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      }).format(new Date(product.promotion_expires_at))}
                      .
                    </p>
                  )}
                </div>
              ) : (
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[2.25rem] font-bold leading-none tracking-tight text-brand tabular-nums">
                    {formatBRL(product.price)}
                  </span>
                  <span className="text-base text-gray-500">{unitPhrase(product.unit)}</span>
                </p>
              )}

              <p className={`mt-3 text-[0.9375rem] font-medium ${totalStock > 0 ? 'text-green-700' : 'text-red-700'}`}>
                {totalStock > 0
                  ? catches.length > 1
                    ? `${amountWithUnit(totalStock, product.unit)} à venda em ${catches.length} pescas`
                    : `${amountWithUnit(totalStock, product.unit)} à venda`
                  : 'Sem pesca à venda no momento'}
              </p>

              {aside && <div className="mt-4 border-t border-gray-100 pt-4">{aside}</div>}

              {catches.length > 0 && (
                <div className="mt-5 border-t border-gray-100 pt-5">
                <fieldset>
                  <legend className="mb-2 text-[0.9375rem] font-medium text-gray-700">
                    Escolha a pesca
                  </legend>
                  <div className="grid gap-2">
                    {catches.map(item => {
                      const selected = item.id === lotId
                      return (
                        <label
                          key={item.id}
                          className={`quex-press flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 ${
                            selected
                              ? 'border-navy-500 bg-navy-50 ring-2 ring-navy-500/25'
                              : 'border-line bg-surface hover:border-navy-300'
                          }`}
                        >
                          <input
                            type="radio"
                            name="pesca"
                            value={item.id}
                            checked={selected}
                            onChange={() => {
                              setLotId(item.id)
                              setQty(value => Math.max(1, Math.min(value, item.quantity)))
                            }}
                            className="h-5 w-5 shrink-0 accent-navy-500"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold text-brand">
                              {catchTitle(item.caught_on, today)}
                            </span>
                            <span className="block text-sm text-gray-600">
                              {amountWithUnit(item.quantity, product.unit)} · {goodUntilPhrase(item.good_until, today)}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
                </div>
              )}

              {(isBuyer || !user) && (
                <div className="mt-5 border-t border-gray-100 pt-5">
                  <p id="rotulo-quantidade" className="mb-2 text-[0.9375rem] font-medium text-gray-700">
                    {quantityLabel(product.unit)}
                  </p>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                    <div
                      role="group"
                      aria-labelledby="rotulo-quantidade"
                      className="inline-flex w-fit items-center overflow-hidden rounded-[10px] border border-gray-300 bg-white"
                    >
                      <button
                        type="button"
                        disabled={qty <= 1}
                        onClick={() => setQty(value => Math.max(1, value - 1))}
                        className={stepper}
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="h-5 w-5" aria-hidden="true" />
                      </button>

                      <output aria-live="polite" className="w-12 text-center text-lg font-semibold tabular-nums text-brand">
                        {qty}
                      </output>

                      <button
                        type="button"
                        disabled={qty >= stock}
                        onClick={() => setQty(value => Math.min(stock, value + 1))}
                        className={stepper}
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={add}
                      disabled={!inStock || adding}
                      className="btn-accent inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[10px] px-5 text-base"
                    >
                      <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                      {adding ? 'Adicionando…' : 'Adicionar ao carrinho'}
                    </button>
                  </div>

                  {inStock && (
                    <p className="mt-3 text-[0.9375rem] text-gray-600">
                      Total:{' '}
                      <strong className="font-semibold text-brand tabular-nums">{formatBRL(total)}</strong>
                      <span className="text-gray-500"> · o frete é calculado no pagamento</span>
                    </p>
                  )}
                </div>
              )}

              {!user && (
                <p className="mt-3 text-[0.9375rem] text-gray-600">
                  Para comprar, você entra na sua conta.{' '}
                  <Link to="/register" className="font-semibold text-brand underline">
                    Criar conta
                  </Link>
                </p>
              )}

              {user && !isBuyer && (
                <p className="mt-5 border-t border-gray-100 pt-5 text-[0.9375rem] text-gray-600">
                  Somente contas de comprador podem adicionar produtos ao carrinho.
                </p>
              )}
            </div>

            <div className="mt-8">
              <h2 className="text-lg font-semibold text-brand">Sobre o produto</h2>
              <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-gray-700">
                {product.description || 'O vendedor ainda não escreveu uma descrição para este anúncio.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        reporterId={user?.id}
        reportedUserId={product.seller_id}
        productId={product.id}
        contextLabel={`Produto: ${product.name}`}
      />
    </>
  )
}
