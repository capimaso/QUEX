import React from 'react'
import { X } from 'lucide-react'

// Mini janela do painel administrativo (usuário, ticket, denúncia, pedido).
export default function AdminModal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}) {
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4 py-6"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={`max-h-[90vh] w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl ${
          wide ? 'max-w-4xl' : 'max-w-xl'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-xl font-bold text-[#0D1273]">
              {title}
            </h2>

            {subtitle && (
              <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[calc(90vh-80px)] overflow-y-auto p-5">
          {children}
        </div>
      </div>
    </div>
  )
}

// Campo de detalhe dentro da mini janela.
export function AdminField({ label, children, className = '' }) {
  return (
    <div className={`rounded-xl bg-gray-50 p-3 ${className}`}>
      <p className="text-xs text-gray-500">{label}</p>
      <div className="mt-1 font-medium text-[#0D1273]">{children}</div>
    </div>
  )
}
