import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Eye, FileText, Loader2, Pencil, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import PolicyText from '@/components/PolicyText'
import { Badge, Button, Input, Label, Textarea } from '@/components/ui'
import { listPolicies, updatePolicy } from '@/api/policies'
import { useAuth } from '@/lib/AuthContext'
import {
  POLICY_LABELS,
  POLICY_ORDER,
  POLICY_ROUTES,
  formatPolicyDate,
} from '@/lib/policies'

// Campos entre colchetes que ainda precisam ser preenchidos, ex.: [CPF].
function placeholdersIn(text) {
  return [...new Set(String(text || '').match(/\[[A-ZÀ-Ý0-9 /,.()-]{2,}\]/g) || [])]
}

/*
  Textos das políticas. Só o CEO publica; ADM só lê.
  Publicar cria uma nova versão; com "pedir novo aceite", todo mundo volta
  a aceitou_politicas = false e precisa aceitar de novo ao usar o site.
*/
export default function PoliciesPanel() {
  const { user } = useAuth()
  const level = String(user?.access_level || 'comum').toLowerCase()
  const isCeo = level === 'ceo'

  const [policies, setPolicies] = useState(null)
  const [type, setType] = useState('termos')
  const [drafts, setDrafts] = useState({})
  const [preview, setPreview] = useState(false)
  const [requireReaccept, setRequireReaccept] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true

    listPolicies()
      .then(list => {
        if (!active) return
        setPolicies(list)
        setDrafts(
          Object.fromEntries(
            list.map(policy => [policy.type, { title: policy.title, content: policy.content }])
          )
        )
      })
      .catch(error => toast.error(error.message || 'Não foi possível carregar as políticas.'))

    return () => {
      active = false
    }
  }, [])

  const current = policies?.find(policy => policy.type === type)
  const draft = drafts[type]
  const dirty = Boolean(
    current && draft && (draft.title !== current.title || draft.content !== current.content)
  )
  const pending = useMemo(() => placeholdersIn(draft?.content), [draft?.content])

  if (!['adm', 'ceo'].includes(level)) return null

  const setDraft = (field, value) => {
    setConfirming(false)
    setDrafts(all => ({ ...all, [type]: { ...all[type], [field]: value } }))
  }

  const choose = key => {
    setType(key)
    setConfirming(false)
    setPreview(!isCeo)
  }

  const publish = async () => {
    setSaving(true)
    try {
      const saved = await updatePolicy(type, {
        title: draft.title,
        content: draft.content,
        requireReaccept,
      })
      setPolicies(list => list.map(policy => (policy.type === type ? saved : policy)))
      setDrafts(all => ({ ...all, [type]: { title: saved.title, content: saved.content } }))
      setConfirming(false)
      toast.success(
        requireReaccept
          ? `Versão ${saved.version} publicada. Todos vão aceitar de novo ao usar o site.`
          : `Versão ${saved.version} publicada, sem pedir novo aceite.`
      )
    } catch (error) {
      toast.error(error.message || 'Não foi possível publicar.')
    } finally {
      setSaving(false)
    }
  }

  const updated = formatPolicyDate(current?.updated_at)
  const showPreview = preview || !isCeo

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-navy-50 p-2 text-brand">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-brand">Políticas do site</h2>
            <p className="mt-1 text-sm text-gray-600">
              Termos de Uso, Política de Privacidade e Política de Reembolso.
              {isCeo ? ' Publicar cria uma nova versão.' : ' Só o CEO pode editar.'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Política">
          {POLICY_ORDER.map(key => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={key === type}
              onClick={() => choose(key)}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                key === type
                  ? 'border-transparent bg-brand text-surface'
                  : 'border-line bg-surface text-brand hover:bg-navy-50'
              }`}
            >
              {POLICY_LABELS[key]}
            </button>
          ))}
        </div>

        {!current || !draft ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-gray-500" aria-hidden="true" />
          </div>
        ) : (
          <div className="mt-5">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span>Versão {current.version}</span>
              {updated && <span>· publicada em {updated}</span>}
              {current.is_draft && (
                <Badge className="bg-warning-soft text-warning">Rascunho inicial, ainda não publicado</Badge>
              )}
              <Link
                to={POLICY_ROUTES[type]}
                target="_blank"
                rel="noopener"
                className="ml-auto inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-2"
              >
                Ver página
              </Link>
            </div>

            {isCeo && (
              <div className="mt-3 flex gap-2">
                <Button
                  variant={showPreview ? 'outline' : 'secondary'}
                  size="sm"
                  onClick={() => setPreview(false)}
                  aria-pressed={!showPreview}
                >
                  <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
                  Editar
                </Button>
                <Button
                  variant={showPreview ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => setPreview(true)}
                  aria-pressed={showPreview}
                >
                  <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
                  Pré-visualizar
                </Button>
              </div>
            )}

            {showPreview ? (
              <div className="mt-4 max-h-[70vh] overflow-y-auto rounded-xl border border-line p-5">
                <h3 className="font-heading text-2xl font-bold text-brand">{draft.title}</h3>
                <PolicyText content={draft.content} className="mt-4" />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <Label htmlFor="policy-title">Título</Label>
                  <Input
                    id="policy-title"
                    className="mt-1.5"
                    maxLength={120}
                    value={draft.title}
                    onChange={event => setDraft('title', event.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="policy-content">Texto</Label>
                  <p className="mt-1 text-sm text-gray-600">
                    Comece a linha com <code>##</code> para um título de seção, <code>###</code> para um subtítulo e <code>-</code> para um item de lista. Deixe uma linha em branco entre parágrafos. Use <code>**assim**</code> para negrito.
                  </p>
                  <Textarea
                    id="policy-content"
                    className="mt-2 font-mono leading-relaxed"
                    rows={22}
                    style={{ resize: 'vertical', fontSize: '0.875rem' }}
                    value={draft.content}
                    onChange={event => setDraft('content', event.target.value)}
                  />
                </div>
              </div>
            )}

            {isCeo && pending.length > 0 && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-warning-soft p-3 text-sm text-warning">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  Ainda há campos para preencher: {pending.join(', ')}.
                </p>
              </div>
            )}

            {isCeo && (
              <div className="mt-5 border-t border-line pt-5">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={requireReaccept}
                    onChange={event => {
                      setRequireReaccept(event.target.checked)
                      setConfirming(false)
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#0D1273]"
                  />
                  <span className="text-sm text-gray-700">
                    <span className="block font-medium text-brand">Pedir que todos aceitem de novo</span>
                    Desmarque só para correções pequenas, como erro de digitação, que não mudam as regras.
                  </span>
                </label>

                {!confirming ? (
                  <Button
                    className="mt-4"
                    onClick={() => setConfirming(true)}
                    disabled={!dirty && !current.is_draft}
                  >
                    <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                    Publicar versão {current.version + 1}
                  </Button>
                ) : (
                  <div className="mt-4 rounded-xl border border-line bg-surface-muted p-4">
                    <p className="font-medium text-brand">
                      Publicar a versão {current.version + 1} de “{draft.title}”?
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {requireReaccept
                        ? 'Todas as pessoas com conta, inclusive você, vão precisar ler e aceitar de novo na próxima vez que usarem o site.'
                        : 'O texto muda para todos, mas ninguém precisa aceitar de novo.'}
                      {pending.length > 0 && ' Atenção: ainda há campos entre colchetes no texto.'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => setConfirming(false)} disabled={saving}>
                        Cancelar
                      </Button>
                      <Button onClick={publish} disabled={saving}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                        Publicar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
