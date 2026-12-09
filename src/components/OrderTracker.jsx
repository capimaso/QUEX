import React from 'react'
import {
  Car,
  House,
  PackageCheck,
  ShoppingBag,
  Store,
  XCircle,
} from 'lucide-react'

/*
  Acompanhamento no estilo de aplicativo de entrega:
  loja ──(preparo)── carrinho ──(a caminho)── casa.
  Na retirada: loja ──(preparo)── sacola pronta ──── retirado.

  A linha "anda" enquanto a etapa acontece. O desenho é decorativo
  (aria-hidden); a situação vai em texto logo abaixo.
*/

function stageFor(status, type) {
  const pickup = type === 'retirada'
  const value = String(status || '').toLowerCase()

  switch (value) {
    case 'aguardando_pagamento':
    case 'pendente':
      return {
        reached: 1,
        moving: null,
        title: 'Aguardando pagamento',
        hint: 'O vendedor começa a preparar assim que o pagamento for confirmado.',
      }
    case 'pago':
    case 'em_preparo':
      return {
        reached: 1,
        moving: 1,
        title: 'Preparando seu pedido',
        hint: pickup
          ? 'Avisamos quando estiver pronto para retirar.'
          : 'Assim que ficar pronto, ele sai para entrega.',
      }
    case 'pronto':
      return {
        reached: 2,
        moving: null,
        title: pickup ? 'Pronto para retirada' : 'Pronto, saindo em breve',
        hint: pickup
          ? 'Combine o horário com o vendedor pelo chat e vá buscar.'
          : 'O vendedor vai sair para entregar.',
      }
    case 'enviado':
    case 'despachado':
      return {
        reached: 2,
        moving: 2,
        title: 'A caminho',
        hint: 'Seu pedido saiu para entrega.',
      }
    case 'entregue':
      return {
        reached: 3,
        moving: null,
        title: pickup ? 'Retirado' : 'Entregue',
        hint: pickup ? 'Você retirou o pedido.' : 'O pedido chegou.',
      }
    case 'cancelado':
      return {
        cancelled: true,
        reached: 0,
        moving: null,
        title: 'Cancelado',
        hint: 'Esta parte do pedido foi cancelada.',
      }
    default:
      return {
        reached: 0,
        moving: null,
        title: 'Em andamento',
        hint: '',
      }
  }
}

function Node({ icon: Icon, label, state }) {
  return (
    <div className="flex w-16 shrink-0 flex-col items-center gap-1.5 sm:w-20">
      <span className="quex-track-node" data-state={state}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span
        className={`text-center text-xs leading-tight ${
          state === 'todo' ? 'text-ink-subtle' : 'font-semibold text-brand'
        }`}
      >
        {label}
      </span>
    </div>
  )
}

function Segment({ state }) {
  return (
    <div className="quex-track" data-state={state}>
      <span className="quex-track__fill" />
      {state === 'moving' && (
        <>
          <span className="quex-track__runner" />
          <span className="quex-track__steps">
            <span />
            <span />
            <span />
            <span />
          </span>
        </>
      )}
    </div>
  )
}

export default function OrderTracker({ status, type, title, action }) {
  const pickup = type === 'retirada'
  const stage = stageFor(status, type)

  const nodes = pickup
    ? [
        { icon: Store, label: 'Loja' },
        { icon: ShoppingBag, label: 'Pronto' },
        { icon: PackageCheck, label: 'Retirado' },
      ]
    : [
        { icon: Store, label: 'Loja' },
        { icon: Car, label: 'Entregador' },
        { icon: House, label: 'Sua casa' },
      ]

  const nodeState = index => {
    if (stage.cancelled) return 'todo'
    const position = index + 1
    if (position < stage.reached) return 'done'
    if (position === stage.reached) return stage.reached === 3 ? 'done' : 'current'
    return 'todo'
  }

  const segmentState = index => {
    if (stage.cancelled) return 'todo'
    const position = index + 1
    if (stage.moving === position) return 'moving'
    if (position < stage.reached) return 'done'
    return 'todo'
  }

  return (
    <div>
      {title && (
        <p className="mb-3 text-sm font-semibold text-ink-muted">{title}</p>
      )}

      <div
        className={`flex items-start ${stage.cancelled ? 'opacity-50' : ''}`}
        aria-hidden="true"
      >
        <Node {...nodes[0]} state={nodeState(0)} />
        <div className="flex flex-1 pt-[22px]">
          <Segment state={segmentState(0)} />
        </div>
        <Node {...nodes[1]} state={nodeState(1)} />
        <div className="flex flex-1 pt-[22px]">
          <Segment state={segmentState(1)} />
        </div>
        <Node {...nodes[2]} state={nodeState(2)} />
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2" aria-live="polite">
          {stage.cancelled && (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
          )}
          <div>
            <p className="font-semibold text-brand">{stage.title}</p>
            {stage.hint && (
              <p className="mt-0.5 text-sm text-ink-muted">{stage.hint}</p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  )
}
