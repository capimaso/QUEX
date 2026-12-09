import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import PolicyText from '@/components/PolicyText'
import LoadingFish from '@/components/LoadingFish'
import { Button } from '@/components/ui'
import { getPolicy } from '@/api/policies'
import {
  POLICY_LABELS,
  POLICY_ORDER,
  POLICY_ROUTES,
  downloadPolicyPdf,
  formatPolicyDate,
} from '@/lib/policies'

// Página de leitura de uma política, com o botão de baixar em PDF no fim.
export default function PolicyPage({ type }) {
  const [policy, setPolicy] = useState(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    let active = true
    setPolicy(null)
    setError('')

    getPolicy(type)
      .then(value => {
        if (active) setPolicy(value)
      })
      .catch(() => {
        if (active) setError('Não foi possível carregar este texto. Tente de novo em instantes.')
      })

    return () => {
      active = false
    }
  }, [type])

  useEffect(() => {
    if (!policy?.title) return undefined
    const previous = document.title
    document.title = `${policy.title} — QUÉX`
    return () => {
      document.title = previous
    }
  }, [policy?.title])

  const download = async () => {
    setDownloading(true)
    try {
      await downloadPolicyPdf(policy)
    } catch {
      toast.error('Não foi possível gerar o PDF.')
    } finally {
      setDownloading(false)
    }
  }

  const updated = formatPolicyDate(policy?.updated_at)

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Políticas" className="mb-4 flex flex-wrap gap-2">
        {POLICY_ORDER.map(key => (
          <Link
            key={key}
            to={POLICY_ROUTES[key]}
            aria-current={key === type ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
              key === type
                ? 'border-transparent bg-brand text-surface'
                : 'border-line bg-surface text-brand hover:bg-navy-50'
            }`}
          >
            {POLICY_LABELS[key]}
          </Link>
        ))}
      </nav>

      <article className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        {!policy && !error && (
          <div className="flex justify-center py-16">
            <LoadingFish />
          </div>
        )}

        {error && <p className="py-10 text-center text-gray-600">{error}</p>}

        {policy && (
          <>
            <h1 className="font-heading text-2xl font-bold text-brand sm:text-3xl">
              {policy.title}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Versão {policy.version}
              {updated && ` · publicada em ${updated}`}
            </p>

            <PolicyText content={policy.content} className="mt-6" />

            <div className="mt-10 flex flex-col items-start gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-600">
                Guarde uma cópia desta versão.
              </p>
              <Button variant="outline" onClick={download} disabled={downloading}>
                {downloading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Baixar em PDF
              </Button>
            </div>
          </>
        )}
      </article>
    </div>
  )
}
