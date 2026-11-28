import React, { useId, useState } from 'react'
import { Banknote, CheckCircle2, CreditCard, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { confirmCashPayment, rejectPayment } from '@/api/commerce'
import { Badge, Button } from '@/components/ui'
import { formatBRL } from '@/lib/format'
import {
  formatDateTime,
  paymentMethodLabel,
  paymentStatus,
} from '@/lib/payment'

const REASON_MAX = 500

/*
  Pagamento do pedido, visto pelo vendedor.
  - RF01.1.8: rejeitar um pagamento pendente, com motivo opcional.
  - RF07: confirmar o recebimento quando a forma é dinheiro.
*/
export default function SellerPaymentPanel({ order, onUpdated }) {
  const payment = order?.payment
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const reasonId = useId()
  const hintId = useId()

  if (!payment) return null

  const status = paymentStatus(payment.status)
  const pending =
    payment.status === 'pendente' &&
    order.status === 'aguardando_pagamento'
  const isCash = payment.method === 'dinheiro'
  // Rejeitar cancela o pedido inteiro, então só vale com uma loja no pedido.
  const canReject = (order.sellers || []).length <= 1
  const Icon = isCash ? Banknote : CreditCard

  const run = async (action, successMessage) => {
    setSaving(true)

    try {
      const updated = await action()
      if (updated) onUpdated?.(updated)
      setRejecting(false)
      setReason('')
      toast.success(successMessage)
    } catch (error) {
      toast.error(
        error.message || 'Não foi possível atualizar o pagamento.'
      )
    } finally {
      setSaving(false)
    }
  }

  const submitRejection = event => {
    event.preventDefault()

    run(
      () => rejectPayment({ orderId: order.id, reason }),
      'Pagamento rejeitado. O pedido foi cancelado e o estoque voltou.'
    )
  }

  const confirmCash = () => {
    if (
      !window.confirm(
        `Confirmar que você recebeu ${formatBRL(payment.value)} em dinheiro?`
      )
    ) {
      return
    }

    run(
      () => confirmCashPayment({ orderId: order.id }),
      'Pagamento confirmado. O pedido está em preparo.'
    )
  }

  return (
    <section className="rounded-2xl border border-gray-100 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold text-brand">
          <Icon className="h-5 w-5" aria-hidden="true" />
          Pagamento
        </h3>
        <Badge className={status.tone}>{status.label}</Badge>
      </div>

      <p className="mt-2 text-[0.9375rem] text-gray-600">
        {paymentMethodLabel(payment.method)} ·{' '}
        <strong className="font-semibold text-brand tabular-nums">
          {formatBRL(payment.value)}
        </strong>
      </p>

      {payment.status === 'rejeitado' && (
        <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-900">
          <p>
            Rejeitado por {payment.rejected_by?.name || 'vendedor'}
            {payment.rejected_at
              ? ` em ${formatDateTime(payment.rejected_at)}`
              : ''}
            .
          </p>
          <p className="mt-1">
            <span className="font-semibold">Motivo:</span>{' '}
            {payment.rejection_reason || 'não informado.'}
          </p>
        </div>
      )}

      {pending && !rejecting && (
        <>
          <p className="mt-2 text-sm text-gray-500">
            {isCash
              ? 'Confirme quando receber o dinheiro na retirada. O pedido só pode ser preparado depois disso.'
              : canReject
                ? 'Aguardando a confirmação do pagamento. Se houver algum problema, você pode rejeitá-lo.'
                : 'Aguardando a confirmação do pagamento. Este pedido tem produtos de outras lojas, por isso o pagamento não pode ser rejeitado por aqui.'}
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {isCash && (
              <Button onClick={confirmCash} disabled={saving}>
                <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Confirmar recebimento
              </Button>
            )}

            {canReject && (
              <Button
                variant="outline"
                onClick={() => setRejecting(true)}
                disabled={saving}
                className="text-red-700"
              >
                <XCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                Rejeitar pagamento
              </Button>
            )}
          </div>
        </>
      )}

      {pending && rejecting && canReject && (
        <form onSubmit={submitRejection} className="mt-4">
          <label
            htmlFor={reasonId}
            className="block text-[0.9375rem] font-medium text-gray-700"
          >
            Motivo da rejeição (opcional)
          </label>
          <textarea
            id={reasonId}
            value={reason}
            onChange={event => setReason(event.target.value)}
            maxLength={REASON_MAX}
            rows={3}
            aria-describedby={hintId}
            placeholder="Ex.: o valor não caiu na conta."
            className="input-base mt-2 min-h-24 w-full resize-y py-3"
            disabled={saving}
          />
          <p id={hintId} className="mt-1 text-sm text-gray-500">
            O comprador verá este motivo. Rejeitar cancela o pedido e
            devolve os produtos ao estoque. {reason.length}/{REASON_MAX}
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button type="submit" variant="danger" disabled={saving}>
              {saving ? 'Rejeitando…' : 'Confirmar rejeição'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setRejecting(false)
                setReason('')
              }}
              disabled={saving}
            >
              Voltar
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}
