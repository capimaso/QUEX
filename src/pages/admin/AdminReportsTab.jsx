import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, ChevronRight, Flag, Loader2, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { banAdminUser } from '@/api/admin'
import { removeReportedChatMessage } from '@/api/module12'
import { Badge, Button } from '@/components/ui'
import AdminModal, { AdminField } from '@/pages/admin/AdminModal'

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

// Perfil público de qualquer usuário: /buyers/:id redireciona para
// /sellers/:id quando a pessoa é vendedora.
function PersonLink({ id, name }) {
  if (!id) return <span>{name || 'Usuário'}</span>
  return (
    <Link
      to={`/buyers/${id}`}
      className="underline decoration-1 underline-offset-2 hover:no-underline"
    >
      {name || 'Usuário'} <span className="text-gray-500">#{id}</span>
    </Link>
  )
}

function whatWasReported(report) {
  if (report.message_id) return 'Mensagem no chat'
  if (report.product_id) return 'Anúncio'
  return 'Perfil'
}

// Denúncias: lista e mini janela com quem denunciou, quem foi denunciado,
// o relato do denunciante e o conteúdo denunciado (mensagem ou anúncio).
export default function AdminReportsTab({ reports, search, onChanged }) {
  const [selected, setSelected] = useState(null)
  const [confirmBan, setConfirmBan] = useState(false)
  const [busy, setBusy] = useState('')

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return reports

    return reports.filter(report =>
      [
        String(report.id),
        report.category,
        report.description,
        report.reporter_name,
        report.reported_user_name,
        report.product_name,
        report.message_text,
      ].some(value => String(value || '').toLowerCase().includes(term))
    )
  }, [reports, search])

  const open = report => {
    setSelected(report)
    setConfirmBan(false)
  }

  const removeMessage = async () => {
    setBusy('remove')
    try {
      await removeReportedChatMessage(selected.message_id)
      toast.success('Mensagem removida do chat.')
      setSelected(current => ({ ...current, message_removed: true }))
      await onChanged()
    } catch (error) {
      toast.error(error.message || 'Não foi possível remover a mensagem.')
    } finally {
      setBusy('')
    }
  }

  const ban = async () => {
    setBusy('ban')
    try {
      await banAdminUser(
        selected.reported_user_id,
        `Denúncia #${selected.id}: ${selected.description || selected.category}`
      )
      toast.success('Usuário banido.')
      setSelected(null)
      await onChanged()
    } catch (error) {
      toast.error(error.message || 'Não foi possível banir o usuário.')
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      <div className="divide-y divide-gray-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            Nenhuma denúncia encontrada.
          </div>
        ) : (
          filtered.map(report => (
            <button
              key={report.id}
              type="button"
              onClick={() => open(report)}
              className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-navy-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <Flag className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#0D1273]">
                    Denúncia #{report.id}
                  </span>
                  <Badge className="bg-red-100 text-red-700">{report.category}</Badge>
                  {report.message_removed && (
                    <Badge className="bg-gray-100 text-gray-600">Mensagem removida</Badge>
                  )}
                </div>
                <p className="mt-1 truncate text-sm text-gray-600">
                  {whatWasReported(report)} • {report.reported_user_name}, denunciado por {report.reporter_name}
                </p>
                <p className="mt-1 text-xs text-gray-500">{formatDate(report.created_at)}</p>
              </div>

              <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
            </button>
          ))
        )}
      </div>

      {selected && (
        <AdminModal
          wide
          title={`Denúncia #${selected.id}`}
          subtitle={`${selected.category} • ${formatDate(selected.created_at)}`}
          onClose={() => setSelected(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Denunciado">
              <PersonLink id={selected.reported_user_id} name={selected.reported_user_name} />
            </AdminField>
            <AdminField label="Quem denunciou">
              <PersonLink id={selected.reporter_id} name={selected.reporter_name} />
            </AdminField>
          </div>

          <AdminField label="Relato de quem denunciou" className="mt-3">
            <p className="whitespace-pre-wrap break-words text-sm font-normal text-gray-700">
              {selected.description || 'O denunciante não escreveu um relato.'}
            </p>
          </AdminField>

          {selected.message_id ? (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                Mensagem denunciada
                {selected.message_removed && ' • removida do chat'}
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700">
                {selected.message_text || 'Mensagem indisponível.'}
              </p>
            </div>
          ) : selected.product_id ? (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                Anúncio denunciado
              </p>
              <Link
                to={`/product/${selected.product_id}`}
                className="mt-2 inline-block text-sm font-medium text-[#0D1273] underline underline-offset-2"
              >
                #{selected.product_id} · {selected.product_name || 'Anúncio'}
              </Link>
            </div>
          ) : (
            <AdminField label="Conteúdo denunciado" className="mt-3">
              <p className="text-sm font-normal text-gray-700">O perfil do usuário.</p>
            </AdminField>
          )}

          <div className="mt-6 border-t border-gray-100 pt-5">
            {!confirmBan ? (
              <div className="flex flex-wrap justify-end gap-2">
                {selected.message_id && !selected.message_removed && (
                  <Button variant="outline" onClick={removeMessage} disabled={Boolean(busy)}>
                    {busy === 'remove' ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    )}
                    Remover mensagem
                  </Button>
                )}
                <Button variant="danger" onClick={() => setConfirmBan(true)} disabled={Boolean(busy)}>
                  <Ban className="mr-2 h-4 w-4" aria-hidden="true" />
                  Banir denunciado
                </Button>
              </div>
            ) : (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <p className="font-semibold text-red-700">
                  Banir {selected.reported_user_name}?
                </p>
                <p className="mt-1 text-sm text-red-700">
                  A conta é desativada, o login é bloqueado e os anúncios saem do ar. As regras de permissão (ADM não bane ADM nem CEO) continuam valendo.
                </p>
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button variant="outline" onClick={() => setConfirmBan(false)} disabled={Boolean(busy)}>
                    Cancelar
                  </Button>
                  <Button variant="danger" onClick={ban} disabled={Boolean(busy)}>
                    {busy === 'ban' ? 'Banindo...' : 'Confirmar banimento'}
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
