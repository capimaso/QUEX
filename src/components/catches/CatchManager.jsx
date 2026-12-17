import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { addCatch, updateCatch } from '@/api/data'
import CatchFields, { catchError, emptyCatch } from '@/components/catches/CatchFields'
import { Button, Input } from '@/components/ui'
import { amountWithUnit } from '@/lib/format'
import { catchTitle, goodUntilPhrase, todayISO } from '@/lib/catches'

/*
  Pescas de um produto, para o vendedor: registrar a pesca do dia,
  corrigir quanto ainda tem e tirar de venda.
*/

function catchStatus(item) {
  if (item.closed) return { label: 'Fora de venda', tone: 'bg-gray-100 text-gray-700' }
  if (item.expired) return { label: 'Venceu', tone: 'bg-red-50 text-red-800' }
  if (item.quantity <= 0) return { label: 'Esgotada', tone: 'bg-amber-50 text-amber-800' }
  return { label: 'À venda', tone: 'bg-green-50 text-green-800' }
}

function CatchRow({ item, unit, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState(String(item.quantity))
  const [busy, setBusy] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const today = todayISO()
  const status = catchStatus(item)
  const editable = !item.closed && !item.expired

  const save = async changes => {
    setBusy(true)
    try {
      const saved = await updateCatch(item.id, changes)
      onSaved(saved)
      setEditing(false)
      toast.success(changes.close ? 'Pesca tirada de venda.' : 'Quantidade atualizada.')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-brand">
            {catchTitle(item.caught_on, today)}
          </p>
          <p className="mt-0.5 text-[0.9375rem] text-gray-700">
            Resta <strong className="tabular-nums">{amountWithUnit(item.quantity, unit)}</strong>
            <span className="text-gray-500"> de {amountWithUnit(item.initial_quantity, unit)}</span>
            {!item.expired && <> · {goodUntilPhrase(item.good_until, today)}</>}
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${status.tone}`}>
          {status.label}
        </span>
      </div>

      {editable && !editing && confirmClose && (
        <div role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-[0.9375rem] text-red-900">
          <p className="font-medium">Tirar esta pesca do anúncio? Não dá para desfazer.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" variant="danger" className="border border-red-300" disabled={busy} onClick={() => save({ close: true })}>
              Sim, tirar de venda
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmClose(false)}>
              Não
            </Button>
          </div>
        </div>
      )}

      {editable && !editing && !confirmClose && (
        <div className="mt-2 flex flex-wrap gap-1">
          <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={() => setEditing(true)}>
            Corrigir quantidade
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11 text-red-700 hover:bg-red-50"
            onClick={() => setConfirmClose(true)}
          >
            Tirar de venda
          </Button>
        </div>
      )}

      {editing && (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={event => {
            event.preventDefault()
            const value = Number(amount)
            if (!Number.isInteger(value) || value < 0) {
              toast.error('Informe quanto ainda tem (número inteiro).')
              return
            }
            save({ quantity: value })
          }}
        >
          <label className="text-[0.9375rem] font-medium text-ink" htmlFor={`resta-${item.id}`}>
            Quanto ainda tem?
            <Input
              id={`resta-${item.id}`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={amount}
              onChange={event => setAmount(event.target.value)}
              className="mt-1.5 w-32"
            />
          </label>
          <Button type="submit" variant="secondary" disabled={busy}>Salvar</Button>
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancelar</Button>
        </form>
      )}
    </li>
  )
}

export default function CatchManager({ product, onChange }) {
  const [catches, setCatches] = useState(product.catches || [])
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState(emptyCatch)
  const [saving, setSaving] = useState(false)

  const update = next => {
    setCatches(next)
    onChange?.(next)
  }

  const submit = async event => {
    event.preventDefault()
    const problem = catchError(draft)
    if (problem) {
      toast.error(problem)
      return
    }

    setSaving(true)
    try {
      const created = await addCatch(product.id, draft)
      update([created, ...catches])
      setDraft(emptyCatch())
      setAdding(false)
      toast.success('Pesca registrada. Já aparece no anúncio.')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  const ordered = [...catches].sort((a, b) =>
    a.available === b.available
      ? String(b.caught_on).localeCompare(String(a.caught_on))
      : a.available ? -1 : 1
  )

  return (
    <div className="space-y-3">
      {!adding && (
        <Button type="button" variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => setAdding(true)}>
          <Plus className="mr-2 h-5 w-5" aria-hidden="true" />
          Registrar pesca
        </Button>
      )}

      {adding && (
        <form onSubmit={submit} className="rounded-2xl border border-line bg-navy-50 p-4 sm:p-5">
          <h3 className="mb-4 text-lg font-semibold text-brand">Nova pesca de {product.name}</h3>
          <CatchFields value={draft} onChange={setDraft} unit={product.unit} idPrefix={`pesca-${product.id}`} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar pesca'}
            </Button>
            <Button type="button" variant="ghost" size="lg" onClick={() => setAdding(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {ordered.length === 0 ? (
        <p className="text-[0.9375rem] text-gray-600">
          Nenhuma pesca registrada. Sem pesca à venda, o anúncio aparece como “sem estoque”.
        </p>
      ) : (
        <ul className="space-y-2">
          {ordered.map(item => (
            <CatchRow
              key={item.id}
              item={item}
              unit={product.unit}
              onSaved={saved =>
                update(catches.map(current => (current.id === saved.id ? saved : current)))
              }
            />
          ))}
        </ul>
      )}
    </div>
  )
}
