import React, { useId, useState } from 'react'
import { Ban } from 'lucide-react'
import toast from 'react-hot-toast'
import { cancelMyOrder } from '@/api/commerce'
import { Button } from '@/components/ui'

const REASON_MAX = 500

// Etapas em que nada saiu para entrega nem foi retirado.
export const BUYER_CANCELLABLE = [
  'pendente',
  'aguardando_pagamento',
  'pago',
  'em_preparo',
  'pronto',
]

export function buyerCanCancel(order) {
  if (!order || order.status === 'cancelado') return false
  const open = (order.deliveries || []).filter(d => d.status !== 'cancelado')
  if (!open.length) return BUYER_CANCELLABLE.includes(order.status)
  return open.every(d => BUYER_CANCELLABLE.includes(d.status))
}

/*
  O comprador cancela o pedido inteiro antes do envio. O motivo é opcional
  e vai para o vendedor no aviso.
*/
export default function BuyerCancelOrder({ order, onUpdated }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const reasonId = useId()
  const hintId = useId()
  const errorId = useId()

  if (!buyerCanCancel(order)) {
    const shipped = order && order.status !== 'cancelado' && order.status !== 'entregue'
    if (!shipped) return null

    return (
      <p className="text-sm text-ink-muted">
        O pedido já saiu para entrega. Para cancelar, fale com o vendedor pelo chat.
      </p>
    )
  }

  const paid = order.payment?.status === 'aprovado'
  const preparing = (order.deliveries || []).some(d =>
    ['em_preparo', 'pronto'].includes(d.status)
  )

  const close = () => {
    setOpen(false)
    setReason('')
    setError('')
  }

  const submit = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const updated = await cancelMyOrder(order.id, reason.trim())
      if (updated) onUpdated?.(updated)
      close()
      toast.success('Pedido cancelado.')
    } catch (err) {
      setError(err.message || 'Não foi possível cancelar o pedido.')
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full text-red-700"
      >
        <Ban className="mr-2 h-4 w-4" aria-hidden="true" />
        Cancelar pedido
      </Button>
    )
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-red-200 bg-red-50 p-4">
      <h3 className="font-semibold text-red-900">Cancelar este pedido?</h3>
      <p className="mt-1 text-sm text-red-900">
        {paid
          ? 'O valor pago pelo site volta para você, conforme a Política de Reembolso.'
          : 'Nada foi cobrado.'}
        {preparing ? ' O vendedor já está preparando o pedido e será avisado.' : ''}
      </p>

      <label htmlFor={reasonId} className="mt-3 block text-[0.9375rem] font-medium text-gray-800">
        Motivo <span className="font-normal text-gray-600">(opcional)</span>
      </label>
      <textarea
        id={reasonId}
        value={reason}
        onChange={event => {
          setReason(event.target.value)
          if (error) setError('')
        }}
        maxLength={REASON_MAX}
        rows={3}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        placeholder="Ex.: comprei a quantidade errada."
        className="input-base mt-2 min-h-24 w-full resize-y bg-white py-3"
        disabled={saving}
      />
      <p id={hintId} className="mt-1 text-sm text-gray-600">
        O vendedor verá este motivo. {reason.length}/{REASON_MAX}
      </p>
      {error && (
        <p id={errorId} className="mt-1 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" variant="danger" className="border border-red-300" disabled={saving}>
          {saving ? 'Cancelando…' : 'Confirmar cancelamento'}
        </Button>
        <Button type="button" variant="ghost" onClick={close} disabled={saving}>
          Voltar
        </Button>
      </div>
    </form>
  )
}
