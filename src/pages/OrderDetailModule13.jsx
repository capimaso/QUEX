import React, { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Banknote,
  ChevronRight,
  MessageCircle,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  Store,
  Truck,
  XCircle,
} from 'lucide-react'
import {
  Link,
  Navigate,
  useParams,
} from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  confirmMockPayment,
  getOrder,
} from '@/api/commerce'
import { listChats } from '@/api/module12'
import BuyerCancelOrder from '@/components/BuyerCancelOrder'
import LoadingFish from '@/components/LoadingFish'
import OrderTracker from '@/components/OrderTracker'
import OrderReviewAction from '@/components/OrderReviewAction'
import OrderStatusBadge from '@/components/OrderStatusBadge'
import {
  Badge,
  Button,
} from '@/components/ui'
import { useAuth } from '@/lib/AuthContext'
import {
  formatDateTime,
  paymentMethodLabel,
  paymentStatus,
} from '@/lib/payment'
import { shortDate } from '@/lib/catches'

const money = value =>
  Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

export default function OrderDetailModule13() {
  const { id } = useParams()
  const { user, capabilities } = useAuth()

  const [order, setOrder] = useState(null)
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)

  const load = async () => {
    const [data, chatRows] = await Promise.all([
      getOrder(id),
      listChats({ orderId: id }).catch(() => []),
    ])

    setOrder(data)
    setChats(chatRows)
    return data
  }

  useEffect(() => {
    if (!capabilities?.canBuy) return

    let active = true
    setLoading(true)

    Promise.all([
      getOrder(id),
      listChats({ orderId: id }).catch(() => []),
    ])
      .then(([data, chatRows]) => {
        if (!active) return
        setOrder(data)
        setChats(chatRows)
      })
      .catch(error =>
        toast.error(
          error.message ||
            'Não foi possível abrir o pedido.'
        )
      )
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, user?.id, capabilities?.canBuy])

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!capabilities?.canBuy) {
    return <Navigate to="/" replace />
  }

  if (loading) {
    return (
      <LoadingFish
        fullscreen
        size="lg"
        label="Carregando pedido..."
      />
    )
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        Pedido não encontrado.
      </div>
    )
  }

  const isCash = order.payment?.method === 'dinheiro'
  const payStatus =
    order.status === 'cancelado' && order.payment?.status === 'pendente'
      ? { label: 'Cancelado', tone: 'bg-gray-100 text-gray-700' }
      : paymentStatus(order.payment?.status)
  const deliveries = order.deliveries || []
  const chatFor = sellerId =>
    chats.find(chat => Number(chat.vendedor_id) === Number(sellerId))
  const chatAction = delivery => {
    const chat = chatFor(delivery.seller_id)
    if (!chat) return null
    return (
      <Link
        to={`/chat/${chat.id}`}
        aria-label={`Conversar com ${delivery.seller_name}`}
        className="quex-press inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[0.9375rem] font-semibold text-brand hover:bg-navy-50"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        Conversar com o vendedor
      </Link>
    )
  }

  const confirmPayment = async () => {
    if (!order.payment?.gateway_id) {
      return toast.error(
        'Este pedido não tem um pagamento para confirmar.'
      )
    }

    setPaying(true)

    try {
      await confirmMockPayment({
        orderId: order.id,
        gatewayId: order.payment.gateway_id,
      })

      await load()

      toast.success(
        'Pagamento aprovado! O pedido está em preparo.'
      )
    } catch (error) {
      toast.error(
        error.message ||
          'Não foi possível aprovar o pagamento.'
      )
    } finally {
      setPaying(false)
    }
  }

  const markReviewed = (_id, rating) => {
    setOrder(current => ({
      ...current,
      can_review: false,
      my_review: { rating },
    }))
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/orders"
        className="mb-6 inline-flex items-center text-sm text-gray-500 hover:text-[#0D1273]"
      >
        <ArrowLeft className="mr-1 h-4 w-4" />
        Voltar aos pedidos
      </Link>

      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-heading font-bold text-[#0D1273]">
            Pedido #{order.id}
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            {new Date(order.created_at).toLocaleString('pt-BR')}
          </p>
        </div>

        <OrderStatusBadge status={order.status} />
      </div>

      <section
        aria-labelledby="acompanhe-pedido"
        className="mb-6 rounded-2xl border border-line bg-surface p-5 sm:p-6"
      >
        <h2 id="acompanhe-pedido" className="sr-only">
          Acompanhe o pedido
        </h2>

        {deliveries.length > 0 ? (
          <div className="divide-y divide-line">
            {deliveries.map(delivery => (
              <div key={delivery.id} className="py-5 first:pt-0 last:pb-0">
                <OrderTracker
                  status={delivery.status}
                  type={delivery.type}
                  title={deliveries.length > 1 ? delivery.seller_name : ''}
                  action={chatAction(delivery)}
                />
              </div>
            ))}
          </div>
        ) : (
          <OrderTracker status={order.status} type="entrega" />
        )}
      </section>

      {order.status === 'aguardando_pagamento' &&
        order.payment?.status === 'pendente' && (
        <section
          aria-labelledby="pagamento-pendente"
          className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5"
        >
          <div className="flex items-start gap-3">
            {isCash ? (
              <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            ) : (
              <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            )}

            <div className="flex-1">
              <h2 id="pagamento-pendente" className="font-semibold text-amber-900">
                Pagamento pendente
              </h2>

              {isCash ? (
                <p className="mt-1 text-[0.9375rem] text-amber-900">
                  Você escolheu <strong>dinheiro</strong>. Pague{' '}
                  {money(order.payment.value || order.total)} ao vendedor na
                  retirada. O pedido segue assim que ele confirmar o recebimento.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-[0.9375rem] text-amber-900">
                    Forma escolhida:{' '}
                    <strong>{paymentMethodLabel(order.payment.method)}</strong>.
                    O pagamento é simulado: nenhum valor real será cobrado.
                  </p>

                  <Button
                    className="mt-4"
                    onClick={confirmPayment}
                    disabled={paying}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    {paying
                      ? 'Aprovando…'
                      : 'Simular pagamento aprovado'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {order.payment?.status === 'rejeitado' && (
        <section
          aria-labelledby="pagamento-rejeitado"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />

            <div className="flex-1 text-[0.9375rem] text-red-900">
              <h2 id="pagamento-rejeitado" className="font-semibold">
                Pagamento rejeitado
              </h2>

              <p className="mt-1">
                {order.payment.rejected_by?.name || 'O vendedor'} rejeitou o
                pagamento
                {order.payment.rejected_at
                  ? ` em ${formatDateTime(order.payment.rejected_at)}`
                  : ''}
                . O pedido foi cancelado e nada foi cobrado.
              </p>

              <p className="mt-2">
                <span className="font-semibold">Motivo:</span>{' '}
                {order.payment.rejection_reason || 'não informado.'}
              </p>
            </div>
          </div>
        </section>
      )}


      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-100 bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <Package className="h-5 w-5 text-[#0D1273]" />
              <h2 className="font-semibold text-[#0D1273]">
                Itens
              </h2>
            </div>

            <div className="space-y-2">
              {(order.items || []).map(item => (
                <Link
                  key={item.id}
                  to={`/product/${item.product_id}`}
                  className="quex-item-link -mx-2 flex items-center gap-3 rounded-xl p-2"
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.product_name}
                      className="h-14 w-14 rounded-xl bg-gray-100 object-cover"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-gray-100" />
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#0D1273]">
                      {item.product_name}
                    </p>

                    <p className="text-xs text-gray-500">
                      {item.seller_name} · {item.quantity} ×{' '}
                      {money(item.unit_price)}
                      {item.caught_on && ` · pesca de ${shortDate(item.caught_on)}`}
                    </p>
                  </div>

                  <strong className="text-sm">
                    {money(item.subtotal)}
                  </strong>
                  <ChevronRight className="quex-item-link__chevron h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#0D1273]" />
              <h2 className="font-semibold text-[#0D1273]">
                Entregas e retiradas
              </h2>
            </div>

            <div className="space-y-4">
              {(order.deliveries || []).map(delivery => (
                <div
                  key={delivery.id}
                  className="rounded-xl border border-gray-100 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 font-medium text-[#0D1273]">
                      <Store className="h-4 w-4" />
                      {delivery.seller_name}
                    </p>

                    <Badge className="bg-gray-100 text-gray-600">
                      {delivery.type === 'retirada'
                        ? 'Retirada'
                        : 'Entrega'}
                    </Badge>
                  </div>

                  {delivery.type === 'retirada' ? (
                    <p className="mt-3 text-sm text-gray-500">
                      Retirada em mãos — sem frete.
                    </p>
                  ) : (
                    <>
                      <p className="mt-3 flex gap-2 text-sm text-gray-500">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                        {delivery.address}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        Frete: {money(delivery.shipping_value)}
                        {delivery.distance_km != null
                          ? ` · ${Number(delivery.distance_km).toFixed(2)} km`
                          : ''}
                      </p>
                    </>
                  )}

                  {delivery.tracking_code && (
                    <p className="mt-2 text-sm text-gray-500">
                      Código de rastreio:{' '}
                      <strong>{delivery.tracking_code}</strong>
                    </p>
                  )}

                  <div className="mt-3">
                    <OrderStatusBadge status={delivery.status} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="font-semibold text-[#0D1273]">
            Resumo
          </h2>

          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Produtos</span>
              <span>{money(order.subtotal_products)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Frete</span>
              <span>{money(order.shipping_total)}</span>
            </div>

            <div className="border-t border-gray-100 pt-3">
              <div className="flex justify-between">
                <span className="font-semibold text-[#0D1273]">
                  Total
                </span>
                <strong className="text-lg text-[#0D1273]">
                  {money(order.total)}
                </strong>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-[#0D1273]">Pagamento</h3>

            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500">Forma</dt>
                <dd className="font-medium text-brand">
                  {paymentMethodLabel(order.payment?.method)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-gray-500">Situação</dt>
                <dd>
                  <Badge className={payStatus.tone}>{payStatus.label}</Badge>
                </dd>
              </div>

              {order.payment?.status === 'aprovado' &&
                order.payment.approved_at && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-gray-500">Aprovado em</dt>
                    <dd>{formatDateTime(order.payment.approved_at)}</dd>
                  </div>
                )}
            </dl>
          </div>

          {order.status !== 'cancelado' && order.status !== 'entregue' && (
            <div className="mt-5 border-t border-gray-100 pt-4">
              <BuyerCancelOrder
                order={order}
                onUpdated={updated => setOrder(updated)}
              />
            </div>
          )}

          {order.status === 'entregue' && (
            <div className="mt-5">
              <OrderReviewAction
                order={order}
                onReviewed={markReviewed}
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
