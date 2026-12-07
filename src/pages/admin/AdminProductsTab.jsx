import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Eye, EyeOff, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  reactivateAdminProduct,
  retainAdminProduct,
} from '@/api/module13'
import { Badge, Button, Label, Select, Textarea } from '@/components/ui'
import { formatBRL } from '@/lib/format'
import AdminModal, { AdminField } from '@/pages/admin/AdminModal'

function ProductStatus({ product }) {
  if (product.retained) {
    return <Badge className="bg-red-100 text-red-700">Retido</Badge>
  }
  if (product.active) {
    return <Badge className="bg-green-100 text-green-700">Ativo</Badge>
  }
  return <Badge className="bg-gray-100 text-gray-600">Inativo</Badge>
}

// Gerenciar anúncios: reter (sai do Marketplace e avisa o vendedor) ou reativar.
export default function AdminProductsTab({ products, search, onChanged }) {
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [retaining, setRetaining] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()

    return products.filter(product => {
      const statusOk =
        filter === 'all' ||
        (filter === 'active' && product.active && !product.retained) ||
        (filter === 'retained' && product.retained)

      if (!statusOk) return false
      if (!term) return true

      return [product.name, product.seller_name, String(product.id)].some(
        value => String(value || '').toLowerCase().includes(term)
      )
    })
  }, [products, filter, search])

  const open = product => {
    setSelected(product)
    setRetaining(false)
    setReason('')
  }

  const retain = async () => {
    const text = reason.trim()
    if (text.length < 5) {
      return toast.error('Informe um motivo de retenção com pelo menos 5 caracteres.')
    }

    setBusy(true)
    try {
      await retainAdminProduct(selected.id, text)
      toast.success('Anúncio retido. O vendedor foi notificado.')
      setSelected(null)
      await onChanged()
    } catch (error) {
      toast.error(error.message || 'Não foi possível reter o anúncio.')
    } finally {
      setBusy(false)
    }
  }

  const reactivate = async () => {
    setBusy(true)
    try {
      await reactivateAdminProduct(selected.id)
      toast.success('Anúncio reativado.')
      setSelected(null)
      await onChanged()
    } catch (error) {
      toast.error(error.message || 'Não foi possível reativar o anúncio.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="flex justify-end border-b border-gray-100 px-4 py-3">
        <label className="flex items-center gap-2 text-sm text-gray-600">
          Mostrar
          <Select
            className="w-40"
            value={filter}
            onChange={event => setFilter(event.target.value)}
          >
            <option value="all">Todos</option>
            <option value="active">Ativos</option>
            <option value="retained">Retidos</option>
          </Select>
        </label>
      </div>

      <div className="divide-y divide-gray-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            Nenhum anúncio encontrado.
          </div>
        ) : (
          filtered.map(product => (
            <button
              key={product.id}
              type="button"
              onClick={() => open(product)}
              className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-navy-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5A5FBF]/10 text-[#0D1273]">
                <Package className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#0D1273]">
                    #{product.id} · {product.name}
                  </span>
                  <ProductStatus product={product} />
                </div>
                <p className="mt-1 truncate text-sm text-gray-600">
                  {product.seller_name} • {formatBRL(product.price)}
                </p>
              </div>

              <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
            </button>
          ))
        )}
      </div>

      {selected && (
        <AdminModal
          title={`Anúncio #${selected.id}`}
          subtitle={selected.name}
          onClose={() => setSelected(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Vendedor">{selected.seller_name || '—'}</AdminField>
            <AdminField label="Preço">{formatBRL(selected.price)}</AdminField>
            <AdminField label="Situação">
              <ProductStatus product={selected} />
            </AdminField>
            <AdminField label="Anúncio">
              <Link
                to={`/product/${selected.id}`}
                className="text-sm underline underline-offset-2"
              >
                Abrir anúncio
              </Link>
            </AdminField>
          </div>

          {selected.retention_reason && (
            <AdminField label="Motivo da retenção" className="mt-3">
              <p className="whitespace-pre-wrap text-sm font-normal text-gray-700">
                {selected.retention_reason}
              </p>
            </AdminField>
          )}

          <div className="mt-6 border-t border-gray-100 pt-5">
            {selected.retained ? (
              <Button onClick={reactivate} disabled={busy}>
                <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
                {busy ? 'Reativando...' : 'Reativar anúncio'}
              </Button>
            ) : !retaining ? (
              <Button variant="danger" onClick={() => setRetaining(true)}>
                <EyeOff className="mr-2 h-4 w-4" aria-hidden="true" />
                Reter anúncio
              </Button>
            ) : (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-700">
                  O anúncio sai do Marketplace na hora e o vendedor recebe uma notificação com o motivo.
                </p>

                <Label className="mt-4 block">Motivo da retenção</Label>
                <Textarea
                  className="mt-1.5"
                  rows={4}
                  maxLength={1000}
                  value={reason}
                  onChange={event => setReason(event.target.value)}
                  placeholder="Explique claramente por que o anúncio foi retido..."
                />

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button variant="outline" onClick={() => setRetaining(false)} disabled={busy}>
                    Cancelar
                  </Button>
                  <Button variant="danger" onClick={retain} disabled={busy}>
                    {busy ? 'Retendo...' : 'Confirmar retenção'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </AdminModal>
      )}
    </>
  )
}
