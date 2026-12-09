import React, {
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Banknote,
  CreditCard,
  MapPin,
  PackageCheck,
  Receipt,
  Store,
  Truck,
  WalletCards,
} from 'lucide-react'
import {
  Link,
  Navigate,
  useNavigate,
} from 'react-router-dom'
import toast from 'react-hot-toast'
import { listCart } from '@/api/data'
import {
  calculateShipping,
  createCheckout,
  getCheckoutQuote,
} from '@/api/commerce'
import LoadingFish from '@/components/LoadingFish'
import {
  Badge,
  Button,
} from '@/components/ui'
import { useAuth } from '@/lib/AuthContext'
import {
  cashUnavailableReason,
  PAYMENT_METHODS,
} from '@/lib/payment'
import { shortDate } from '@/lib/catches'

const PAYMENT_ICONS = {
  pix: WalletCards,
  cartao: CreditCard,
  boleto: Receipt,
  dinheiro: Banknote,
}

const money = value =>
  Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

export default function CheckoutModule11() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [cart, setCart] = useState({
    items: [],
    cart: { total: 0 },
  })
  const [quote, setQuote] = useState(null)
  const [shippingRows, setShippingRows] = useState([])
  const [deliveryMethods, setDeliveryMethods] = useState({})
  // RF07: nenhuma forma vem marcada; a pessoa precisa escolher.
  const [paymentMethod, setPaymentMethod] = useState('')
  const [loading, setLoading] = useState(true)
  const [finishing, setFinishing] = useState(false)
  const [addressProblem, setAddressProblem] = useState('')

  useEffect(() => {
    if (!user || user.role !== 'buyer') return

    let active = true
    setLoading(true)
    setAddressProblem('')

    Promise.all([
      listCart(),
      getCheckoutQuote(),
    ])
      .then(async ([cartData, quoteData]) => {
        if (!active) return

        setCart(cartData)
        setQuote(quoteData)

        const sellerIds = [
          ...new Set(
            (cartData.items || [])
              .map(item => Number(item.seller_id))
              .filter(Boolean)
          ),
        ]

        const initialMethods = Object.fromEntries(
          sellerIds.map(id => [id, 'retirada'])
        )

        setDeliveryMethods(initialMethods)

        if (!sellerIds.length) {
          setShippingRows([])
          return
        }

        try {
          const shipping = await calculateShipping(sellerIds)

          if (!active) return
          setShippingRows(shipping.fretes || [])
        } catch (error) {
          if (!active) return

          setShippingRows([])
          setAddressProblem(
            error.message ||
              'Não foi possível calcular as opções de entrega.'
          )
        }
      })
      .catch(error => {
        if (active) {
          toast.error(
            error.message ||
              'Não foi possível preparar o checkout.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id, user?.role])

  const groups = useMemo(() => {
    const map = new Map()

    for (const item of cart.items || []) {
      const sellerId = Number(item.seller_id)

      if (!map.has(sellerId)) {
        map.set(sellerId, {
          seller_id: sellerId,
          seller_name: item.seller_name || 'Vendedor',
          items: [],
        })
      }

      map.get(sellerId).items.push(item)
    }

    return [...map.values()]
  }, [cart.items])

  const shippingMap = useMemo(
    () =>
      new Map(
        shippingRows.map(row => [
          Number(row.vendedor_id),
          row,
        ])
      ),
    [shippingRows]
  )

  const productsSubtotal =
    quote?.subtotal_produtos ??
    (cart.items || []).reduce(
      (sum, item) => sum + Number(item.subtotal || 0),
      0
    )

  const shippingTotal = useMemo(
    () =>
      groups.reduce((sum, group) => {
        if (deliveryMethods[group.seller_id] !== 'entrega') {
          return sum
        }

        const freight = shippingMap.get(group.seller_id)
        return sum + Number(freight?.valor_frete || 0)
      }, 0),
    [groups, deliveryMethods, shippingMap]
  )

  const grandTotal =
    Number(productsSubtotal || 0) + Number(shippingTotal || 0)

  const cashReason = cashUnavailableReason({
    sellerCount: groups.length,
    deliveryTypes: groups.map(group => deliveryMethods[group.seller_id]),
  })

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== 'buyer') {
    return <Navigate to="/" replace />
  }

  if (loading) {
    return (
      <LoadingFish
        fullscreen
        size="lg"
        label="Preparando o checkout..."
      />
    )
  }

  if (!(cart.items || []).length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <PackageCheck className="mx-auto mb-4 h-14 w-14 text-gray-300" />
        <h1 className="text-2xl font-heading font-bold text-[#0D1273]">
          Seu carrinho está vazio
        </h1>
        <Link
          to="/marketplace"
          className="mt-4 inline-block font-medium text-[#0D1273] hover:underline"
        >
          Voltar ao marketplace
        </Link>
      </div>
    )
  }

  const chooseDelivery = (sellerId, type) => {
    setDeliveryMethods(current => ({
      ...current,
      [sellerId]: type,
    }))
  }

  const finish = async () => {
    if (addressProblem) {
      return toast.error(
        'Atualize seu endereço antes de finalizar a compra.'
      )
    }

    for (const group of groups) {
      if (!deliveryMethods[group.seller_id]) {
        return toast.error(
          'Escolha uma opção de entrega para cada vendedor.'
        )
      }

      if (deliveryMethods[group.seller_id] === 'entrega') {
        const freight = shippingMap.get(group.seller_id)

        if (freight?.valor_frete == null) {
          return toast.error(
            `A entrega de ${group.seller_name} não está disponível agora.`
          )
        }
      }
    }

    if (!paymentMethod) {
      return toast.error('Escolha a forma de pagamento.')
    }

    if (paymentMethod === 'dinheiro' && cashReason) {
      return toast.error(`${cashReason} Escolha outra forma de pagamento.`)
    }

    setFinishing(true)

    try {
      const result = await createCheckout({
        items: cart.items,
        deliveryMethods: groups.map(group => ({
          vendedor_id: group.seller_id,
          tipo_frete: deliveryMethods[group.seller_id],
        })),
        paymentMethod,
      })

      const orderId = Number(result.order?.id)

      if (!orderId) {
        throw new Error(
          'O pedido foi criado sem um identificador válido.'
        )
      }

      toast.success(
        paymentMethod === 'dinheiro'
          ? 'Pedido criado! Pague ao vendedor na retirada.'
          : 'Pedido criado! Agora falta confirmar o pagamento.'
      )
      navigate(`/orders/${orderId}`, {
        replace: true,
      })
    } catch (error) {
      toast.error(
        error.message ||
          'Não foi possível finalizar a compra.'
      )
    } finally {
      setFinishing(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-heading font-bold text-[#0D1273] md:text-3xl">
          Checkout
        </h1>

        <p className="mt-1 text-gray-500">
          Escolha retirada ou entrega separadamente para cada vendedor.
        </p>
      </div>

      {addressProblem && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="flex gap-3">
            <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <div>
              <p className="font-semibold">
                Seu endereço precisa ser atualizado
              </p>
              <p className="mt-1">{addressProblem}</p>
              <Link
                to="/profile"
                className="mt-2 inline-block font-semibold underline"
              >
                Abrir Meu Perfil
              </Link>
            </div>
          </div>
        </div>
      )}

      <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-[#0D1273]">
              Endereço de entrega
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {[
                quote?.delivery_address?.rua,
                quote?.delivery_address?.numero
                  ? 'nº ' + quote.delivery_address.numero
                  : '',
                quote?.delivery_address?.complemento,
                quote?.delivery_address?.bairro,
                quote?.delivery_address?.cidade,
                quote?.delivery_address?.uf,
                quote?.delivery_address?.cep
                  ? 'CEP ' + quote.delivery_address.cep
                  : '',
              ].filter(Boolean).join(', ') || 'Endereço ainda não informado.'}
            </p>
          </div>
          <Link
            to="/profile"
            className="text-sm font-semibold text-[#0D1273] hover:underline"
          >
            Alterar endereço
          </Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {groups.map(group => {
            const freight = shippingMap.get(group.seller_id)
            const deliveryReady =
              freight?.entrega_disponivel &&
              freight?.valor_frete != null

            return (
              <section
                key={group.seller_id}
                className="overflow-hidden rounded-2xl border border-gray-100 bg-white"
              >
                <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4">
                  <div className="rounded-xl bg-[#5A5FBF]/10 p-2 text-[#0D1273]">
                    <Store className="h-4 w-4" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-[#0D1273]">
                      {group.seller_name}
                    </h2>
                    <p className="text-xs text-gray-400">
                      Pedido deste vendedor
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <div className="space-y-3">
                    {group.items.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3"
                      >
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                          className="h-14 w-14 rounded-xl bg-gray-100 object-cover"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#0D1273]">
                            {item.product_name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.quantity} × {money(item.product_price)}
                            {item.catch && ` · pesca de ${shortDate(item.catch.caught_on)}`}
                          </p>
                        </div>

                        <strong className="text-sm">
                          {money(item.subtotal)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-gray-100 pt-4">
                    <p className="mb-3 text-sm font-semibold text-[#0D1273]">
                      Como você quer receber?
                    </p>

                    <div className="space-y-2">
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3">
                        <input
                          type="radio"
                          name={`shipping-${group.seller_id}`}
                          value="retirada"
                          checked={
                            deliveryMethods[group.seller_id] === 'retirada'
                          }
                          onChange={() =>
                            chooseDelivery(group.seller_id, 'retirada')
                          }
                          className="mt-1 accent-[#0D1273]"
                        />

                        <div>
                          <p className="text-sm font-medium">
                            Retirada em mãos
                          </p>
                          <p className="text-xs text-gray-400">
                            Grátis
                          </p>
                        </div>
                      </label>

                      {deliveryReady && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3">
                          <input
                            type="radio"
                            name={`shipping-${group.seller_id}`}
                            value="entrega"
                            checked={
                              deliveryMethods[group.seller_id] === 'entrega'
                            }
                            onChange={() =>
                              chooseDelivery(group.seller_id, 'entrega')
                            }
                            className="mt-1 accent-[#0D1273]"
                          />

                          <Truck className="mt-0.5 h-4 w-4 text-[#0D1273]" />

                          <div className="flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-medium">
                                Entrega pelo vendedor
                              </p>
                              <strong className="text-sm text-[#0D1273]">
                                {money(freight.valor_frete)}
                              </strong>
                            </div>

                            <p className="mt-1 text-xs text-gray-400">
                              Rota mais rápida: {Number(freight.distancia_km).toFixed(2)} km
                            </p>
                          </div>
                        </label>
                      )}

                      {!deliveryReady && freight?.aviso && (
                        <div className="rounded-xl bg-gray-50 p-3 text-xs text-gray-500">
                          {freight.aviso}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )
          })}

          <section className="rounded-2xl border border-gray-100 bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#0D1273]" />
              <h2 className="font-semibold text-[#0D1273]">
                Pagamento
              </h2>
            </div>

            <fieldset>
              <legend className="mb-3 text-[0.9375rem] font-medium text-gray-700">
                Como você quer pagar?
              </legend>

              <div className="grid gap-3 sm:grid-cols-2">
                {PAYMENT_METHODS.map(method => {
                  const Icon = PAYMENT_ICONS[method.value] || CreditCard
                  const disabled =
                    method.value === 'dinheiro' && Boolean(cashReason)
                  const selected = paymentMethod === method.value

                  return (
                    <label
                      key={method.value}
                      className={`flex min-h-14 items-start gap-3 rounded-xl border p-4 ${
                        disabled
                          ? 'cursor-not-allowed border-gray-200 opacity-60'
                          : selected
                            ? 'cursor-pointer border-brand bg-navy-50'
                            : 'cursor-pointer border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method.value}
                        checked={selected}
                        disabled={disabled}
                        onChange={() => setPaymentMethod(method.value)}
                        className="mt-1 h-4 w-4 accent-[#0D1273]"
                      />
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                      <span>
                        <span className="block text-[0.9375rem] font-medium text-brand">
                          {method.label}
                        </span>
                        <span className="mt-0.5 block text-sm text-gray-500">
                          {disabled ? cashReason : method.hint}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            {paymentMethod === 'dinheiro' && cashReason && (
              <p role="alert" className="mt-3 text-sm font-medium text-red-700">
                {cashReason} Escolha outra forma de pagamento.
              </p>
            )}

            <p className="mt-3 text-sm text-gray-500">
              O pagamento é simulado: nenhum valor real é cobrado. Ele começa
              pendente, e o pedido só segue depois da confirmação.
            </p>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="font-semibold text-[#0D1273]">
            Resumo
          </h2>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-gray-500">
                Produtos
              </span>
              <span>{money(productsSubtotal)}</span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-gray-500">
                Frete
              </span>
              <span>{money(shippingTotal)}</span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-gray-500">
                Taxa de serviço
              </span>
              <span>{money(quote?.taxa_servico)}</span>
            </div>

            <div className="rounded-xl bg-[#5A5FBF]/5 p-3 text-xs text-gray-500">
              A taxa de serviço é retida do vendedor. Ela <strong>não é somada</strong> ao valor pago por você.
            </div>
          </div>

          <div className="my-5 border-t border-gray-100" />

          <div className="flex items-end justify-between gap-3">
            <span className="font-semibold text-[#0D1273]">
              Total a pagar
            </span>
            <span className="text-2xl font-bold text-[#0D1273]">
              {money(grandTotal)}
            </span>
          </div>

          <Badge className="mt-3 bg-[#0D1273]/5 text-[#0D1273]">
            {quote?.taxa_percentual ?? 0}% de taxa da plataforma
          </Badge>

          <Button
            className="mt-5 w-full"
            disabled={finishing || Boolean(addressProblem)}
            onClick={finish}
          >
            {finishing ? 'Finalizando...' : 'Finalizar Compra'}
          </Button>
        </aside>
      </div>
    </div>
  )
}
