import PaymentProvider from './PaymentProvider.js'

// Formas aceitas no checkout (RF07). Dinheiro não passa pelo provedor:
// é pago em mãos e confirmado pelo vendedor.
export const PAYMENT_METHODS = ['pix', 'cartao', 'boleto', 'dinheiro']

export default class MockPaymentProvider extends PaymentProvider {
  async createPayment(pedido, valor) {
    const stamp = Date.now()
    const random = Math.random().toString(36).slice(2, 10)
    const cash = pedido?.metodo === 'dinheiro'
    const gatewayId = `${cash ? 'dinheiro' : 'mock'}_${stamp}_${random}`

    return {
      gateway_id: gatewayId,
      status: 'pendente',
      link_pagamento: pedido?.id ? `/orders/${pedido.id}?payment=mock` : '/orders',
      valor: Number(valor || 0),
    }
  }

  async processPayment(gatewayId) {
    const value = String(gatewayId || '')

    // Só pagamentos criados pelo provedor mock podem ser aprovados por ele.
    if (!value.startsWith('mock_')) {
      const error = new Error('Este pagamento não pode ser aprovado pela simulação.')
      error.status = 400
      throw error
    }

    return {
      status: 'aprovado',
    }
  }
}
