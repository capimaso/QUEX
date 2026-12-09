// Formas e situações de pagamento (RF07 / RF01.1.8).
// Os valores batem com public.pagamento no banco.

export const PAYMENT_METHODS = [
  {
    value: 'pix',
    label: 'Pix',
    hint: 'Aprovação na hora.',
  },
  {
    value: 'cartao',
    label: 'Cartão de crédito',
    hint: 'Aprovação na hora.',
  },
  {
    value: 'boleto',
    label: 'Boleto',
    hint: 'O pedido segue depois que o boleto é pago.',
  },
  {
    value: 'dinheiro',
    label: 'Dinheiro',
    hint: 'Você confere o produto e paga ao vendedor na retirada. A garantia de reembolso do QUÉX vale só para pagamentos feitos pelo site.',
  },
]

const METHOD_LABELS = Object.fromEntries(
  PAYMENT_METHODS.map(method => [method.value, method.label])
)

export function paymentMethodLabel(method) {
  return METHOD_LABELS[String(method || '').toLowerCase()] || 'Não informado'
}

const STATUS = {
  pendente: { label: 'Pendente', tone: 'bg-amber-100 text-amber-800' },
  aprovado: { label: 'Aprovado', tone: 'bg-green-100 text-green-800' },
  rejeitado: { label: 'Rejeitado', tone: 'bg-red-100 text-red-800' },
}

export function paymentStatus(status) {
  return (
    STATUS[String(status || '').toLowerCase()] || {
      label: status ? String(status) : 'Sem pagamento',
      tone: 'bg-gray-100 text-gray-700',
    }
  )
}

// Dinheiro só vale para um único vendedor, com retirada em mãos
// (a mesma regra é conferida na API e no banco).
export function cashUnavailableReason({ sellerCount, deliveryTypes }) {
  if (sellerCount > 1) {
    return 'Dinheiro só vale para pedidos de um único vendedor.'
  }

  if ((deliveryTypes || []).some(type => type !== 'retirada')) {
    return 'Dinheiro só vale para retirada em mãos.'
  }

  return ''
}

export function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}
