import React, { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, Download, ExternalLink, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import BrandMark from '@/components/BrandMark'
import LoadingFish from '@/components/LoadingFish'
import PolicyText from '@/components/PolicyText'
import { Button } from '@/components/ui'
import { acceptPolicies, listPolicies } from '@/api/policies'
import { useAuth } from '@/lib/AuthContext'
import {
  POLICY_ROUTES,
  downloadPolicyPdf,
  formatPolicyDate,
} from '@/lib/policies'

/*
  Quem entrou e ainda não aceitou a versão atual das políticas (ou o CEO
  publicou uma mudança pedindo novo aceite) para aqui antes de continuar.
*/
export default function AcceptPolicies() {
  const { user, refreshUser, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [policies, setPolicies] = useState(null)
  const [checked, setChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const from = location.state?.from
  const destination =
    from && typeof from === 'object'
      ? `${from.pathname || '/'}${from.search || ''}${from.hash || ''}`
      : '/'

  useEffect(() => {
    let active = true
    setLoadError(false)

    listPolicies()
      .then(list => {
        if (active) setPolicies(list)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })

    return () => {
      active = false
    }
  }, [attempt])

  if (!user) return <Navigate to="/login" replace />
  if (user.policies_accepted) return <Navigate to={destination} replace />

  const returning = Boolean(user.policies_accepted_at)

  const accept = async () => {
    if (!checked) return
    setSaving(true)
    try {
      await acceptPolicies()
      await refreshUser()
      navigate(destination, { replace: true })
    } catch (error) {
      toast.error(error.message || 'Não foi possível registrar o aceite.')
      setSaving(false)
    }
  }

  const download = async policy => {
    setDownloading(policy.type)
    try {
      await downloadPolicyPdf(policy)
    } catch {
      toast.error('Não foi possível gerar o PDF.')
    } finally {
      setDownloading('')
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2 sm:px-6">
          <BrandMark />
          <button
            type="button"
            onClick={logout}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-navy-50 hover:text-brand"
          >
            Sair
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="font-heading text-2xl font-bold text-brand sm:text-3xl">
          {returning ? 'Nossas políticas mudaram' : 'Leia e aceite nossas políticas'}
        </h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          {returning
            ? 'Atualizamos as regras do QUÉX. Para continuar usando o site, leia os textos abaixo e confirme que concorda.'
            : 'Para continuar usando o QUÉX, leia os textos abaixo e confirme que concorda com eles.'}
        </p>

        {loadError ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-6 text-center">
            <p className="text-gray-700">Não foi possível carregar os textos agora.</p>
            <Button variant="outline" className="mt-4" onClick={() => setAttempt(n => n + 1)}>
              Tentar de novo
            </Button>
          </div>
        ) : !policies ? (
          <div className="flex justify-center py-16">
            <LoadingFish />
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {policies.map(policy => {
              const updated = formatPolicyDate(policy.updated_at)

              return (
                <details
                  key={policy.type}
                  className="group rounded-2xl border border-line bg-surface"
                >
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
                    <span>
                      <span className="block font-semibold text-brand">{policy.title}</span>
                      <span className="block text-sm text-gray-500">
                        Versão {policy.version}
                        {updated && ` · publicada em ${updated}`}
                      </span>
                    </span>
                    <ChevronDown
                      className="h-5 w-5 shrink-0 text-gray-500 transition-transform duration-fast group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>

                  <div className="border-t border-line px-5 pb-5">
                    <div className="max-h-[50vh] overflow-y-auto pr-1 pt-4">
                      <PolicyText content={policy.content} />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={POLICY_ROUTES[policy.type]}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-brand hover:bg-navy-50"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        Abrir em outra aba
                      </Link>
                      <Button
                        variant="ghost"
                        size="md"
                        onClick={() => download(policy)}
                        disabled={downloading === policy.type}
                        className="text-sm"
                      >
                        {downloading === policy.type ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                        )}
                        Baixar em PDF
                      </Button>
                    </div>
                  </div>
                </details>
              )
            })}
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={checked}
              onChange={event => setChecked(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#0D1273]"
            />
            <span className="text-gray-700">
              Li e aceito os Termos de Uso, a Política de Privacidade e a Política de Reembolso e Cancelamento.
            </span>
          </label>

          <Button
            className="mt-4 w-full sm:w-auto"
            onClick={accept}
            disabled={!checked || saving || !policies?.length}
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Aceitar e continuar
          </Button>
        </div>
      </main>
    </div>
  )
}
