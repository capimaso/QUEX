import React from 'react'
import { Link } from 'react-router-dom'
import { POLICY_ROUTES } from '@/lib/policies'

const linkClass =
  'font-semibold text-brand underline decoration-1 underline-offset-2 hover:no-underline'

// Caixa de aceite das políticas no cadastro. Os links abrem em outra aba
// para não perder o que já foi preenchido.
export default function PolicyConsent({ checked, onChange, disabled = false }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface-muted p-3">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={event => onChange(event.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[#0D1273]"
      />
      <span className="text-sm leading-relaxed text-gray-700">
        Li e aceito os{' '}
        <Link to={POLICY_ROUTES.termos} target="_blank" rel="noopener" className={linkClass}>
          Termos de Uso
        </Link>
        , a{' '}
        <Link to={POLICY_ROUTES.privacidade} target="_blank" rel="noopener" className={linkClass}>
          Política de Privacidade
        </Link>{' '}
        e a{' '}
        <Link to={POLICY_ROUTES.reembolso} target="_blank" rel="noopener" className={linkClass}>
          Política de Reembolso
        </Link>
        .
      </span>
    </label>
  )
}

export const POLICY_CONSENT_ERROR =
  'Para criar a conta, leia e aceite os Termos de Uso, a Política de Privacidade e a Política de Reembolso.'
