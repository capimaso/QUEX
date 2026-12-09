import React from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock } from 'lucide-react'
import AuthLayout from '@/components/AuthLayout'
import { Button } from '@/components/ui'

/*
  Aviso de pré-lançamento: cadastros novos fechados.
  Quem já tem conta entra normalmente. Quem recebeu convite pode seguir;
  o servidor só aceita os e-mails liberados (api/_lib/launch.js).
  `onLeave` aparece para quem já entrou com o Google e ainda não tem cadastro.
*/
export default function SignupsClosed({ onInvite, onLeave }) {
  return (
    <AuthLayout
      title="Cadastros em breve"
      subtitle="O QUÉX está quase pronto para receber você"
      footer={
        onLeave && (
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex min-h-11 items-center font-medium text-brand hover:underline"
          >
            Sair
          </button>
        )
      }
    >
      <div className="flex gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-50 text-brand">
          <CalendarClock aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <p className="font-semibold text-ink">Ainda não abrimos os cadastros.</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-gray-600">
            Estamos preparando o QUÉX com os primeiros vendedores. Em breve qualquer pessoa
            vai poder criar a conta e comprar pescado fresco direto de quem pesca.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-2">
        {!onLeave && (
          <Link
            to="/login"
            className="btn-accent quex-press inline-flex min-h-12 items-center justify-center rounded-[10px] px-5 text-base font-semibold"
          >
            Já tenho conta
          </Link>
        )}
        <Button type="button" variant="outline" size="lg" onClick={onInvite}>
          Recebi um convite
        </Button>
      </div>
    </AuthLayout>
  )
}
