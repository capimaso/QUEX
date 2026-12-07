import React, { useMemo, useState } from 'react'
import { ChevronRight, Loader2, ShoppingBag } from 'lucide-react'
import toast from 'react-hot-toast'
import { getAdminOrder } from '@/api/module13'
import OrderStatusBadge from '@/components/OrderStatusBadge'
import { formatBRL } from '@/lib/format'
import AdminModal, { AdminField } from '@/pages/admin/AdminModal'

// Pedidos da plataforma, com o detalhe de cada entrega por vendedor.
export default function AdminOrdersTab({ orders, search }) {
  const [detail, setDetail] = useState(null)
  const [loadingId, setLoadingId] = useState(null)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return orders

    return orders.filter(order =>
      [String(order.id), order.buyer_name, order.status].some(value =>
        String(value || '').toLowerCase().includes(term)
      )
    )
  }, [orders, search])

  const open = async order => {
    setLoadingId(order.id)
    try {
      setDetail(await getAdminOrder(order.id))
    } catch (error) {
      toast.error(error.message || 'Não foi possível abrir o pedido.')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <>
      <div className="divide-y divide-gray-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            Nenhum pedido encontrado.
          </div>
        ) : (
          filtered.map(order => (
            <button
              key={order.id}
              type="button"
              onClick={() => open(order)}
              disabled={loadingId === order.id}
              className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-navy-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5A5FBF]/10 text-[#0D1273]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#0D1273]">
                    Pedido #{order.id}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="mt-1 truncate text-sm text-gray-600">
                  {order.buyer_name} • {formatBRL(order.total)}
                </p>
              </div>

              {loadingId === order.id ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-gray-500" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
              )}
            </button>
          ))
        )}
      </div>

      {detail && (
        <AdminModal
          wide
          title={`Pedido #${detail.id}`}
          onClose={() => setDetail(null)}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <AdminField label="Comprador">#{detail.buyer_id}</AdminField>
            <AdminField label="Total">{formatBRL(detail.total)}</AdminField>
            <AdminField label="Situação">
              <OrderStatusBadge status={detail.status} />
            </AdminField>
          </div>

          <h3 className="mb-2 mt-6 text-sm font-semibold text-[#0D1273]">
            Entregas
          </h3>

          <div className="space-y-3">
            {(detail.deliveries || []).map(delivery => (
              <div
                key={delivery.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0D1273]">
                    Vendedor #{delivery.vendedor_id}
                  </p>
                  <p className="text-xs text-gray-500">
                    {delivery.tipo_frete || 'entrega'}
                  </p>
                  {delivery.tipo_frete !== 'retirada' && delivery.endereco_destino && (
                    <p className="mt-1 max-w-xl text-xs text-gray-500">
                      {delivery.endereco_destino}
                    </p>
                  )}
                </div>

                <OrderStatusBadge status={delivery.status} />
              </div>
            ))}
          </div>
        </AdminModal>
      )}
    </>
  )
}
