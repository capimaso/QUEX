import React, { useId, useState } from 'react'
import { Ban } from 'lucide-react'
import toast from 'react-hot-toast'
import { cancelSellerOrder } from '@/api/commerce'
import { Button } from '@/components/ui'

const REASON_MAX = 500
// Com pagamento pendente, o vendedor usa "Rejeitar pagamento".
const CANCELLABLE = ['pago', 'em_preparo', 'pronto']

/*
  RF01.1.5: o vendedor cancela a parte dele de um pedido que ainda não saiu.
  O motivo é obrigatório porque o comprador recebe o aviso com ele.
*/
export default function SellerCancelOrder({ order, sellerStatus, onUpdated }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const reasonId = useId()
  const hintId = useId()
  const errorId = useId()

  if (!CANCELLABLE.includes(sellerStatus)) return null

  const otherSellers = (order.sellers || []).length > 1

  const close = () => {
    setOpen(false)
    setReason('')
    setError('')
  }

  const submit = async event => {
    event.preventDefault()

    if (!reason.trim()) {
      setError('Escreva o motivo do cancelamento.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const updated = await cancelSellerOrder({ orderId: order.id, reason })
      if (updated) onUpdated?.(updated)
      close()
      toast.success('Pedido cancelado. Os produtos voltaram ao estoque.')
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
        className="text-red-700"
      >
        <Ban className="mr-2 h-4 w-4" aria-hidden="true" />
        Cancelar pedido
      </Button>
    )
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-red-200 bg-red-50 p-4">
      <h3 className="font-semibold text-red-900">Cancelar este pedido</h3>
      <p className="mt-1 text-sm text-red-900">
        {otherSellers
          ? 'Só a parte da sua loja será cancelada. Os produtos das outras lojas continuam no pedido.'
          : 'O pedido será cancelado e os produtos voltam ao seu estoque.'}{' '}
        Se o comprador já pagou, combine a devolução com ele pelo chat.
      </p>

      <label htmlFor={reasonId} className="mt-3 block text-[0.9375rem] font-medium text-gray-800">
        Motivo do cancelamento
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
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        placeholder="Ex.: o peixe acabou antes do preparo."
        className="input-base mt-2 min-h-24 w-full resize-y bg-white py-3"
        disabled={saving}
      />
      <p id={hintId} className="mt-1 text-sm text-gray-600">
        O comprador verá este motivo. {reason.length}/{REASON_MAX}
      </p>
      {error && (
        <p id={errorId} className="mt-1 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="submit" variant="danger" disabled={saving}>
          {saving ? 'Cancelando…' : 'Confirmar cancelamento'}
        </Button>
        <Button type="button" variant="ghost" onClick={close} disabled={saving}>
          Voltar
        </Button>
      </div>
    </form>
  )
}
